// Used by both the TV and the phones. Kept to older JavaScript so smart-TV browsers can run it.
function iconSvg(id, cls) { return '<svg class="' + cls + '" viewBox="0 0 512 512" aria-hidden="true">' + Looks.icons[id] + '</svg>'; }

// A player's logo is an icon and a background colour, written like "cat.3".
function logoSvg(code) {
  var parts = String(code || 'crown.0').split('.'), icon = Looks.icons[parts[0]] || Looks.icons.crown, bg = (Looks.colors[parts[1]] || Looks.colors[0])[1];
  return '<svg class="logo" viewBox="0 0 512 512" style="color:#10252C" aria-hidden="true"><rect width="512" height="512" rx="96" fill="' + bg + '"/><g transform="translate(46 46) scale(.82)">' + icon + '</g></svg>';
}

// Crews pick their own name and colour. The page's --c0, --c1 ... colours follow whatever they chose.
var crewLooks = [];
function setLooks(looks) {
  crewLooks = looks;
  looks.forEach(function (l, c) { document.documentElement.style.setProperty('--c' + c, Looks.colors[l.color][1]); });
}
function crewColor(c) { return Looks.colors[crewLooks[c] ? crewLooks[c].color : c % Looks.colors.length][1]; }
function crewMark(c) { return iconSvg(Looks.teams[crewLooks[c].name][1], 'mark'); }
var STORM_MARK = '<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 12c1-2 4-1 4 2s-4 5-7 3-4-7-1-10 9-3 12 1 2 9 0 12"/></svg>';

// "FROST 3, LAMP 2": the earlier signals a crew did not finish.
function missedList(crew) { return crew.missed.slice(-3).map(function (m) { return esc(m.word) + ' ' + m.n; }).join(', '); }

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
}
function kindClass(k) { return k === 'fog' ? 'k-fog' : k === 'storm' ? 'k-storm' : 'k-crew c' + k; }
function kindMark(k) { return k === 'fog' ? '' : k === 'storm' ? STORM_MARK : crewMark(k); }

function post(path, body) {
  return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json().then(function (j) { j.status = r.status; return j; }); });
}
function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch (e) { /* private browsing: carry on without saving */ }
  return null;
}
