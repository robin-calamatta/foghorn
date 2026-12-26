// Phone controller.
const $ = (id) => document.getElementById(id);
let S = null, room = '', token = '', stream = null, num = 2, lastTurnKey = '', toastTimer;
let logo = store('foghorn_logo') || '';

// Icon grid plus background colours. Calls back with a code like "cat.3".
function picker(id, value, onPick) {
  const el = $(id);
  let [icon, color] = value ? value.split('.') : ['', '0'];
  const draw = () => {
    const grid = el.querySelector('.icons'), top = grid ? grid.scrollTop : 0;
    el.innerHTML = `<div class="icons">${Looks.logos.map((x) => `<button type="button" data-icon="${x}" aria-label="${x.replace(/-/g, ' ')}" class="${x === icon ? 'on' : ''}">${logoSvg(x + '.' + color)}</button>`).join('')}</div>` +
      `<div class="swatches">${Looks.colors.map(([n, hex], i) => `<button type="button" data-color="${i}" aria-label="${n}" style="background:${hex}" class="${String(i) === color ? 'on' : ''}"></button>`).join('')}</div>`;
    el.querySelector('.icons').scrollTop = top;
  };
  draw();
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.icon) icon = b.dataset.icon; else color = b.dataset.color;
    draw();
    if (icon) onPick(`${icon}.${color}`);
  };
}
function toast(msg) {
  $('toast').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3000);
}
const act = (type, data) => post('/api/act', { room, token, type, ...data })
  .then((r) => { if (r.error) toast(r.error); return !r.error; })
  .catch(() => { toast('No connection to the game.'); return false; });

// ---------- joining ----------
function closeStream() { if (stream) stream.close(); stream = null; $('app').hidden = true; $('lost').hidden = true; closeDialogs(); }
function showHome(msg) {
  closeStream();
  room = ''; token = ''; S = null;
  history.replaceState(null, '', '/');
  $('join').hidden = true;
  $('home').hidden = false;
  $('code').value = '';
  if (msg) toast(msg);
  findNearby();
}
// On home Wi-Fi the server offers any room that has a TV open, so nobody has to type a code.
async function findNearby() {
  if ($('home').hidden) return;
  try {
    const r = await post('/api/nearby', {});
    $('nearby').innerHTML = (r.rooms || []).map((x) => `<button type="button" class="main" data-code="${x.code}">Join the game on the TV (${x.code})</button>`).join('');
  } catch (e) { $('nearby').innerHTML = ''; }
}
setInterval(() => { if (!document.hidden) findNearby(); }, 5000);
function enterRoom(code) {
  room = code.trim().toUpperCase();
  token = store('foghorn_' + room) || '';
  $('home').hidden = true;
  if (token) resume(); else showJoin();
}
$('nearby').onclick = (e) => { const b = e.target.closest('button'); if (b) enterRoom(b.dataset.code); };
$('codeform').onsubmit = async (e) => {
  e.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  try {
    const r = await post('/api/check', { room: code });
    if (r.error) toast(r.error); else enterRoom(code);
  } catch (err) { toast('Could not reach the game. Are you on the same Wi-Fi as the TV?'); }
};
$('backhome').onclick = () => showHome();

function showJoin(msg) {
  if (!room) { showHome(msg); return; }
  closeStream();
  $('home').hidden = true;
  $('lost').hidden = true;
  $('join').hidden = false;
  $('joincode').textContent = room;
  picker('joinpicker', logo, (code) => { logo = code; });
  $('name').value = store('foghorn_name') || '';
  if (msg) toast(msg);
}
$('join').onsubmit = async (e) => {
  e.preventDefault();
  const code = room;
  if (!$('name').value.trim()) { toast('Enter a name first.'); return; }
  if (!logo) { toast('Pick a logo first.'); return; }
  try {
    const r = await post('/api/join', { room: code, name: $('name').value, logo });
    if (r.error) {
      if (r.status === 404) showHome(r.error); else toast(r.error);
      return;
    }
    room = code;
    token = r.token;
    store('foghorn_name', $('name').value.trim());
    store('foghorn_logo', logo);
    store('foghorn_' + room, token);
    history.replaceState(null, '', '/j/' + room);
    open();
  } catch (err) { toast('Could not reach the game. Are you on the same Wi-Fi as the TV?'); }
};

function open() {
  if (stream) stream.close();
  $('join').hidden = true;
  $('home').hidden = true;
  keepAwake();
  const es = stream = new EventSource(`/events?room=${room}&token=${token}`);
  es.onmessage = (e) => { $('lost').hidden = true; S = JSON.parse(e.data); $('app').hidden = false; render(); };
  es.addEventListener('removed', () => { showHome('The host removed you from the room.'); });
  es.onerror = () => {
    if (es !== stream) return;
    $('lost').hidden = false;
    if (es.readyState === EventSource.CLOSED) setTimeout(resume, 1500);
  };
}
async function resume() {
  try {
    const r = await post('/api/check', { room, token });
    if (r.status === 404) showHome('That room has closed. Scan the TV again.');
    else if (r.known) open();
    else showJoin();
  } catch (e) { $('lost').hidden = false; setTimeout(resume, 2000); }
}
// Phones drop the connection when locked; pick straight back up on wake.
document.addEventListener('visibilitychange', () => { if (!document.hidden && token && stream) open(); });

// ---------- drawing ----------
function render() {
  setLooks(S.looks);
  const you = S.you, lobby = S.phase === 'lobby', me = S.players.find((p) => p.id === you.id);
  document.documentElement.style.setProperty('--me', `var(--c${you.crew})`);
  const playing = S.phase === 'signal' || S.phase === 'guess';
  $('shouts').hidden = playing && you.keeper;
  $('say').hidden = !S.settings.typed || (playing && you.keeper);
  $('saytext').maxLength = S.typedMax;
  if ($('look').open) renderLook(you);
  if (!$('shouts').children.length) $('shouts').innerHTML = S.shouts.map((t, i) => `<button type="button" data-n="${i}">${t}</button>`).join('');
  $('app').classList.toggle('myturn', playing && you.crew === S.turn && you.keeper === (S.phase === 'signal'));
  $('top').innerHTML = logoSvg(me.logo) + `<span class="who">${esc(me.name)} <span class="role c${you.crew}">${S.crewNames[you.crew]}${playing && you.keeper ? ', keeper' : ''}</span></span>` +
    (lobby ? '' : S.crews.map((c, i) => `<span class="sc c${i}${playing && i === S.turn ? ' turn' : ''}${c.sunk ? ' sunk' : ''}">${crewMark(i)}${c.left}</span>`).join(''));
  $('lobby').hidden = !lobby;
  $('game').hidden = lobby;
  if (lobby) renderLobby(me); else renderGame(you);
  renderHost(you, playing);
}

function renderLobby(me) {
  $('crews').innerHTML = S.crewNames.map((n, c) => {
    const crew = S.players.filter((p) => p.crew === c);
    return `<button type="button" data-crew="${c}" class="c${c}${c === me.crew ? ' mine' : ''}"><h3>${crewMark(c)}${n}</h3>${crew.map((p) => `<div class="${p.on ? '' : 'off'}">${esc(p.name)}${p.wants ? ' (keeper?)' : ''}</div>`).join('') || 'Empty'}</button>`;
  }).join('');
  $('want').checked = me.wants;
  renderBoats(me);
}
// ---------- boat picker ----------
let boatTab = '', boatCanvases = [];
function renderBoats(me) {
  if (!boatTab) showBoats(me.boat ? Boats.byId[me.boat].group : 'cool');
  const votes = {};
  S.players.forEach((p) => { if (p.crew === me.crew && p.boat) votes[p.boat] = (votes[p.boat] || 0) + 1; });
  $('boatgrid').querySelectorAll('button').forEach((b) => {
    const id = b.dataset.id;
    b.classList.toggle('mine', me.boat === id);
    b.classList.toggle('sailing', S.boats[me.crew] === id);
    b.setAttribute('aria-pressed', me.boat === id);
    b.querySelector('em').textContent = votes[id] || '';
    b.querySelector('em').hidden = !votes[id];
  });
}
function showBoats(group) {
  boatTab = group;
  $('boattabs').innerHTML = Boats.groups.map(([id, label]) => `<button type="button" data-g="${id}" class="${id === group ? 'on' : ''}">${label}</button>`).join('');
  $('boatgrid').innerHTML = Boats.list.filter((b) => b.group === group)
    .map((b) => `<button type="button" data-id="${b.id}"><canvas width="230" height="200"></canvas><span>${b.name}</span><em hidden></em></button>`).join('');
  boatCanvases = [...$('boatgrid').querySelectorAll('button')].map((b) => [b.dataset.id, b.firstChild.getContext('2d')]);
}
$('boattabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { showBoats(b.dataset.g); renderBoats(S.players.find((p) => p.id === S.you.id)); } };
$('boatgrid').onclick = (e) => { const b = e.target.closest('button'); if (b) act('boat', { id: b.dataset.id }); };
setInterval(() => {
  if (!S || S.phase !== 'lobby' || document.hidden || $('app').hidden) return;
  const t = performance.now() / 1000;
  boatCanvases.forEach(([id, c], i) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 230, 200);
    c.setTransform(30, 0, 0, 30, 115, 160 + Math.sin(t * 2 + i) * 3);
    c.rotate(Math.sin(t * 1.4 + i) * 0.05);
    Boats.draw(c, id, crewColor(S.you.crew), t + i);
  });
}, 66);

$('crews').onclick = (e) => { const b = e.target.closest('button'); if (b) act('crew', { crew: Number(b.dataset.crew) }); };
$('shouts').onclick = (e) => { const b = e.target.closest('button'); if (b) act('shout', { n: Number(b.dataset.n) }); };
$('want').onchange = (e) => act('wantKeeper', { on: e.target.checked });
$('openlogo').onclick = () => {
  picker('mypicker', S.players.find((p) => p.id === S.you.id).logo, (code) => { logo = code; store('foghorn_logo', code); act('logo', { logo: code }); });
  $('logodlg').showModal();
};
function renderLook(you) {
  const mine = S.looks[you.crew], taken = (key, i) => S.looks.some((l, c) => c !== you.crew && l[key] === i);
  const top = $('looknames').scrollTop;
  $('lookcolors').innerHTML = Looks.colors.map(([n, hex], i) => `<button type="button" data-i="${i}" aria-label="${n}" style="background:${hex}" class="${i === mine.color ? 'on' : ''}" ${taken('color', i) ? 'disabled' : ''}></button>`).join('');
  $('looknames').innerHTML = Looks.teams.map(([n, icon], i) => `<button type="button" data-i="${i}" class="${i === mine.name ? 'on' : ''}" ${taken('name', i) ? 'disabled' : ''}>${iconSvg(icon, 'mark')}${n}</button>`).join('');
  $('looknames').scrollTop = top;
}
$('openlook').onclick = () => { renderLook(S.you); $('look').showModal(); };
$('lookcolors').onclick = (e) => { const b = e.target.closest('button'); if (b) act('look', { color: Number(b.dataset.i) }); };
$('looknames').onclick = (e) => { const b = e.target.closest('button'); if (b) act('look', { name: Number(b.dataset.i) }); };
$('say').onsubmit = (e) => { e.preventDefault(); act('say', { text: $('saytext').value }).then((ok) => { if (ok) { $('saytext').value = ''; $('sayleft').textContent = ''; } }); };
$('saytext').oninput = () => { $('sayleft').textContent = $('saytext').value ? S.typedMax - $('saytext').value.length : ''; };

let wasUp = '', wasPins = {};
function renderGame(you) {
  const over = S.phase === 'over', myTurn = !over && you.crew === S.turn, turnName = S.crewNames[S.turn];
  const guessing = myTurn && !you.keeper && S.phase === 'guess';
  const sig = S.signal && `<b class="c${S.turn}">${esc(S.signal.word)} ${S.signal.n}</b>`;
  const left = S.signal && (S.signal.left === null ? 'unlimited guesses' : `${S.signal.left} ${S.signal.left === 1 ? 'guess' : 'guesses'} left${S.settings.catchup && S.crews[S.turn].owed ? ', then a catch-up' : ''}`);
  let st;
  if (over) st = `<b class="c${S.winner}">${S.crewNames[S.winner]} win!</b> ${esc(S.reason)}`;
  else if (S.crews[you.crew].sunk) st = 'Your crew is sunk. Watch the TV.';
  else if (S.phase === 'signal') st = myTurn ? (you.keeper ? 'Your turn. Link as many of your words as you can.' : 'Your keeper is thinking.') : `${turnName} keeper is thinking.`;
  else if (S.phase === 'guess' && S.signal.catchup) {
    st = `<b class="c${S.turn}">CATCH-UP</b> ${guessing ? 'You found them all! Now pick one word you missed before, or skip.' : `${turnName} get one try at a word they missed.`}<span class="earlier c${S.turn}">Earlier: ${missedList(S.crews[S.turn])}</span>`;
    if (guessing && S.flareArmed) st += 'Flare ready: agree on a word to light up.';
  } else if (guessing) st = `${sig} ${S.flareArmed ? 'Flare ready: agree on a word to light up.' : left}`;
  else st = myTurn ? `${sig} Your crew is guessing. Keep a straight face.` : `${sig} ${turnName} are guessing.`;
  $('status').innerHTML = st;

  const signalling = myTurn && you.keeper && S.phase === 'signal';
  $('signal').hidden = !signalling;
  const key = `${S.gameNo}/${S.turn}/${S.phase}`;
  if (key !== lastTurnKey) {
    lastTurnKey = key;
    if (signalling) { $('word').value = ''; setNum(2); }
    if ((signalling || guessing) && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(150);
  }

  const logos = Object.fromEntries(S.players.map((p) => [p.id, p.logo]));
  const chart = !over && you.keeper;
  $('board').style.setProperty('--cols', S.cols);
  $('board').className = S.phase === 'guess' && S.signal.catchup ? 'catchup' : '';
  const upNow = S.gameNo + ':' + S.tiles.map((t) => (t.up ? 1 : 0)).join('');
  const seen = wasUp.split(':')[0] === String(S.gameNo) ? wasUp.split(':')[1] : '';
  $('board').innerHTML = S.tiles.map((t, i) => {
    const cls = ['tile', t.w.length > 8 && 'long', t.up && 'up', t.up && seen[i] === '0' && 'fresh', t.k !== null && kindClass(t.k), chart && 'chart',
      t.pins.includes(you.id) && 'mine', S.lock && S.lock.target === i && 'locking'].filter(Boolean).join(' ');
    const pins = t.pins.length ? `<div class="pins">${t.pins.slice(0, 4).map((id) => logoSvg(logos[id]).replace('"logo"', wasPins[id] === i ? '"logo"' : '"logo new"')).join('')}</div>` : '';
    const mark = t.mark && !t.up && !over ? `<div class="fl c${t.mark.crew}">${t.mark.ok ? 'YES' : 'NOT'} ${S.crewNames[t.mark.crew]}</div>` : '';
    return `<button type="button" class="${cls}" data-i="${i}" ${guessing && !t.up ? '' : 'disabled'}><span>${esc(t.w)}</span>${t.k !== null ? kindMark(t.k) : ''}${pins}${mark}</button>`;
  }).join('');

  wasUp = upNow;
  wasPins = {};
  S.tiles.forEach((t, i) => t.pins.forEach((id) => { wasPins[id] = i; }));

  $('actions').hidden = !guessing;
  $('pass').className = S.passPins.includes(you.id) ? 'on' : '';
  const passWord = S.signal && S.signal.catchup ? 'Skip catch-up' : 'End turn';
  $('pass').textContent = S.passPins.length ? `${passWord} (${S.passPins.length} of ${S.voters})` : passWord;
  $('flare').hidden = !S.settings.flare;
  $('flare').disabled = !S.crews[you.crew].flare;
  $('flare').className = S.flareArmed ? 'on' : '';
  $('flare').textContent = !S.crews[you.crew].flare ? 'Flare used' : S.flareArmed ? 'Put flare away' : 'Use flare';
  const keeper = S.players.find((p) => p.crew === you.crew && p.keeper);
  $('take').hidden = over || you.keeper || S.crews[you.crew].sunk || !!(keeper && keeper.on);
}
$('board').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) act('vote', { target: Number(b.dataset.i) }); };
$('pass').onclick = () => act('vote', { target: 'pass' });
$('flare').onclick = () => act('flare');
$('take').onclick = () => act('takeKeeper');
function setNum(n) { num = Math.max(0, Math.min(9, n)); $('num').textContent = num; }
$('less').onclick = () => setNum(num - 1);
$('more').onclick = () => setNum(num + 1);
$('signal').onsubmit = (e) => { e.preventDefault(); act('signal', { word: $('word').value, n: num }).then((ok) => { if (ok) $('word').blur(); }); };

// ---------- host ----------
function seg(id, key, options) {
  $(id).innerHTML = options.map(([v, label]) => `<button type="button" data-v="${v}" class="${String(S.settings[key]) === String(v) ? 'on' : ''}">${label}</button>`).join('');
  $(id).onclick = (e) => {
    const b = e.target.closest('button');
    if (b) act('set', { [key]: Number(b.dataset.v) });
  };
}
function renderHost(you, playing) {
  $('host').hidden = !you.host;
  $('start').hidden = !you.host || playing;
  $('tolobby').hidden = !you.host || S.phase !== 'over';
  $('m-lobby').hidden = S.phase === 'lobby';
  $('m-lobby').disabled = !you.host;
  if (!armed) $('m-lobby').textContent = you.host ? 'Back to lobby' : `Back to lobby (ask ${(S.players.find((p) => p.host) || {}).name || 'the host'})`;
  if (!you.host) return;
  $('start').textContent = S.phase === 'over' ? 'Play again with new keepers' : 'Start game';
  $('hostlobby').hidden = playing;
  $('h-shuffle').hidden = playing;
  $('h-skip').hidden = !playing;
  seg('s-crews', 'crews', [2, 3, 4, 5, 6].map((n) => [n, n]));
  seg('s-timer', 'timer', [[0, 'Off'], [60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00']]);
  renderSetup();
  $('s-typed').checked = S.settings.typed;
  $('customcount').textContent = `${S.settings.customCount} saved. General words fill any gaps.`;
  $('s-flare').checked = S.settings.flare;
  $('s-catchup').checked = S.settings.catchup;
  $('s-music').checked = S.settings.music;
  $('s-voice').checked = S.settings.voice;
  $('kicks').innerHTML = S.players.filter((p) => p.id !== you.id).map((p) => `<div class="kick"><span>${esc(p.name)}${p.on ? '' : ' (away)'}</span><button type="button" data-id="${p.id}">Remove</button></div>`).join('');
}
$('s-flare').onchange = (e) => act('set', { flare: e.target.checked });
$('s-catchup').onchange = (e) => act('set', { catchup: e.target.checked });
$('s-music').onchange = (e) => act('set', { music: e.target.checked });
$('s-typed').onchange = (e) => act('set', { typed: e.target.checked });
$('s-voice').onchange = (e) => act('set', { voice: e.target.checked });
$('savecustom').onclick = () => act('set', { custom: $('custom').value }).then((ok) => ok && toast('Words saved'));
const SIZES = [[4, 4], [5, 5], [6, 5], [6, 6], [8, 5], [7, 7], [10, 5], [10, 6], [10, 8]];
function renderSetup() {
  const on = S.settings.packs, [c, r] = S.settings.board;
  $('themes').innerHTML = [['random', 'Surprise me']].concat(S.packs.map((p) => [p.id, p.label]), [['custom', 'Your own words']])
    .map(([id, label]) => `<button type="button" data-id="${id}" aria-pressed="${on.includes(id)}" class="${on.includes(id) ? 'on' : ''}">${esc(label)}</button>`).join('');
  $('sizes').innerHTML = SIZES.map(([x, y]) => `<button type="button" data-c="${x}" data-r="${y}" class="${x === c && y === r ? 'on' : ''}" ${x * y < S.settings.minBoard ? 'disabled' : ''}>${x} × ${y}</button>`).join('');
  $('bc').textContent = c;
  $('br').textContent = r;
  $('sizenote').textContent = `${S.players.length} players need at least ${S.settings.minBoard} words. This board has ${c * r}${c * r >= 42 ? ', two maelstroms' : ''}${c * r >= 48 ? '. A long game!' : ''}`;
  $('customrow').hidden = !on.includes('custom');
}
$('themes').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.dataset.id, now = S.settings.packs.filter((x) => x !== 'random');
  if (id === 'random') act('set', { packs: ['random'] });
  else if (!now.includes(id)) act('set', { packs: now.length === 1 && now[0] === 'everyday' ? [id] : now.concat(id) }); // leaving General is one tap
  else if (now.length > 1) act('set', { packs: now.filter((x) => x !== id) });
  else act('set', { packs: ['everyday'] });
};
$('sizes').onclick = (e) => { const b = e.target.closest('button'); if (b) act('set', { board: [Number(b.dataset.c), Number(b.dataset.r)] }); };
document.querySelector('.steps').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const [c, r] = S.settings.board, d = b.dataset.d[1] === '+' ? 1 : -1;
  act('set', { board: b.dataset.d[0] === 'c' ? [c + d, r] : [c, r + d] });
};
const openSetup = () => { renderSetup(); $('setup').showModal(); };
$('opensetup').onclick = openSetup;
$('start').onclick = openSetup;
$('go').onclick = () => act('start').then((ok) => { if (ok) $('setup').close(); });
$('h-rules').onclick = () => act('rules');
$('h-shuffle').onclick = () => act('shuffle');
$('h-skip').onclick = () => act('skip');
$('tolobby').onclick = () => act('lobby');
$('kicks').onclick = (e) => { const b = e.target.closest('button'); if (b) act('kick', { id: b.dataset.id }); };

// ---------- menu ----------
function closeDialogs() { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); }
document.querySelectorAll('dialog').forEach((d) => { d.onclick = (e) => { if (e.target === d || e.target.classList.contains('close')) d.close(); }; });
document.querySelectorAll('.b-how').forEach((b) => { b.onclick = () => $('how').showModal(); });
$('menubtn').onclick = () => {
  $('menucode').textContent = room;
  $('newname').value = S.players.find((p) => p.id === S.you.id).name;
  $('menu').showModal();
};
// Buttons that end something ask for a second tap.
let armed = null;
function confirmTap(btn, ask, go) {
  if (armed === btn) { armed = null; btn.textContent = btn.dataset.label; go(); return; }
  btn.dataset.label = btn.textContent;
  btn.textContent = ask;
  armed = btn;
  setTimeout(() => { if (armed === btn) { armed = null; btn.textContent = btn.dataset.label; } }, 4000);
}
const toLobby = () => act('lobby').then((ok) => { if (ok) closeDialogs(); });
$('m-lobby').onclick = (e) => { if (S.phase === 'over') toLobby(); else confirmTap(e.target, 'End this game for everyone? Tap again', toLobby); };
$('m-leave').onclick = (e) => confirmTap(e.target, 'Leave the room? Tap again', async () => {
  const leaving = { room, token, type: 'leave' };
  store('foghorn_' + room, '');
  showHome('You left the room.');
  try { await post('/api/act', leaving); } catch (err) { /* the seat frees itself once we are gone */ }
});
$('nameform').onsubmit = (e) => {
  e.preventDefault();
  const name = $('newname').value.trim();
  act('name', { name }).then((ok) => { if (ok) { store('foghorn_name', name); toast('Name changed'); } });
};

// ---------- installing ----------
let installPrompt = null;
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const setInstall = (hidden) => document.querySelectorAll('.b-install').forEach((b) => { b.hidden = hidden; });
setInstall(installed);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { setInstall(true); closeDialogs(); });
document.querySelectorAll('.b-install').forEach((b) => {
  b.onclick = () => {
    if (installPrompt) { installPrompt.prompt(); installPrompt = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('installsteps').innerHTML = ios
      ? '<p>In your browser, tap the <b>Share</b> button, then <b>Add to Home Screen</b>, then <b>Add</b>.</p><p>Foghorn opens full screen from its own icon.</p>'
      : '<p>Open your browser\'s menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>' +
        (isSecureContext ? '' : '<p>This is a home Wi-Fi address, so Android adds a shortcut that opens in the browser. Put the game online (steps are in the README) and it installs as a full app.</p>');
    $('install').showModal();
  };
});
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});

// Keep the screen on during a game, where the browser allows it.
let wake = null;
async function keepAwake() {
  if (!('wakeLock' in navigator) || (wake && !wake.released)) return;
  try { wake = await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed right now */ }
}

// Boats drift across the home screen.
let fleetAt = 0;
setInterval(() => {
  if ($('home').hidden || document.hidden) return;
  const c = $('fleet').getContext('2d'), t = performance.now() / 1000;
  fleetAt = t * 1.1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 720, 260);
  const gap = 9, first = Math.floor(fleetAt / gap);
  for (let i = -1; i < 4; i++) {
    const n = first + i, b = Boats.list[(((n * 7) % 24) + 24) % 24], x = 24 - (n * gap - fleetAt + 6) ;
    c.setTransform(36, 0, 0, 36, (x - 4) * 36, 205 + Math.sin(t * 2 + n) * 5);
    c.rotate(Math.sin(t * 1.3 + n) * 0.06);
    const col = Looks.colors[((n % 10) + 10) % 10][1];
    Boats.pennant(c, col, t);
    Boats.draw(c, b.id, col, t + n);
  }
}, 40);

// ---------- go ----------
const m = /^\/j\/([a-z]{4})$/i.exec(location.pathname);
if (m) { room = m[1].toUpperCase(); token = store('foghorn_' + room) || ''; }
if (token) resume(); else showJoin();
