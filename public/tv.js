// TV screen. Older JavaScript on purpose: many smart-TV browsers are several years behind.
var $ = function (id) { return document.getElementById(id); };
var S = null, joinUrl = '', stream = null, seenEvent = -1, boardGame = -1, tileEls = [], clockEnd = 0, splashEnd = null, splashQueue = [];

function fit() { document.documentElement.style.fontSize = Math.min(window.innerWidth / 100, window.innerHeight / 56.25) + 'px'; }
window.addEventListener('resize', fit); fit();

function connect() {
  var m = /[?&]room=([a-z]{4})/i.exec(location.search);
  post('/api/create', { want: m ? m[1] : store('foghorn_tv') }).then(function (r) {
    if (!r.code) throw new Error();
    store('foghorn_tv', r.code);
    joinUrl = r.url;
    $('qr').src = '/qr.svg?room=' + r.code;
    $('addr').textContent = 'or go to ' + r.base.replace(/^https?:\/\//, '') + ' and enter';
    $('code').textContent = r.code;
    $('late').innerHTML = 'Join: ' + esc(r.base.replace(/^https?:\/\//, '')) + ' <b>' + r.code + '</b>';
    if (stream) stream.close();
    seenEvent = -1;
    stream = new EventSource('/events?role=tv&room=' + r.code);
    stream.onmessage = function (e) { $('lost').hidden = true; S = JSON.parse(e.data); render(); };
    stream.onerror = function () {
      $('lost').hidden = false;
      if (stream.readyState === 2) setTimeout(connect, 2000); // server restarted: open a new room
    };
  }).catch(function () { $('lost').hidden = false; setTimeout(connect, 2000); });
}

// Free hosting sleeps after 15 quiet minutes, which would close the room. Check in while people are playing.
setInterval(function () {
  if (S && S.players.some(function (p) { return p.on; })) post('/api/check', { room: S.code }).catch(function () {});
}, 4 * 60 * 1000);

function person(p) {
  return '<div class="person' + (p.on ? '' : ' off') + '">' + logoSvg(p.logo) + '<span>' + esc(p.name) + '</span>' +
    (p.host ? '<i>host</i>' : '') + (p.wants ? '<i>wants to be keeper</i>' : '') + '</div>';
}

function render() {
  var lobby = S.phase === 'lobby';
  setLooks(S.looks);
  document.body.className = 'crews' + S.crewNames.length;
  $('lobby').hidden = !lobby;
  $('game').hidden = lobby;
  Scene.update(S);
  Sound.music(S.settings.music, S.lock ? 'lock' : S.phase, S.phase === 'guess' && S.crews.some(function (c) { return c.left <= 2; }));
  if (lobby) renderLobby(); else renderGame();
  if (seenEvent !== -1) S.events.forEach(function (e) { if (e.seq > seenEvent) onEvent(e); });
  seenEvent = S.seq;
}

var rosterHtml = '', statusHtml = '', scoreWas = [], pinWas = {};
function renderLobby() {
  boardGame = -1;
  var html = S.crewNames.map(function (name, c) {
    var crew = S.players.filter(function (p) { return p.crew === c; });
    return '<div class="crewbox c' + c + (crew.length > 8 || S.crewNames.length > 4 ? ' many' : '') + '"><h2>' + crewMark(c) + name + '</h2><p class="ship">' + Boats.byId[S.boats[c]].name + '</p>' + crew.map(person).join('') + '</div>';
  }).join('');
  if (html !== rosterHtml) { $('crewlists').innerHTML = html; rosterHtml = html; }
  $('crewlists').className = 'n' + S.crewNames.length;
  renderSetup();
  var away = S.players.filter(function (p) { return !p.on; }).map(function (p) { return p.name; });
  var host = S.players.filter(function (p) { return p.host; })[0];
  var short = S.crewNames.some(function (_, c) { return S.players.filter(function (p) { return p.crew === c; }).length < 2; });
  $('lobbymsg').textContent = !host ? 'First one in is the host.' :
    S.players.length + ' of ' + S.max + ' aboard. ' + (short ? 'Each crew needs at least 2 players.' : host.name + ' can start the game.') +
    (away.length ? ' Phone asleep: ' + away.slice(0, 3).join(', ') + (away.length > 3 ? ' and ' + (away.length - 3) + ' more' : '') + '.' : '');
}

function renderSetup() { $('setup').innerHTML = 'Theme: <b>' + esc(S.theme) + '</b> &nbsp; Board: <b>' + S.settings.board[0] + ' × ' + S.settings.board[1] + '</b>'; }

function renderGame() {
  var over = S.phase === 'over', act = over ? S.winner : S.turn, i;
  document.documentElement.style.setProperty('--act', 'var(--c' + act + ')');
  var scoreHtml = S.crews.map(function (c, n) {
    return '<div class="score c' + n + (scoreWas[n] !== undefined && c.left < scoreWas[n] ? ' bump' : '') + (n === act ? ' turn' : '') + (c.sunk ? ' sunk' : '') + '">' + crewMark(n) + c.left + '</div>';
  }).join('');
  if (scoreHtml.replace(/ bump/g, '') !== scoreWas.html) { $('scores').innerHTML = scoreHtml; scoreWas = S.crews.map(function (c) { return c.left; }); scoreWas.html = scoreHtml.replace(/ bump/g, ''); }

  var keeper = S.players.filter(function (p) { return p.crew === S.turn && p.keeper; })[0];
  var st = $('status');
  st.className = 'c' + act;
  var stHtml;
  if (over) stHtml = '<b>' + S.crewNames[S.winner] + ' win!</b><small>' + esc(S.reason) + '</small>';
  else if (S.phase === 'signal') stHtml = 'Waiting for a signal from ' + (keeper ? esc(keeper.name) : 'the keeper') + '<small>' + S.crewNames[S.turn] + '</small>';
  else if (S.signal.catchup) stHtml = '<b>CATCH-UP GUESS</b><small>One word missed from: ' + missedList(S.crews[S.turn]) + '</small>';
  else stHtml = '<b>' + esc(S.signal.word) + ' ' + S.signal.n + '</b><small>' + (S.signal.left === null ? 'Unlimited guesses' : S.signal.left + (S.signal.left === 1 ? ' guess left' : ' guesses left') + (S.settings.catchup && S.crews[S.turn].owed ? ', then a catch-up' : '')) + '</small>';

  if (stHtml !== statusHtml) { st.innerHTML = statusHtml = stHtml; void st.offsetWidth; st.className += ' enter'; }

  $('game').classList.toggle('catchup', S.phase === 'guess' && S.signal.catchup);
  if (boardGame !== S.gameNo || tileEls.length !== S.tiles.length) buildBoard();
  var logos = {};
  S.players.forEach(function (p) { logos[p.id] = p.logo; });
  for (i = 0; i < S.tiles.length; i++) paintTile(i, logos, over);

  clockEnd = S.timeLeft === null ? 0 : Date.now() + S.timeLeft;
  tick();
  var h = '';
  if (S.phase === 'guess') {
    if (S.lock) h = S.lock.target === 'pass' ? 'Ending the turn…' : S.flareArmed ? 'Firing the flare…' : 'Locking it in…';
    else if (S.flareArmed) h = 'Flare ready. Agree on a word to light up.';
    else if (S.signal.catchup) h = 'Pick a word you missed on an earlier turn, or skip.';
    else h = 'Tap a word on your phone. More than half of the ' + S.crewNames[S.turn] + ' must agree.';
    h = '<span>' + h + '</span>' + (S.passPins.length ? '<span>&nbsp; Done:</span>' + S.passPins.map(function (id) { return logoSvg(logos[id]); }).join('') : '');
  } else if (over) h = 'The host can start the next game from their phone.';
  $('hint').innerHTML = h;
  var lastLog = S.log[S.log.length - 1];
  $('log').textContent = lastLog && !over ? S.crewNames[lastLog.crew] + ': ' + lastLog.text : '';
}

function buildBoard() {
  var b = $('board');
  b.innerHTML = '';
  b.className = S.tiles.length > 30 ? 'dense' : '';
  var rows = Math.ceil(S.tiles.length / S.cols), gap = S.tiles.length > 30 ? 0.5 : 0.8;
  var tileW = (95.2 - gap * (S.cols - 1)) / S.cols - 1.4, tileH = (36 - gap * (rows - 1)) / rows;
  b.style.gridGap = gap + 'rem';
  b.style.gridTemplateColumns = 'repeat(' + S.cols + ', minmax(0, 1fr))';
  b.style.gridAutoRows = '1fr';
  tileEls = S.tiles.map(function (t) {
    var d = document.createElement('div');
    d.innerHTML = '<span></span><div class="extra"></div>';
    d.firstChild.textContent = t.w;
    // As big as the tile allows: the longest single word sets the width, the number of words sets the height.
    var parts = t.w.split(/[ -]/), longest = Math.max.apply(null, parts.map(function (x) { return x.length; }));
    var oneLine = Math.min(3.2, tileH * 0.42, tileW / (t.w.length * 0.5));
    var stacked = parts.length > 1 ? Math.min(3.2, tileH * 0.8 / parts.length, tileW / (longest * 0.5)) : 0;
    d.style.fontSize = Math.max(oneLine, stacked) + 'rem';
    if (stacked <= oneLine) d.firstChild.style.whiteSpace = 'nowrap';
    b.appendChild(d);
    return { el: d, extra: d.lastChild, html: '' };
  });
  pinWas = {};
  scoreWas = [];
  var pace = Math.min(45, 1300 / S.tiles.length);
  if (S.phase === 'signal') tileEls.forEach(function (T, i) { // deal the words in, then let go so later animations can run
    T.dealing = true; T.el.style.animationDelay = i * pace + 'ms';
    setTimeout(function () { T.dealing = false; T.el.style.animationDelay = ''; T.el.className = T.el.className.replace(' deal', ''); }, i * pace + 600);
  });
  boardGame = S.gameNo;
}

function paintTile(i, logos, over) {
  var t = S.tiles[i], T = tileEls[i], locking = S.lock && S.lock.target === i;
  var cls = 'tile' + (t.up ? ' up ' + kindClass(t.k) : over ? ' ghost ' + kindClass(t.k) : '') + (locking ? ' locking' : '') + (T.dealing && !over ? ' deal' : '');
  if (T.el.className !== cls) T.el.className = cls;
  var html = t.up || over ? kindMark(t.k) : '';
  if (!t.up && !over) {
    if (t.pins.length) html += '<div class="pins">' + t.pins.slice(0, 5).map(function (id) { return logoSvg(logos[id]).replace('class="logo"', 'class="logo' + (pinWas[id] === i ? '' : ' new') + '"'); }).join('') + '</div>';
    if (t.mark) html += '<div class="flared c' + t.mark.crew + '"><span>' + (t.mark.ok ? 'YES, ' : 'NOT ') + S.crewNames[t.mark.crew].toUpperCase() + '</span></div>';
  }
  if (html.replace(/ new"/g, '"') !== T.html) { T.extra.innerHTML = html; T.html = html.replace(/ new"/g, '"'); if (t.pins.some(function (id) { return pinWas[id] !== i; }) && !over) Sound.play('pop'); }
  t.pins.forEach(function (id) { pinWas[id] = i; });
  var bar = T.extra.querySelector('.fill');
  if (locking && !bar) {
    bar = document.createElement('div');
    bar.className = 'fill';
    bar.style.animationDuration = S.lock.of + 'ms';
    bar.style.animationDelay = (S.lock.ms - S.lock.of) + 'ms';
    T.extra.appendChild(bar);
  } else if (!locking && bar) T.extra.removeChild(bar);
}

var lastTick = 99;
function tick() {
  if (!clockEnd) { $('clock').textContent = ''; return; }
  var s = Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000));
  $('clock').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60;
  $('clock').className = s <= 10 ? 'low' : '';
  if (s <= 10 && s > 0 && s < lastTick) Sound.play('tick');
  lastTick = s;
}
setInterval(tick, 250);

// Banners queue, so "maelstrom" and "win" do not cover each other.
function splash(crew, big, small) { splashQueue.push([crew, big, small]); if (!splashEnd) nextSplash(); }
function nextSplash() {
  var s = splashQueue.shift(), el = $('splash');
  el.className = '';
  if (!s) { splashEnd = null; return; }
  el.innerHTML = '<b>' + esc(s[1]) + '</b>' + esc(s[2]);
  void el.offsetWidth; // restart the animation
  el.className = 'go c' + s[0] + (s[1].length > 13 ? ' long' : '');
  splashEnd = setTimeout(nextSplash, 2700);
}

function say(text) {
  if (!S.settings.voice || !window.speechSynthesis || !speechSynthesis.getVoices().length || ruleAt >= 0 || $('sound').hidden === false) return;
  var u = new SpeechSynthesisUtterance(text); u.rate = 1.05;
  Sound.duck(true); u.onend = u.onerror = function () { if (ruleAt < 0) Sound.duck(false); };
  setTimeout(function () { Sound.duck(false); }, 5000);
  speechSynthesis.speak(u);
}
function quake() { var m = $('game'); m.classList.remove('quake'); void m.offsetWidth; m.classList.add('quake'); }

function onEvent(e) {
  var name = S.crewNames[e.crew];
  if (e.type === 'rules') { readRules(); return; }
  if (e.type === 'start') stopRules();
  if (e.type === 'flip') {
    Sound.play(e.good ? 'good' : e.kind === 'fog' ? 'fog' : e.kind === 'storm' ? 'storm' : 'bad');
    var el = tileEls[e.i] && tileEls[e.i].el;
    if (el) Scene.burstAt(el, e.kind === 'fog' ? '#DCE5E3' : e.kind === 'storm' ? '#8FA3AD' : e.kind, e.good ? 60 : 34);
    if (e.kind === 'storm') { Scene.storm(); quake(); say('Maelstrom! The ' + name + ' are sunk.'); }
    else if (!e.good && e.kind !== 'fog') quake();
    if (e.kind === 'storm') splash(e.crew, 'MAELSTROM', name + ' are sunk');
    return;
  }
  if (e.type === 'boat') { Sound.play(e.group); return; }
  Sound.play(e.type);
  if (e.type === 'shout') { Scene.shout(e.text, e.logo, e.crew, e.typed); return; }
  if (e.type === 'flare' && tileEls[e.i]) Scene.burstAt(tileEls[e.i].el, e.ok ? e.crew : '#FFFFFF', 70);
  if (e.type === 'signal') say(e.word.toLowerCase() + ', ' + (e.n || 'zero. Unlimited') + '.');
  if (e.type === 'catchup') { splash(e.crew, 'CATCH-UP', 'One try at a word missed from: ' + e.missed.slice(-3).map(function (m) { return m.word + ' ' + m.n; }).join(', ')); say('All found! Catch-up guess.'); }
  if (e.type === 'start') say('All aboard! ' + name + ' go first.');
  if (e.type === 'start') splash(e.crew, name.toUpperCase(), 'go first. Theme: ' + e.theme);
  if (e.type === 'signal') splash(e.crew, e.word + ' ' + e.n, 'Signal to the ' + name);
  if (e.type === 'win') {
    Scene.party(e.crew);
    say('The ' + name + ' win!');
    splash(e.crew, name.toUpperCase() + ' WIN', S.reason);
  }
}

// ---------- rules, read aloud when the TV has a voice, always captioned ----------
var RULES = [
  ['The fog is in', 'Words are scattered across the sea. Some belong to your crew, some to rival crews. Nobody knows which, except the keepers.'],
  ['Keepers', 'Each crew has one keeper with a secret chart on their phone. On your turn, the keeper sends one word and a number.'],
  ['The signal', 'The word hints at several of your words at once. The number says how many. It cannot be a word on the board.'],
  ['Crew', 'Talk it over, then tap a word on your phone. When more than half of you agree, it locks in after three seconds.'],
  ['What you find', 'One of yours? Keep going, up to the number in the signal. Fog or a rival word ends your turn.'],
  ['Catching up', 'Missed a word on an earlier turn? Find everything in your new signal, and you get one separate catch-up guess to go back for it.'],
  ['The maelstrom', 'A maelstrom hides behind one word, or two on a big board. Touch it and your crew is sunk.'],
  ['The flare', 'Once per game, fire a flare instead of guessing. It tells everyone whether a word is yours without turning it over.'],
  ['To win', 'Find all of your words first. Good luck out there.']
];
var ruleAt = -1, ruleTimer = null;
function readRules() { stopRules(); $('rules').hidden = false; Sound.duck(true); ruleAt = 0; ruleStep(); }
function stopRules() {
  clearTimeout(ruleTimer); ruleAt = -1; $('rules').hidden = true; Sound.duck(false);
  if (window.speechSynthesis) speechSynthesis.cancel();
}
function ruleStep() {
  var rules = RULES.filter(function (r) { return !S || (r[0] === 'The flare' ? S.settings.flare : r[0] === 'Catching up' ? S.settings.catchup : true); });
  if (ruleAt < 0) return;
  if (ruleAt >= rules.length) { stopRules(); return; }
  var r = rules[ruleAt].slice(), mine = ruleAt, done = false;
  $('ruletitle').textContent = r[0];
  $('ruletext').textContent = r[1];
  function next() { if (done || ruleAt !== mine) return; done = true; clearTimeout(ruleTimer); ruleAt++; ruleStep(); }
  var spoken = window.speechSynthesis && speechSynthesis.getVoices().length > 0;
  if (spoken) {
    var u = new SpeechSynthesisUtterance(r[1]);
    u.rate = 1.02;
    u.onend = function () { setTimeout(next, 500); };
    speechSynthesis.speak(u);
  }
  ruleTimer = setTimeout(next, r[1].length * (spoken ? 110 : 62) + 2500); // also moves on if the voice stalls
}
if (window.speechSynthesis) speechSynthesis.getVoices();

function enableSound() { Sound.start(); $('sound').hidden = true; }
$('sound').addEventListener('click', enableSound);
document.addEventListener('keydown', function (e) {
  if (e.key === 'f' && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  enableSound();
});
$('sound').focus();
connect();
