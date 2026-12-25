// Used by both the TV and the phones. Kept to older JavaScript so smart-TV browsers can run it.
var FLAG_COLORS = ['#F7D23E', '#2B6CD4', '#E5463A', '#F7F7F2', '#1B2328', '#2FA66A'];

function flagSvg(code) {
  var pattern = Number(code.charAt(0));
  var a = Number(code.charAt(1));
  var b = Number(code.charAt(2));
  if (a === b) b = (b + 1) % 6;
  a = FLAG_COLORS[a];
  b = FLAG_COLORS[b];
  var shapes = [
    '<path d="M15 0h15v22H15z"/>',
    '<path d="M0 7.3h30v7.4H0z"/>',
    '<path d="M0 0h15v11H0zM15 11h15v11H15z"/>',
    '<circle cx="15" cy="11" r="6.5"/>',
    '<path d="M0 0L30 22V0z"/>',
    '<path d="M12 0h6v8h12v6H18v8h-6v-8H0V8h12z"/>',
    '<path d="M8 6h14v10H8z"/>',
    '<path d="M0 0L16 11 0 22z"/>'
  ];
  return '<svg class="flag" viewBox="0 0 30 22" aria-hidden="true"><path fill="' + a + '" d="M0 0h30v22H0z"/><g fill="' + b + '">' + shapes[pattern] + '</g></svg>';
}

// Each crew has a shape as well as a colour, so the board reads for colour-blind players too.
var CREW_MARKS = [
  '<path d="M2 14c4-8 9-8 10-1 1-7 6-7 10 1-4-4-8-3-10 3-2-6-6-7-10-3z"/>',
  '<path d="M3 5c5 0 8 2 9 6 1-4 4-6 9-6-1 6-4 8-7 8v7h-4v-7C7 13 4 11 3 5z"/>',
  '<path d="M4 3l4 2-2 3 3 3h6l3-3-2-3 4-2 1 6-3 4 3 5-3 1-2-4H8l-2 4-3-1 3-5-3-4z"/>',
  '<path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M4 7c4-5 8-3 8 5s4 10 8 5"/>'
];
function crewMark(c) { return '<svg class="mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + CREW_MARKS[c] + '</svg>'; }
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
