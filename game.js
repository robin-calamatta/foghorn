'use strict';
// Game rules and room state. No networking in here: server.js calls join/act and listens to onChange.
const crypto = require('crypto');
const { packs } = require('./words');
const Boats = require('./public/boats');

const MAX_PLAYERS = 20;
const LOCK_MS = Number(process.env.LOCK_MS) || 3000; // how long a majority must hold before a word flips
const OFFLINE_GRACE_MS = Number(process.env.OFFLINE_GRACE_MS) || 5000; // phones that lock briefly stay "online"
const TIMERS = [0, 60, 90, 120, 180];
const CREWS = ['Gulls', 'Whales', 'Crabs', 'Eels'];

// Words per crew in turn order (earlier crews need more), then fog and maelstrom tiles.
const LAYOUTS = {
  2: { cols: 6, crews: [8, 7], fog: 8, storm: 1 },
  3: { cols: 6, crews: [8, 7, 6], fog: 8, storm: 1 },
  4: { cols: 7, crews: [7, 7, 6, 6], fog: 8, storm: 1 },
};

const SHOUTS = ['AHOY!', 'HA HA!', 'NOOO!', 'HURRY UP!', 'NICE ONE!', 'HMMM...'];
const SHOUT_GAP_MS = 1200;

const FOG = 'fog';
const STORM = 'storm';

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const cleanName = (raw) => String(raw || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14);

class GameError extends Error {}
const need = (ok, msg) => { if (!ok) throw new GameError(msg); };

class Room {
  constructor(code, onChange) {
    this.code = code;
    this.onChange = onChange;
    this.players = [];
    this.hostId = null;
    this.settings = { crews: 2, timer: 0, pack: 'everyday', flare: true, catchup: true, music: true, voice: true, custom: [] };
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

  join(rawName, flag) {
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
      flag: /^[0-7][0-5][0-5]$/.test(flag) ? flag : '001',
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
    this.emit('join', { name });
    this.markOffSoon(player); // cancelled when the phone's stream connects
    this.changed();
    return player;
  }

  connect(p) {
    p.conns++;
    clearTimeout(p.offTimer);
    if (!p.on) { p.on = true; this.checkLock(); }
    if (!this.players.some((q) => q.id === this.hostId && q.on)) this.hostId = p.id;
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
        const next = this.players.find((q) => q.on);
        if (next) this.hostId = next.id;
      }
      this.checkLock();
      this.changed();
    }, OFFLINE_GRACE_MS);
  }

  remove(p) {
    clearTimeout(p.offTimer);
    this.players = this.players.filter((q) => q !== p);
    this.votes.delete(p.id);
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
      need(count >= 2, `Each crew needs at least 2 players. ${CREWS[c]} have ${count}.`);
    }
    this.resetGame();
    const layout = LAYOUTS[n];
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
    const words = this.drawWords(kinds.length);
    this.cols = layout.cols;
    this.tiles = kinds.map((k, i) => ({ w: words[i], k, up: false, mark: null }));
    this.emit('start', { crew: this.turn });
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

  drawWords(count) {
    const own = this.settings.pack === 'custom' ? this.settings.custom : packs[this.settings.pack].words;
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
    this.addLog(`${this.signal.catchup ? 'Catch-up, ' : ''}${tile.w}: ${tile.k === STORM ? 'the maelstrom' : tile.k === FOG ? 'fog' : CREWS[tile.k]}`);

    if (tile.k === STORM) {
      crew.sunk = true;
      const afloat = this.crews.map((_, x) => x).filter((x) => !this.crews[x].sunk);
      if (afloat.length === 1) this.win(afloat[0], `${CREWS[c]} sailed into the maelstrom.`);
      else this.nextTurn();
      return;
    }
    if (tile.k === FOG) { this.nextTurn(); return; }

    const owner = this.crews[tile.k];
    owner.left--;
    if (owner.left === 0 && !owner.sunk) {
      this.win(tile.k, tile.k === c ? 'Every word found.' : `${CREWS[c]} found their last word for them.`);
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
      case 'flag':
        need(/^[0-7][0-5][0-5]$/.test(a.flag), 'Bad flag.');
        p.flag = a.flag;
        break;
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
        this.emit('shout', { text: SHOUTS[a.n], flag: p.flag, crew: p.crew });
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
    if (!('crews' in a || 'timer' in a || 'pack' in a || 'flare' in a || 'catchup' in a || 'custom' in a)) return;
    need(!this.playing, 'Finish the game first.');
    if ('crews' in a) {
      need(LAYOUTS[a.crews], '2 to 4 crews.');
      if (this.phase === 'over' && a.crews !== s.crews) this.toLobby(); // the finished board no longer fits the crews
      s.crews = Number(a.crews);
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
    if ('pack' in a) { need(a.pack === 'custom' || packs[a.pack], 'No such word pack.'); s.pack = a.pack; }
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
      settings: { crews: s.crews, timer: s.timer, pack: s.pack, flare: s.flare, catchup: s.catchup, music: s.music, voice: s.voice, customCount: s.custom.length },
      packs: Object.keys(packs).map((id) => ({ id, label: packs[id].label })),
      crewNames: CREWS.slice(0, s.crews),
      crews: this.crews,
      boats: CREWS.slice(0, s.crews).map((_, c) => this.boatOf(c)),
      players: this.players.map((q) => ({
        id: q.id, name: q.name, flag: q.flag, crew: q.crew, keeper: q.keeper, wants: q.wantsKeeper, boat: q.boat, on: q.on, host: q.id === this.hostId,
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
    this.clearTimers();
    this.players.forEach((p) => clearTimeout(p.offTimer));
  }
}

module.exports = { Room, GameError, MAX_PLAYERS, FOG, STORM };
