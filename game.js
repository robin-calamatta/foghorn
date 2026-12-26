'use strict';
// Game rules and room state. No networking in here: server.js calls join/act and listens to onChange.
const crypto = require('crypto');
const { packs } = require('./words');
const Boats = require('./public/boats');
const Looks = require('./public/icons');

const MAX_PLAYERS = 20;
const LOCK_MS = Number(process.env.LOCK_MS) || 3000; // how long a majority must hold before a word flips
const OFFLINE_GRACE_MS = Number(process.env.OFFLINE_GRACE_MS) || 5000; // phones that lock briefly stay "online"
const HOST_GRACE_MS = Number(process.env.HOST_GRACE_MS) || 60000; // how long a host can be away before someone else takes over
const TIMERS = [0, 60, 90, 120, 180];
const MAX_CREWS = 6;
const SAFE_SURPRISES = Object.keys(packs).filter((id) => id !== 'dark' && id !== 'kids');

// How a board of any size is shared out: a slice of the words for the crews, one or two maelstroms, the rest fog.
// Crews that play earlier need an extra word or two, because they get more turns.
const SHARE = { 2: 0.64, 3: 0.7, 4: 0.74, 5: 0.78, 6: 0.8 };
const HEAD_START = { 2: [1, 0], 3: [2, 1, 0], 4: [1, 1, 0, 0], 5: [1, 1, 1, 0, 0], 6: [1, 1, 1, 0, 0, 0] };
// More players need more words, so everyone gets a few turns before the board runs out.
const PLAYER_MIN = [[16, 36], [12, 30], [8, 25], [0, 16]]; // [players at least, smallest board]
const SIZES = [[4, 4], [5, 5], [6, 5], [6, 6]]; // what a board grows to when it is too small
const COLS = [4, 10];
const ROWS = [4, 8];
function layoutFor(size, crewCount) {
  const extra = HEAD_START[crewCount];
  const extras = extra.reduce((x, y) => x + y, 0);
  const base = Math.floor((Math.round(size * SHARE[crewCount]) - extras) / crewCount);
  if (base < 3) return null; // too small for this many crews
  const storm = size >= 42 ? 2 : 1;
  const crews = extra.map((x) => base + x);
  return { crews, storm, fog: size - storm - extras - base * crewCount };
}

const SHOUTS = ['AHOY!', 'HA HA!', 'NOOO!', 'HURRY UP!', 'NICE ONE!', 'HMMM...'];
const SHOUT_GAP_MS = 1200;
const TYPED_GAP_MS = 2500;
const TYPED_MAX = 30;

const FOG = 'fog';
const STORM = 'storm';

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const validLogo = (code) => typeof code === 'string' && Looks.logos.includes(code.split('.')[0]) && /^[a-z-]+\.\d$/.test(code);
const cleanName = (raw) => String(raw || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14);

class GameError extends Error {}
const need = (ok, msg) => { if (!ok) throw new GameError(msg); };

class Room {
  constructor(code, onChange) {
    this.code = code;
    this.onChange = onChange;
    this.players = [];
    this.hostId = null;
    this.settings = { crews: 2, timer: 0, packs: ['everyday'], board: [5, 5], typed: true, flare: true, catchup: true, music: true, voice: true, custom: [] };
    this.looks = Array.from({ length: MAX_CREWS }, (_, c) => ({ name: c, color: c })); // indexes into Looks.teams and Looks.colors
    this.phase = 'lobby'; // lobby | signal | guess | over
    this.usedWords = new Set();
    this.gameNo = 0;
    this.seq = 0;
    this.events = []; // recent moments for the TV to animate, newest last
    this.touched = Date.now();
    this.resetGame();
  }

  resetGame() {
    this.clearTimers();
    this.tiles = [];
    this.crews = [];
    this.turn = 0;
    this.signal = null;
    this.votes = new Map(); // player id -> tile index | 'pass'
    this.flareArmed = false;
    this.log = [];
    this.winner = null;
    this.reason = '';
  }

  clearTimers() {
    clearTimeout(this.lockTimer);
    clearTimeout(this.turnTimer);
    this.lock = null;
    this.deadline = 0;
  }

  changed() {
    this.touched = Date.now();
    this.onChange(this);
  }

  emit(type, data) {
    this.events.push(Object.assign({ seq: ++this.seq, type }, data));
    if (this.events.length > 12) this.events.shift();
  }

  // ---------- players ----------
  byToken(token) { return this.players.find((p) => p.token === token); }
  inCrew(c) { return this.players.filter((p) => p.crew === c); }
  online(c) { return this.inCrew(c).filter((p) => p.on); }
  guessers(c) { return this.online(c).filter((p) => !p.keeper); }
  get playing() { return this.phase === 'signal' || this.phase === 'guess'; }

  crewName(c) { return Looks.teams[this.looks[c].name][0]; }

  minBoard() {
    const byPlayers = PLAYER_MIN.find(([n]) => this.players.length >= n)[1];
    const byCrews = SIZES.find(([x, y]) => layoutFor(x * y, this.settings.crews));
    return Math.max(byPlayers, byCrews[0] * byCrews[1]);
  }

  // Keep the size the host asked for whenever it is big enough; otherwise use the next size up that is.
  fitBoard() {
    if (this.playing) return;
    const min = this.minBoard(), want = this.wantedBoard || [5, 5];
    this.settings.board = want[0] * want[1] >= min ? want.slice() : SIZES.find(([x, y]) => x * y >= min).slice();
  }

  // Two crews in play can never share a name or a colour.
  freeLook(c, key, count) {
    const used = new Set(this.looks.slice(0, this.settings.crews).filter((_, x) => x !== c).map((l) => l[key]));
    for (let i = 0; i < count; i++) if (!used.has(i)) return i;
    return 0;
  }

  // Each crew sails the boat with the most votes. Ties go to whichever got its vote first.
  boatOf(c) {
    const tally = new Map();
    this.inCrew(c).filter((p) => p.boat).sort((a, b) => a.boatAt - b.boatAt)
      .forEach((p) => tally.set(p.boat, (tally.get(p.boat) || 0) + 1));
    let best = Boats.defaults[c], most = 0;
    for (const [id, n] of tally) if (n > most) { best = id; most = n; }
    return best;
  }

  smallestCrew() {
    let best = 0;
    for (let c = 1; c < this.settings.crews; c++) {
      if (this.inCrew(c).length < this.inCrew(best).length) best = c;
    }
    return best;
  }

  join(rawName, logo) {
    let name = cleanName(rawName);
    need(name, 'Enter a name first.');
    if (this.players.length >= MAX_PLAYERS) {
      // Free a seat held by someone who has left, longest gone first.
      const gone = this.players.filter((p) => !p.on).sort((a, b) => a.offAt - b.offAt)[0];
      need(gone, `This room is full (${MAX_PLAYERS} players).`);
      this.remove(gone);
    }
    const taken = (n) => this.players.some((p) => p.name.toLowerCase() === n.toLowerCase());
    if (taken(name)) {
      const base = name.slice(0, 11);
      let n = 2;
      while (taken(`${base} ${n}`)) n++;
      name = `${base} ${n}`;
    }
    const player = {
      id: crypto.randomBytes(4).toString('hex'),
      token: crypto.randomBytes(16).toString('hex'),
      name,
      logo: validLogo(logo) ? logo : 'crown.0',
      crew: this.smallestCrew(),
      keeper: false,
      wantsKeeper: false,
      timesKeeper: 0,
      boat: null,
      boatAt: 0,
      conns: 0,
      on: true,
      offAt: 0,
    };
    this.players.push(player);
    if (!this.hostId) this.hostId = player.id;
    this.fitBoard();
    this.emit('join', { name });
    this.markOffSoon(player); // cancelled when the phone's stream connects
    this.changed();
    return player;
  }

  connect(p) {
    p.conns++;
    clearTimeout(p.offTimer);
    if (!p.on) { p.on = true; this.checkLock(); }
    this.passHost();
    this.changed();
  }

  disconnect(p) {
    p.conns = Math.max(0, p.conns - 1);
    if (!p.conns) this.markOffSoon(p);
  }

  markOffSoon(p) {
    clearTimeout(p.offTimer);
    p.offTimer = setTimeout(() => {
      if (p.conns || !this.players.includes(p)) return;
      p.on = false;
      p.offAt = Date.now();
      if (p.id === this.hostId) {
        clearTimeout(this.hostTimer);
        this.hostTimer = setTimeout(() => { if (this.passHost()) this.changed(); }, HOST_GRACE_MS + 10);
      }
      this.checkLock();
      this.changed();
    }, OFFLINE_GRACE_MS);
  }

  // A locked phone keeps its host role for a while; a host who has really gone hands over to someone present.
  passHost() {
    const host = this.players.find((q) => q.id === this.hostId);
    if (host && (host.on || Date.now() - host.offAt < HOST_GRACE_MS)) return false;
    const next = this.players.find((q) => q.on);
    if (!next) return false;
    this.hostId = next.id;
    return true;
  }

  remove(p) {
    clearTimeout(p.offTimer);
    this.players = this.players.filter((q) => q !== p);
    this.votes.delete(p.id);
    this.fitBoard();
    if (p.id === this.hostId) {
      const next = this.players.find((q) => q.on) || this.players[0];
      this.hostId = next ? next.id : null;
    }
    this.checkLock();
  }

  // ---------- starting ----------
  start() {
    need(!this.playing, 'A game is already running.');
    const n = this.settings.crews;
    for (let c = 0; c < n; c++) {
      // Everyone who joined counts, even if their screen has locked: they come straight back when they wake it.
      const count = this.inCrew(c).length;
      need(count >= 2, `Each crew needs at least 2 players. ${this.crewName(c)} have ${count}.`);
    }
    this.fitBoard();
    const [cols, rows] = this.settings.board;
    const layout = layoutFor(cols * rows, n);
    need(layout, `That board is too small for ${n} crews.`);
    this.resetGame();
    // Rotate who goes first (and so who has the extra word) from game to game.
    this.turn = this.gameNo % n;
    this.gameNo++;
    for (let c = 0; c < n; c++) {
      const order = (c - this.turn + n) % n;
      this.crews.push({ left: layout.crews[order], total: layout.crews[order], sunk: false, flare: this.settings.flare, owed: 0, missed: [] });
      this.pickKeeper(c);
    }
    const kinds = [];
    this.crews.forEach((crew, c) => { for (let i = 0; i < crew.total; i++) kinds.push(c); });
    for (let i = 0; i < layout.fog; i++) kinds.push(FOG);
    for (let i = 0; i < layout.storm; i++) kinds.push(STORM);
    shuffle(kinds);
    const themes = this.settings.packs[0] === 'random' ? [SAFE_SURPRISES[crypto.randomInt(SAFE_SURPRISES.length)]] : this.settings.packs;
    this.theme = this.themeLabel(themes);
    const words = this.drawWords(kinds.length, themes);
    this.cols = cols;
    this.tiles = kinds.map((k, i) => ({ w: words[i], k, up: false, mark: null }));
    this.emit('start', { crew: this.turn, theme: this.theme });
    this.beginSignal();
  }

  pickKeeper(c) {
    const crew = this.online(c).length ? this.online(c) : this.inCrew(c); // prefer someone who is looking at their phone
    const wanting = crew.filter((p) => p.wantsKeeper);
    const pool = shuffle(wanting.length ? wanting : crew.slice()).sort((a, b) => a.timesKeeper - b.timesKeeper);
    this.inCrew(c).forEach((p) => { p.keeper = false; });
    pool[0].keeper = true;
    pool[0].timesKeeper++;
  }

  themeLabel(ids) { return ids.map((id) => (id === 'random' ? 'Surprise' : id === 'custom' ? 'Your own words' : packs[id].label)).join(', '); }

  drawWords(count, themes) {
    const own = [...new Set(themes.flatMap((id) => (id === 'custom' ? this.settings.custom : packs[id].words)))];
    let fresh = own.filter((w) => !this.usedWords.has(w));
    if (fresh.length < count) { // pack used up: start it over
      own.forEach((w) => this.usedWords.delete(w));
      fresh = own.slice();
    }
    const picked = shuffle(fresh.slice()).slice(0, count);
    if (picked.length < count) { // small custom list: top up
      const extra = shuffle(packs.everyday.words.filter((w) => !picked.includes(w)));
      picked.push(...extra.slice(0, count - picked.length));
    }
    picked.forEach((w) => this.usedWords.add(w));
    return shuffle(picked);
  }

  // ---------- turns ----------
  startTurnTimer() {
    clearTimeout(this.turnTimer);
    this.deadline = 0;
    if (!this.settings.timer) return;
    const ms = this.settings.timer * 1000;
    this.deadline = Date.now() + ms;
    this.turnTimer = setTimeout(() => {
      this.addLog('Ran out of time');
      this.emit('timeout', { crew: this.turn });
      this.nextTurn();
      this.changed();
    }, ms);
  }

  beginSignal() {
    this.clearTimers();
    this.phase = 'signal';
    this.signal = null;
    this.votes.clear();
    this.flareArmed = false;
    this.startTurnTimer();
  }

  // Words a crew leaves unfound are remembered; they are what earns a catch-up guess on a later turn.
  noteMissed() {
    const sig = this.signal;
    if (!sig || sig.n === 0 || sig.catchup || sig.found >= sig.n) return;
    const crew = this.crews[this.turn];
    crew.owed += sig.n - sig.found;
    crew.missed.push({ word: sig.word, n: sig.n });
  }

  nextTurn() {
    this.noteMissed();
    do { this.turn = (this.turn + 1) % this.crews.length; } while (this.crews[this.turn].sunk);
    this.beginSignal();
  }

  addLog(text) {
    this.log.push({ crew: this.turn, text });
    if (this.log.length > 40) this.log.shift();
  }

  win(c, reason) {
    this.clearTimers();
    this.phase = 'over';
    this.winner = c;
    this.reason = reason;
    this.votes.clear();
    this.emit('win', { crew: c });
  }

  giveSignal(p, rawWord, rawN) {
    need(this.phase === 'signal' && p.keeper && p.crew === this.turn, 'It is not your turn to signal.');
    const word = String(rawWord || '').trim().toUpperCase();
    need(word, 'Type a one-word signal.');
    need(/^[\p{L}\p{N}'’-]{1,20}$/u.test(word), 'One word only, up to 20 letters.');
    const clash = this.tiles.find((t) => !t.up && (t.w === word || t.w.split(' ').some((part) =>
      Math.min(part.length, word.length) >= 3 && (part.includes(word) || word.includes(part)))));
    need(!clash, `Too close to ${clash && clash.w}, which is on the board.`);
    const n = Number(rawN);
    need(Number.isInteger(n) && n >= 0 && n <= 9, 'Pick a number from 0 to 9.');
    // The number is the guess limit. Zero means no limit.
    this.signal = { word, n, left: n === 0 ? null : n, found: 0, catchup: false };
    this.phase = 'guess';
    this.addLog(`${word} ${n === 0 ? '0 (unlimited)' : n}`);
    this.emit('signal', { crew: this.turn, word, n });
    this.startTurnTimer();
  }

  vote(p, target) {
    need(this.phase === 'guess' && p.crew === this.turn && !p.keeper, 'It is not your turn to guess.');
    if (target !== 'pass') {
      need(Number.isInteger(target) && this.tiles[target] && !this.tiles[target].up, 'That word is already turned.');
    }
    if (this.votes.get(p.id) === target) this.votes.delete(p.id);
    else this.votes.set(p.id, target);
    this.checkLock();
  }

  // When more than half of the online guessers agree, a short countdown starts, then the pick locks in.
  checkLock() {
    let target = null;
    if (this.phase === 'guess') {
      const voters = this.guessers(this.turn);
      const tally = new Map();
      for (const p of voters) {
        if (this.votes.has(p.id)) tally.set(this.votes.get(p.id), (tally.get(this.votes.get(p.id)) || 0) + 1);
      }
      for (const [t, count] of tally) if (count > voters.length / 2) target = t;
    }
    if (this.lock && this.lock.target === target) return;
    clearTimeout(this.lockTimer);
    this.lock = null;
    if (target === null) return;
    this.lock = { target, at: Date.now() + LOCK_MS };
    this.emit('locking', {});
    this.lockTimer = setTimeout(() => {
      this.lock = null;
      this.votes.clear();
      if (target === 'pass') { this.emit('pass', { crew: this.turn }); this.nextTurn(); } else this.resolve(target);
      this.changed();
    }, LOCK_MS);
  }

  resolve(i) {
    const tile = this.tiles[i];
    const c = this.turn;
    const crew = this.crews[c];
    if (this.flareArmed) {
      this.flareArmed = false;
      crew.flare = false;
      tile.mark = { crew: c, ok: tile.k === c };
      this.addLog(`Flare on ${tile.w}: ${tile.mark.ok ? 'theirs' : 'not theirs'}`);
      this.emit('flare', { crew: c, i, ok: tile.mark.ok });
      return;
    }
    tile.up = true;
    this.emit('flip', { crew: c, i, kind: tile.k, good: tile.k === c });
    this.addLog(`${this.signal.catchup ? 'Catch-up, ' : ''}${tile.w}: ${tile.k === STORM ? 'the maelstrom' : tile.k === FOG ? 'fog' : this.crewName(tile.k)}`);

    if (tile.k === STORM) {
      crew.sunk = true;
      const afloat = this.crews.map((_, x) => x).filter((x) => !this.crews[x].sunk);
      if (afloat.length === 1) this.win(afloat[0], `${this.crewName(c)} sailed into the maelstrom.`);
      else this.nextTurn();
      return;
    }
    if (tile.k === FOG) { this.nextTurn(); return; }

    const owner = this.crews[tile.k];
    owner.left--;
    if (owner.left === 0 && !owner.sunk) {
      this.win(tile.k, tile.k === c ? 'Every word found.' : `${this.crewName(c)} found their last word for them.`);
      return;
    }
    if (tile.k !== c) { this.nextTurn(); return; }
    if (this.signal.catchup) {
      crew.owed--;
      if (crew.owed === 0) crew.missed = [];
      this.nextTurn();
      return;
    }
    this.signal.found++;
    if (this.signal.left === null || --this.signal.left > 0) return;
    // Everything from this signal is found. One separate guess at a word missed on an earlier turn, if there is one.
    if (this.settings.catchup && crew.owed > 0) {
      this.signal.catchup = true;
      this.emit('catchup', { crew: c, missed: crew.missed });
    } else this.nextTurn();
  }

  // ---------- actions from phones ----------
  act(p, a) {
    if (!p.on) { p.on = true; if (!p.conns) this.markOffSoon(p); } // a tap proves they are here
    const host = () => need(p.id === this.hostId, 'Only the host can do that.');
    switch (a.type) {
      case 'crew': {
        need(!this.playing || this.guessers(p.crew).length > 1 || !p.on, 'Your crew needs you until this game ends.');
        need(!this.playing || !p.keeper, 'Keepers cannot switch mid-game.');
        // Someone who has seen a rival's pins is fine; someone who has seen the chart is not.
        need(Number.isInteger(a.crew) && a.crew >= 0 && a.crew < this.settings.crews, 'No such crew.');
        p.crew = a.crew;
        this.votes.delete(p.id);
        this.checkLock();
        break;
      }
      case 'leave':
        this.remove(p);
        break;
      case 'name': {
        const name = cleanName(a.name);
        need(name, 'Enter a name first.');
        need(!this.players.some((q) => q !== p && q.name.toLowerCase() === name.toLowerCase()), 'Someone already has that name.');
        p.name = name;
        break;
      }
      case 'logo':
        need(validLogo(a.logo), 'No such logo.');
        p.logo = a.logo;
        break;
      case 'look': {
        need(!this.playing, 'Finish the game first.');
        const look = this.looks[p.crew];
        const others = this.looks.slice(0, this.settings.crews).filter((l) => l !== look);
        if ('name' in a) {
          need(Number.isInteger(a.name) && Looks.teams[a.name], 'No such crew name.');
          need(!others.some((l) => l.name === a.name), 'Another crew has that name.');
          look.name = a.name;
        }
        if ('color' in a) {
          need(Number.isInteger(a.color) && Looks.colors[a.color], 'No such colour.');
          need(!others.some((l) => l.color === a.color), 'Another crew has that colour.');
          look.color = a.color;
        }
        break;
      }
      case 'boat': {
        need(!this.playing, 'Boats are already at sea.');
        need(typeof a.id === 'string' && Object.prototype.hasOwnProperty.call(Boats.byId, a.id), 'No such boat.');
        const before = this.boatOf(p.crew);
        p.boat = a.id;
        this.boatSeq = (this.boatSeq || 0) + 1;
        p.boatAt = this.boatSeq;
        if (this.boatOf(p.crew) !== before) this.emit('boat', { crew: p.crew, group: Boats.byId[this.boatOf(p.crew)].group });
        break;
      }
      case 'wantKeeper':
        p.wantsKeeper = !!a.on;
        break;
      case 'takeKeeper': {
        need(this.playing, 'No game running.');
        const old = this.inCrew(p.crew).find((q) => q.keeper);
        need(!old || !old.on, 'Your keeper is still here.');
        if (old) old.keeper = false;
        p.keeper = true;
        p.timesKeeper++;
        this.votes.delete(p.id);
        this.checkLock();
        break;
      }
      case 'signal': this.giveSignal(p, a.word, a.n); break;
      case 'vote': this.vote(p, a.target); break;
      case 'flare':
        need(this.phase === 'guess' && p.crew === this.turn && !p.keeper, 'It is not your turn.');
        need(this.crews[p.crew].flare, 'Your flare is spent.');
        this.flareArmed = !this.flareArmed;
        this.votes.clear();
        this.checkLock();
        break;
      case 'shout': {
        // Keepers stay silent while the chart is secret, or a well-timed shout gives the game away.
        need(!(this.playing && p.keeper), 'Keepers must keep quiet.');
        need(SHOUTS[a.n], 'Unknown shout.');
        if (Date.now() - (p.shoutAt || 0) < SHOUT_GAP_MS) return;
        p.shoutAt = Date.now();
        this.emit('shout', { text: SHOUTS[a.n], logo: p.logo, crew: p.crew });
        break;
      }
      case 'say': {
        need(this.settings.typed, 'The host has turned typed messages off.');
        need(!(this.playing && p.keeper), 'Keepers must keep quiet.');
        const text = String(a.text || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202f\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
        need(text, 'Type a message first.');
        need([...text].length <= TYPED_MAX, `Keep it to ${TYPED_MAX} characters.`);
        need(Date.now() - (p.saidAt || 0) >= TYPED_GAP_MS, 'Give it a couple of seconds.');
        p.saidAt = Date.now();
        this.emit('shout', { text, logo: p.logo, crew: p.crew, typed: true });
        break;
      }
      case 'set': host(); this.configure(a); break;
      case 'shuffle':
        host();
        need(!this.playing, 'Finish the game first.');
        shuffle(this.players.slice()).sort((x, y) => y.on - x.on).forEach((q, i) => { q.crew = i % this.settings.crews; });
        break;
      case 'start': host(); this.start(); break;
      case 'rules': host(); this.emit('rules', {}); break;
      case 'skip': host(); need(this.playing, 'No game running.'); this.addLog('Turn skipped by host'); this.nextTurn(); break;
      case 'lobby':
        host();
        this.toLobby();
        break;
      case 'kick': {
        host();
        const q = this.players.find((x) => x.id === a.id);
        need(q && q !== p, 'Cannot remove that player.');
        this.remove(q);
        break;
      }
      default: need(false, 'Unknown action.');
    }
    this.changed();
  }

  toLobby() {
    this.resetGame();
    this.players.forEach((q) => { q.keeper = false; });
    this.phase = 'lobby';
  }

  configure(a) {
    const s = this.settings;
    if ('music' in a) s.music = !!a.music;
    if ('voice' in a) s.voice = !!a.voice;
    if ('typed' in a) s.typed = !!a.typed;
    if (!('crews' in a || 'timer' in a || 'packs' in a || 'board' in a || 'flare' in a || 'catchup' in a || 'custom' in a)) return;
    need(!this.playing, 'Finish the game first.');
    if ('crews' in a) {
      need(SHARE[a.crews], `2 to ${MAX_CREWS} crews.`);
      if (this.phase === 'over' && a.crews !== s.crews) this.toLobby(); // the finished board no longer fits the crews
      s.crews = Number(a.crews);
      for (let c = 0; c < s.crews; c++) { // a crew that just joined in may clash with a look someone already took
        const earlier = this.looks.slice(0, c);
        if (earlier.some((l) => l.name === this.looks[c].name)) this.looks[c].name = this.freeLook(c, 'name', Looks.teams.length);
        if (earlier.some((l) => l.color === this.looks[c].color)) this.looks[c].color = this.freeLook(c, 'color', Looks.colors.length);
      }
      this.fitBoard();
      const extra = this.players.filter((p) => p.crew >= s.crews);
      extra.forEach((p) => { p.crew = -1; });
      extra.forEach((p) => { p.crew = this.smallestCrew(); });
    }
    if ('timer' in a) { need(TIMERS.includes(a.timer), 'Bad timer.'); s.timer = a.timer; }
    if ('flare' in a) s.flare = !!a.flare;
    if ('catchup' in a) s.catchup = !!a.catchup;
    if ('custom' in a) {
      s.custom = [...new Set(String(a.custom).split(/[,\n]/).map((w) => w.trim().toUpperCase().slice(0, 16)).filter(Boolean))].slice(0, 400);
    }
    if ('packs' in a) {
      const ids = Array.isArray(a.packs) ? [...new Set(a.packs)] : [];
      need(ids.length && ids.every((id) => id === 'custom' || id === 'random' || (typeof id === 'string' && Object.prototype.hasOwnProperty.call(packs, id))), 'Pick at least one theme.');
      s.packs = ids.includes('random') ? ['random'] : ids;
    }
    if ('board' in a) {
      const [c, r] = Array.isArray(a.board) ? a.board : [];
      need(Number.isInteger(c) && Number.isInteger(r) && c >= COLS[0] && c <= COLS[1] && r >= ROWS[0] && r <= ROWS[1], `Boards go from ${COLS[0]} x ${ROWS[0]} to ${COLS[1]} x ${ROWS[1]}.`);
      const min = this.minBoard();
      need(c * r >= min, `With ${this.players.length} players in ${s.crews} crews, the board needs at least ${min} words.`);
      this.wantedBoard = [c, r];
      this.fitBoard();
    }
  }

  // ---------- what each screen is allowed to see ----------
  view(p) {
    const now = Date.now();
    // Only keepers and the end screen get the hidden chart.
    const seesChart = this.phase === 'over' || (this.playing && !!p && p.keeper);
    const pins = {};
    this.votes.forEach((t, id) => { (pins[t] = pins[t] || []).push(id); });
    const s = this.settings;
    const v = {
      code: this.code,
      phase: this.phase,
      gameNo: this.gameNo,
      max: MAX_PLAYERS,
      settings: { crews: s.crews, timer: s.timer, packs: s.packs, board: s.board, minBoard: this.minBoard(), typed: s.typed, flare: s.flare, catchup: s.catchup, music: s.music, voice: s.voice, customCount: s.custom.length },
      packs: Object.keys(packs).map((id) => ({ id, label: packs[id].label })),
      theme: this.phase === 'lobby' ? this.themeLabel(s.packs) : this.theme,
      typedMax: TYPED_MAX,
      looks: this.looks.slice(0, s.crews),
      crewNames: this.looks.slice(0, s.crews).map((_, c) => this.crewName(c)),
      crews: this.crews,
      boats: this.looks.slice(0, s.crews).map((_, c) => this.boatOf(c)),
      players: this.players.map((q) => ({
        id: q.id, name: q.name, logo: q.logo, crew: q.crew, keeper: q.keeper, wants: q.wantsKeeper, boat: q.boat, on: q.on, host: q.id === this.hostId,
      })),
      shouts: SHOUTS,
      cols: this.cols,
      tiles: this.tiles.map((t, i) => ({
        w: t.w, up: t.up, k: t.up || seesChart ? t.k : null, mark: t.mark, pins: pins[i] || [],
      })),
      passPins: pins.pass || [],
      turn: this.turn,
      signal: this.signal,
      flareArmed: this.flareArmed,
      voters: this.playing ? this.guessers(this.turn).length : 0,
      lock: this.lock && { target: this.lock.target, ms: Math.max(0, this.lock.at - now), of: LOCK_MS },
      timeLeft: this.deadline ? Math.max(0, this.deadline - now) : null,
      log: this.log.slice(-8),
      winner: this.winner,
      reason: this.reason,
      seq: this.seq,
      events: this.events,
    };
    if (p) v.you = { id: p.id, crew: p.crew, keeper: p.keeper, host: p.id === this.hostId };
    return v;
  }

  destroy() {
    clearTimeout(this.hostTimer);
    this.clearTimers();
    this.players.forEach((p) => clearTimeout(p.offTimer));
  }
}

module.exports = { Room, GameError, MAX_PLAYERS, FOG, STORM };
