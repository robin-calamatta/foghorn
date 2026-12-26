// Every boat in the game, drawn in code. Used by the TV scene, the phone picker, and the server (for the list of ids).
// Space: x runs about -2.8 to 2.8, the waterline is y = 0.4, and up is negative (tallest about -4.6).
// Each draw function gets (crew colour, time in seconds). To add a boat, add an entry and give it a group.
var Boats = (function () {
  var g, paths = {};
  var INK = '#10252C', BONE = '#F1F5F2';
  function P(d) { return paths[d] || (paths[d] = new Path2D(d)); }
  function f(col, d) { g.fillStyle = col; g.fill(P(d)); }
  function s(col, w, d) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d)); }
  function o(col, x, y, rx, ry) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry || rx, 0, 0, 7); g.fill(); }
  function at(x, y, rot, fn) { g.save(); g.translate(x, y); g.rotate(rot); fn(); g.restore(); }
  function eye(x, y, r, t) { o('#fff', x, y, r); o(INK, x + Math.sin(t * 1.4) * r * 0.35, y + r * 0.1, r * 0.5); }
  function flies(t, n, x, y) { for (var i = 0; i < n; i++) { var a = t * (3 + i * 0.7) + i * 2; var fx = x + Math.cos(a) * (1 + i * 0.25), fy = y + Math.sin(a * 1.6) * 0.6; o('rgba(255,255,255,.75)', fx, fy - 0.13, 0.16, 0.08); o('#11181B', fx, fy, 0.11); } }
  function steam(t, col, x, y, n) { for (var i = 0; i < n; i++) { var k = (t * 0.45 + i / n) % 1; var a = g.globalAlpha; g.globalAlpha = a * (1 - k) * 0.75; o(col, x + Math.sin(k * 6 + i) * 0.3, y - k * 1.7, 0.18 + k * 0.35); g.globalAlpha = a; } }
  function hull(col) { f(col, 'M-2.7-.55H2.9Q2.5.75 1.6.85H-1.7Q-2.5.6-2.7-.55Z'); }

  var list = [
    // ---------- cool ----------
    { id: 'classic', name: 'Old Faithful', group: 'cool', draw: function (c, t) {
      var p = Math.sin(t * 2) * 0.18;
      s('#DCE5E3', 0.13, 'M0-.4V-4.6');
      g.fillStyle = BONE; g.beginPath(); g.moveTo(-0.15, -4.4); g.quadraticCurveTo(-2 - p, -2.4, -2.1, -0.9); g.lineTo(-0.15, -0.9); g.fill();
      g.fillStyle = c; g.beginPath(); g.moveTo(0.15, -4.2); g.quadraticCurveTo(2.5 + p, -2.4, 2.4, -0.9); g.lineTo(0.15, -0.9); g.fill();
      hull(c); f('rgba(16,37,44,.35)', 'M-2.55-.1H2.6V.12H-2.5Z');
    } },
    { id: 'longship', name: 'Longship', group: 'cool', draw: function (c, t) {
      var i;
      s('#6B4226', 0.16, 'M-.1-.5V-4.4');
      f(BONE, 'M-1.9-4H1.7Q2.2-2.6 1.6-1.3H-1.8Q-1.4-2.6-1.9-4Z');
      f(c, 'M-1.9-4h.75Q-.7-2.6-1.05-1.3h-.75Q-1.4-2.6-1.9-4ZM-.45-4h.75Q.75-2.6.35-1.3h-.75Q.05-2.6-.45-4ZM1-4h.7Q2.2-2.6 1.6-1.3H1Q1.4-2.6 1-4Z');
      for (i = 0; i < 4; i++) at(-1.5 + i, 0, Math.sin(t * 2.5) * 0.35, function () { s('#C89B62', 0.11, 'M0 0L-.5 1.1'); });
      f('#8A5530', 'M-3-2.2Q-3.1-.6-2-.45H1.8Q2.6-.7 2.5-2.3L2.3-2.9 3.3-2.7 3-2.3Q3.3-.2 1.7.8H-1.8Q-3.1.3-3-2.2Z');
      f('#F4E3B2', 'M2.35-2.85L2.55-3.35 2.75-2.8Z'); o(INK, 2.65, -2.58, 0.08);
      for (i = 0; i < 5; i++) { o(i % 2 ? BONE : c, -1.7 + i * 0.85, -0.2, 0.36); o(INK, -1.7 + i * 0.85, -0.2, 0.1); }
    } },
    { id: 'sub', name: 'Deep Diver', group: 'cool', draw: function (c, t) {
      s('#9FB3B8', 0.18, 'M.1-2.3V-3.9H.7'); o('#BFE9FF', 0.78, -3.9, 0.16);
      f(c, 'M-.9-1.3L-.6-2.5H.8L1.1-1.3Z');
      f(c, 'M-2.4-.5Q-2.2-1.6-.6-1.6H1Q2.9-1.5 3-.4 2.9.8 1 .9H-.8Q-2.3.8-2.4-.5Z');
      f('rgba(16,37,44,.3)', 'M-2.4-.2Q0 .4 3-.2 2.8.8 1 .9H-.8Q-2.2.8-2.4-.2Z');
      at(-2.6, -0.3, 0, function () { g.scale(1, Math.cos(t * 14)); f('#E8D27A', 'M-.15 0Q-.4-1 .05-1 .25-.6 .1 0 .25.6 .05 1-.4 1-.15 0Z'); });
      [-0.8, 0.4, 1.6].forEach(function (x) { o('#E8EEF0', x, -0.6, 0.4); o('#123B4A', x, -0.6, 0.28); o('#FFF2B8', x + Math.sin(t) * 0.08, -0.62, 0.12); });
      steam(t, '#BFE9FF', -2.8, 0, 3);
    } },
    { id: 'ghost', name: 'Ghost Ship', group: 'cool', draw: function (c, t) {
      var a = g.globalAlpha; g.globalAlpha = a * (0.72 + Math.sin(t * 2.2) * 0.2);
      s('#7FB9A8', 0.13, 'M-1-.6V-4.3M1.1-.6V-3.7M-2-3.6H0M.2-3.1H2');
      f('#C9F2E2', 'M-1.9-3.5H-.1L-.2-2.2-.5-2.5-.7-1.6-1-2.1-1.3-1.3-1.5-1.9-1.9-1.5ZM.3-3H1.9L1.8-1.7 1.5-2.1 1.2-1.2.9-1.7.6-1.1Z');
      f('#2F6E64', 'M-2.9-1.5L-2.2-.9H2L3.2-1.6Q2.8.6 1.6.85H-1.6Q-2.8.4-2.9-1.5Z');
      f(c, 'M-2.75-.7L-2.2-.6H2L2.95-.8 2.85-.4H-2.7Z');
      o('#C9F2E2', 0, 0.12, 0.42, 0.36); f('#C9F2E2', 'M-.22.3H.22V.62H-.22Z'); o(INK, -0.15, 0.1, 0.11); o(INK, 0.15, 0.1, 0.11);
      g.globalAlpha = a; steam(t, '#9FF0D0', -2, -0.6, 3); steam(t + 1, '#9FF0D0', 2.2, -0.6, 3);
    }, wake: '#9FF0D0' },
    { id: 'serpent', name: 'Sea Serpent', group: 'cool', draw: function (c, t) {
      var b = Math.sin(t * 2) * 0.15;
      s(c, 0.75, 'M-3 .8Q-2.9-.9-2.2-.9T-1.4 .8'); f(c, 'M-3.3-.1L-3.9-1.1-2.7-.8Z');
      at(0, b, 0, function () {
        s(c, 1, 'M-1.1 .9Q-1-1-.1-1T.9 .9'); f('#F6E7A8', 'M-.7-1.35L-.45-1.95-.2-1.4 .05-2 .3-1.4 .5-1.75 .6-1.2Z');
        o('#7A4A2B', -0.1, -1.45, 0.75, 0.22);
      });
      at(1.7, -b, 0, function () {
        s(c, 0.85, 'M0 .9Q.1-1-.1-2.4'); f(c, 'M-.6-3.6Q-.2-4.1.5-3.8L1.5-3Q1.7-2.4 1-2.3H-.1Q-.8-2.6-.6-3.6Z');
        f('#F6E7A8', 'M-.5-3.6L-.9-4.4-.1-3.9ZM-.55-2.4L-1-2.1-.5-1.8-.95-1.4-.4-1.1Z'); eye(0.3, -3.3, 0.28, t);
        f('#fff', 'M.7-2.55L.82-2.2 .95-2.5ZM1.1-2.6L1.2-2.25 1.33-2.6Z'); o(INK, 1.3, -2.95, 0.07);
        if (t % 4 < 1.2) f('#FF9A3C', 'M1.6-2.7L2.7-3.1 2.3-2.65 2.9-2.4 2.2-2.4 1.6-2.4Z');
      });
    } },
    { id: 'foil', name: 'Hydrofoil', group: 'cool', draw: function (c, t) {
      var l = Math.sin(t * 5) * 0.06;
      at(0, -0.6 + l, -0.06, function () {
        s('#9FB3B8', 0.16, 'M-1.5 0L-1.8 1.3M1.3 0L1.3 1.3M-2.5 1.35H-1.1M.6 1.35H2');
        f('#17262D', 'M-1.4-.8L-.3-1.9H.9L1.7-.8Z'); f('#8FDCFF', 'M-.1-1.7H.8L1.4-.95H-.8Z');
        f(c, 'M-2.8-.9H1.6L3.4-.55Q2.2.35 1.2.4H-2.3Z'); f(BONE, 'M-2.6-.45H2.9L2.4-.15H-2.5Z');
        f(c, 'M-2.9-1.9H-1.9L-1.7-.8H-2.6Z');
        f('#FFB347', 'M-2.6-.6L' + (-3.8 + Math.round(Math.sin(t * 30)) * 0.3) + '-.35-2.55-.05Z');
      });
    }, wake: '#8FDCFF' },

    // ---------- weird ----------
    { id: 'bath', name: 'Bathtub', group: 'weird', draw: function (c, t) {
      s('#C9D3D6', 0.18, 'M-2-1.2V-3.4Q-2-3.9-1.4-3.9H-.9'); f('#C9D3D6', 'M-1.2-3.9H-.3L-.1-3.5H-1.4Z');
      for (var i = 0; i < 4; i++) { var k = (t * 1.2 + i / 4) % 1; o('#8FDCFF', -1.1 + i * 0.25, -3.4 + k * 1.9, 0.06, 0.14); }
      at(0.9, -1.75 + Math.sin(t * 3) * 0.1, Math.sin(t * 2) * 0.12, function () { f('#FFD23C', 'M-.9-.2Q-.2-.1-.1-.6-.5-1.4.2-1.6 1-1.5.8-.8 1.1.6 0 .6-.9.6-.9-.2Z'); f('#FF8A2A', 'M.75-1.2L1.3-1 .75-.85Z'); o(INK, 0.45, -1.2, 0.1); });
      [[-1.7, .4], [-1.1, .5], [-.5, .42], [.1, .5], [.8, .45], [1.5, .5], [2, .35]].forEach(function (b, i) { o('#fff', b[0], -1.1 + Math.sin(t * 2 + i) * 0.06, b[1]); });
      f(BONE, 'M-2.7-1.1Q0-.85 2.7-1.1L2.2.4Q1.9.9 1.2.9H-1.2Q-2 .9-2.2.4Z'); f(c, 'M-2.95-1.25H2.95V-.85H-2.95Z');
      steam(t, '#fff', 1.9, -1.6, 2);
    }, wake: '#FFFFFF' },
    { id: 'banana', name: 'Banana Split', group: 'weird', draw: function (c, t) {
      f('#FFE04A', 'M-3.1-2.4Q-1.8.1.4-.1 2.2-.2 2.9-1.9L3.3-1.8Q3.1.9.4 1-2.7 1-3.4-2.2Z'); f('#6B4A1E', 'M-3.45-2.2L-3.3-2.8-2.95-2.7-3.05-2.35ZM2.85-1.85L2.95-2.2 3.35-2.05 3.3-1.75Z');
      s('#E3B92B', 0.12, 'M-2.7-1.2Q-1.5.5.5.4 2.1.3 2.7-.7');
      [['#F7B9CE', -0.95], ['#FFF6DC', 0.1], ['#8A5A3C', 1.1]].forEach(function (b, i) { o(b[0], b[1], -0.75 + Math.sin(t * 3 + i) * 0.05, 0.68); });
      f('#5A331E', 'M-1.5-1Q-1.1-1.7-.9-1.4-.4-1.6 0-1.45.6-1.7 1-1.4 1.6-1.3 1.7-.9 1.5-.6 1.3-1 1-.5.7-1 .3-.6 0-1-.5-.5-.7-1-1.2-.6-1.5-1Z');
      s('#C33', 0.05, 'M.1-1.8Q.2-2.4.6-2.6'); o('#E5283C', 0.1, -1.75, 0.28);
      at(1.3, -1.4, 0.2, function () { s('#fff', 0.08, 'M0 0V-2.2'); f(c, 'M-1.2-1.9Q0-3.3 1.2-1.9Z'); f(BONE, 'M-.4-1.9Q0-3.1.4-1.9Z'); });
    } },
    { id: 'boot', name: 'Old Boot', group: 'weird', draw: function (c, t) {
      at(-1.4, -3.3 + Math.sin(t * 2) * 0.15, 0, function () { f('#FF9E80', 'M-.4.8V-.1Q-.4-.6 0-.6T.4-.1V.8Z'); eye(-0.16, -0.15, 0.15, t); eye(0.18, -0.15, 0.15, t); });
      f('#7A4B2A', 'M-2.5-3Q-1.3-2.7-.2-3L0-1.6Q1-1.2 2.1-1 3.1-.7 2.9.4H-2.5Q-2.1-1.4-2.5-3Z');
      f('#94602F', 'M-2.7-3.2Q-1.3-2.8 0-3.2L.05-2.7Q-1.3-2.3-2.65-2.7Z'); f('#2B1B12', 'M-2.6.3H3Q3 .9 2.6.9H-.6L-.8.6-1.2.9H-2.5Z');
      s(c, 0.16, 'M-.9-2.2L.1-2M-.85-1.7L.4-1.5M-.6-1.2L.9-1.1M.1-2L-.85-1.7M.4-1.5L-.6-1.2');
      f('#D9C08A', 'M1.4-.8h.8v.6h-.8Z'); s(INK, 0.05, 'M1.3-.6h.2M2.1-.6h.2M1.3-.35h.2M2.1-.35h.2');
      f(c, 'M-2.2-1.2h.8v.7h-.8Z');
    } },
    { id: 'teapot', name: 'Tea Clipper', group: 'weird', draw: function (c, t) {
      s(BONE, 0.42, 'M-1.7-2Q-3.3-2.2-3-1T-1.6-.2'); f(BONE, 'M1.3-1.3Q2.3-1.3 2.6-2.5L3.4-2.8Q3.4-.3 1.5.4Z');
      f(c, 'M-2-1.3Q-1.9-2.7 0-2.8 1.9-2.7 2-1.3 1.9.8 0 .9-1.9.8-2-1.3Z'); f(BONE, 'M-1.15-2.6Q0-3.5 1.15-2.6Q0-2.35-1.15-2.6Z'); o(c, 0, -3.25, 0.26);
      [-1.1, 0, 1.1].forEach(function (x) { for (var i = 0; i < 5; i++) o(BONE, x + Math.cos(i * 1.257) * 0.24, -1.1 + Math.sin(i * 1.257) * 0.24, 0.17); o('#E8B93A', x, -1.1, 0.14); });
      steam(t, '#fff', 3.1, -2.7, 4);
    }, wake: '#C98F4E' },
    { id: 'toaster', name: 'Toaster', group: 'weird', draw: function (c, t) {
      var j = Math.max(0, Math.sin(t * 2.2)) * 1.1;
      [[-0.75, 0], [0.75, 0.25]].forEach(function (b) { at(b[0], -2 - Math.max(0, j - b[1]), Math.sin(t * 4 + b[0]) * 0.06, function () { f('#A8662F', 'M-.65.8V-.5Q-1-1.1-.4-1.2H.4Q1-1.1.65-.5V.8Z'); f('#EFC98A', 'M-.5.8V-.45Q-.75-.95-.35-1.02H.35Q.75-.95.5-.45V.8Z'); eye(-0.2, -0.45, 0.14, t); eye(0.2, -0.45, 0.14, t); s(INK, 0.06, 'M-.15-.1Q0 .05.15-.1'); }); });
      f('#C3CFD3', 'M-2.3.8V-1.2Q-2.2-2-1.4-2H1.4Q2.2-2 2.3-1.2V.8Z'); f('#EAF1F3', 'M-1.9-1.2Q-1.8-1.7-1.3-1.7H-1V.3H-1.9Z'); f(c, 'M-2.5.2H2.5V.9H-2.5Z');
      at(0, j * 0.3, 0, function () { f(INK, 'M2.3-1.5h.55v.3h-.55Z'); }); o('#FF7A3C', 1.5, -0.4, 0.28); s('#fff', 0.07, 'M1.5-.4V-.62');
      steam(t, '#666F73', 0, -2.6, 2);
    }, wake: '#D9A05B' },
    { id: 'catbox', name: 'Captain Cat', group: 'weird', draw: function (c, t) {
      at(-1.4, -1.2, Math.sin(t * 3) * 0.3, function () { s('#E9964A', 0.34, 'M0 0Q-1-.8-.6-2'); });
      at(0.3, -2.1 + Math.sin(t * 2) * 0.05, Math.sin(t * 1.1) * 0.06, function () {
        f('#E9964A', 'M-1.1 1.2Q-1.4-.3-1-1L-.95-1.9-.3-1.25H.4L1-1.9 1.1-.9Q1.4-.2 1.1 1.2Z'); f('#C9702B', 'M-.15-1.2H.15L0-.7ZM-1.2-.1L-.8 0-1.2.1ZM1.25-.1L.8 0 1.25.1Z');
        if (t % 3.5 < 0.18) s(INK, 0.09, 'M-.65-.3H-.25M.25-.3H.65'); else { o('#CDEB6A', -0.45, -0.3, 0.26); o('#CDEB6A', 0.45, -0.3, 0.26); o(INK, -0.45, -0.3, 0.08, 0.22); o(INK, 0.45, -0.3, 0.08, 0.22); }
        f('#F48BA0', 'M-.12 0H.12L0 .14Z'); s(INK, 0.05, 'M0 .14Q-.2.35-.35.2M0 .14Q.2.35.35.2M-.6.1L-1.4 0M-.6.2L-1.4.3M.6.1L1.4 0M.6.2L1.4.3');
        f(BONE, 'M-.75-1.15Q0-2.1.75-1.15Z'); f(INK, 'M-.8-1.2H.8V-.98H-.8Z'); o('#E8C14A', 0, -1.35, 0.13);
      });
      f('#C99A5E', 'M-2.4-1.2H2.4L2.1.9H-2.1Z'); f('#DDB47A', 'M-2.4-1.2L-3.2-.6-2.9-.35-2.3-.8ZM2.4-1.2L3.2-.6 2.9-.35 2.3-.8Z'); f(c, 'M-.35-1.2H.35V.9H-.35Z');
      s('#7A5528', 0.09, 'M1-.5V-.05M.85-.35L1-.5 1.15-.35M1.6-.5V-.05M1.45-.35L1.6-.5 1.75-.35');
    } },

    // ---------- festive ----------
    { id: 'gift', name: 'Special Delivery', group: 'festive', draw: function (c, t) {
      f(BONE, 'M-2.3-2.4H2.3V.9H-2.3Z'); f(c, 'M-2.3-2.4H-1.5V.9H-2.3ZM-.4-2.4H.4V.9H-.4ZM1.5-2.4H2.3V.9H1.5Z');
      at(0, -2.4 - Math.max(0, Math.sin(t * 3)) * 0.35, Math.sin(t * 3) * 0.05, function () { f('#D9303E', 'M-2.6-.6H2.6V.2H-2.6Z'); f('#F6D04D', 'M0-.6Q-2-.4-1.8-1.5T0-.6Q.2-2.6 1.6-1.7T0-.6Z'); s('#D2A91F', 0.1, 'M0-.6Q-1.2-.9-1.3-1.2M0-.6Q.8-1.4 1.2-1.4'); o('#F6D04D', 0, -0.65, 0.3); });
      f('#F6D04D', 'M1-1.2h1v.7h-1l-.3-.35Z');
    }, wake: '#F6D04D' },
    { id: 'ginger', name: 'Gingerbread Galleon', group: 'festive', draw: function (c, t) {
      s('#fff', 0.26, 'M0-.6V-4.3'); g.setLineDash([0.28, 0.28]); s('#D9303E', 0.26, 'M0-.6V-4.3'); g.setLineDash([]);
      f('#C77A3A', 'M.3-3.9H2.3V-1.6H.3ZM-2.2-3.4H-.3V-1.6H-2.2Z'); s('#fff', 0.1, 'M.45-3.75H2.15V-1.75H.45ZM-2.05-3.25H-.45V-1.75H-2.05Z'); o(c, 1.3, -2.75, 0.4); o(c, -1.25, -2.5, 0.35);
      f('#A85C28', 'M-2.9-1.2H-1.6V-.7H2L3-1.3Q2.7.7 1.6.9H-1.7Q-2.8.6-2.9-1.2Z'); s('#fff', 0.14, 'M-2.75-.95L-2.4-.75-2-.95-1.7-.55-1.2-.35-.7-.55-.2-.35.3-.55.8-.35 1.3-.55 1.8-.35 2.3-.65 2.7-.75');
      ['#D9303E', c, '#3FA45B', '#F6D04D', c].forEach(function (k, i) { o(k, -1.8 + i * 0.9, 0.25, 0.22); o('rgba(255,255,255,.6)', -1.87 + i * 0.9, 0.18, 0.07); });
    }, wake: '#E8B27A' },
    { id: 'globe', name: 'Snow Globe', group: 'festive', draw: function (c, t) {
      o('#BFE3EE', 0, -2.1, 2.1); o('#EAF6FA', 0, -2.1, 1.9);
      g.save(); g.beginPath(); g.arc(0, -2.1, 1.9, 0, 7); g.clip();
      f('#8CC5DB', 'M-2-4.1H2V-1H-2Z'); f('#fff', 'M-2-.9Q-.8-1.7.3-1.1T2-1.2V0H-2Z'); f('#2F7D4F', 'M.9-1L1.5-2.8 2-1Z');
      f('#B5503C', 'M-1.2-2.1H.2V-.9H-1.2Z'); f('#fff', 'M-1.45-2L-.5-2.9.45-2Z'); f('#FFE28A', 'M-1-1.8h.4v.4H-1ZM-.4-1.8h.4v.4h-.4Z');
      for (var i = 0; i < 16; i++) o('#fff', Math.sin(i * 7.3 + t * 0.5) * 1.7, -4 + ((t * 0.5 + i * 0.27) % 1) * 3.4, 0.07);
      g.restore(); f('rgba(255,255,255,.6)', 'M-1.5-2.6Q-1.3-3.5-.6-3.7-.9-3.2-1.2-2.5Z');
      f(c, 'M-1.9-.5H1.9L2.6.9H-2.6Z'); f('#F6D04D', 'M-2-.65H2V-.35H-2Z');
    }, wake: '#FFFFFF' },
    { id: 'tree', name: 'Tree Barge', group: 'festive', draw: function (c, t) {
      f('#6B4226', 'M-.25-1.2H.25V-.4H-.25Z'); f('#1F6B40', 'M0-4.1L.9-3H.5L1.4-2H.9L2-.9H-2L-.9-2H-1.4L-.5-3H-.9Z');
      s('#F6D04D', 0.08, 'M-.6-3Q0-2.6.6-3M-1-2Q0-1.4 1-2M-1.5-1.1Q0-.6 1.5-1.1');
      [[0, -3.3], [-0.5, -2.6], [0.55, -2.5], [-1, -1.6], [0, -1.8], [1, -1.5], [-0.5, -1.15], [0.6, -1.1]].forEach(function (b, i) { o(Math.sin(t * 5 + i * 2) > 0 ? ['#FF4D4D', '#5BC8FF', '#FFE14D'][i % 3] : '#fff', b[0], b[1], 0.14); });
      at(0, -4.15, t, function () { f('#FFE14D', 'M0-.5L.13-.15.5-.13.2.1.3.45 0 .24-.3.45-.2.1-.5-.13-.13-.15Z'); });
      hull(c); f('#D9303E', 'M-2.3-1.2h.9v.7h-.9Z'); f('#5BC8FF', 'M1.4-1h.8v.5h-.8Z'); f('#fff', 'M-2.7-.6H2.9L2.8-.2Q2.3.1 2-.2T1-.2 0-.2-1-.2-2-.2L-2.65-.2Z');
    } },
    { id: 'cocoa', name: 'Hot Cocoa', group: 'festive', draw: function (c, t) {
      s(BONE, 0.45, 'M1.7-1.9Q3.2-2 3.1-.9T1.6 0'); f('#5C3420', 'M-1.8-2.6H1.8V-1.8H-1.8Z');
      at(-0.8, -2.75, Math.sin(t * 2) * 0.12, function () { f('#fff', 'M-.5-.5H.5V.4H-.5Z'); o(INK, -0.18, -0.12, 0.07); o(INK, 0.18, -0.12, 0.07); s(INK, 0.05, 'M-.15.1Q0 .22.15.1'); }); at(0.45, -2.7, 0.3 + Math.sin(t * 2.3) * 0.1, function () { f('#FFE9EF', 'M-.45-.45H.45V.35H-.45Z'); });
      s('#fff', 0.24, 'M1.1-2V-3.8Q1.1-4.3 1.6-4.2T2-3.6'); g.setLineDash([0.25, 0.25]); s('#D9303E', 0.24, 'M1.1-2V-3.8Q1.1-4.3 1.6-4.2T2-3.6'); g.setLineDash([]);
      f(c, 'M-2-2.3H2L1.7.5Q1.6.9 1.2.9H-1.2Q-1.6.9-1.7.5Z'); f(BONE, 'M-1.93-1.6H1.93L1.8-.6H-1.8Z'); s('#D9303E', 0.12, 'M-1.8-1.1L-1.3-1.4-.8-.8-.3-1.4.2-.8.7-1.4 1.2-.8 1.7-1.3');
      steam(t, '#fff', -0.9, -3.2, 3);
    }, wake: '#8A5A3C' },
    { id: 'snowman', name: 'Melting Snowman', group: 'festive', draw: function (c, t) {
      at(0, 0, Math.sin(t * 1.5) * 0.05, function () {
        s('#6B4226', 0.12, 'M-1.1-1.6L-2.5-2.6M-2.2-2.4L-2.6-2.1M1.1-1.6L2.4-2.4'); o('#fff', 0, -1.2, 1.4, 1.2); o('#F3F8FA', 0.05, -2.9, 0.95);
        f(c, 'M-1-2.3Q0-1.8 1-2.3V-1.9Q0-1.4-1-1.9ZM.5-1.8L1-1.7 1-.6 .5-.7Z'); eye(-0.3, -3.1, 0.18, t); eye(0.4, -3, 0.14, t); f('#FF8A2A', 'M0-2.9L1.2-2.6 0-2.6Z'); s(INK, 0.08, 'M-.3-2.4Q0-2.6.4-2.35');
        o(INK, 0, -1.3, 0.1); o(INK, 0.05, -0.85, 0.1);
        at(-0.1, -3.7, -0.15, function () { f(INK, 'M-1 0H1V.18H-1ZM-.6 0V-1H.6V0Z'); f(c, 'M-.6-.35H.6V0H-.6Z'); });
        for (var i = 0; i < 3; i++) o('#BFE9FF', -0.8 + i * 0.8, -2.3 + ((t * 0.5 + i * 0.3) % 1) * 2, 0.08, 0.15);
      });
      f('#CFEFFA', 'M-2.9-.3Q-1.5-.8 0-.5T2.9-.3L2.4.9H-2.4Z'); f('rgba(255,255,255,.7)', 'M-2.2-.2L-.8-.3-1.6.1Z');
    }, wake: '#FFFFFF' },

    // ---------- gross ----------
    { id: 'snot', name: 'Snot Yacht', group: 'gross', draw: function (c, t) {
      s('#5E7F1F', 0.18, 'M0-.5V-4.2'); f('#B7E04A', 'M.1-4.1Q2.9-3 2.4-1Q2-.6 1.8-1.2 1.5-.3 1.2-1.1.8-.5.5-1.1L.1-.9Z'); f('rgba(255,255,255,.45)', 'M.6-3.4Q1.7-2.7 1.8-1.9 1.2-2.8.6-3Z');
      f('#A3CF35', 'M-2.9-.9Q-1.5-1.5 0-1T3-1Q2.9.8 1.6.9H-1.7Q-2.8.8-2.9-.9Z');
      for (var i = 0; i < 6; i++) { var d = 0.5 + ((t * 0.35 + i * 0.37) % 1) * 0.9; g.fillStyle = '#8DBB22'; g.beginPath(); g.ellipse(-2.3 + i * 0.9, -0.6 + d / 2, 0.2, d / 2 + 0.15, 0, 0, 7); g.fill(); }
      f(c, 'M-2.4-.95H2.6V-.65H-2.4Z');
      var b = (t * 0.6) % 1; o('rgba(200,240,90,.65)', -1.2, -1.3 - b * 0.4, 0.2 + b * 0.75); o('rgba(255,255,255,.6)', -1.4, -1.6 - b * 0.6, 0.12);
      eye(-2, -1.6, 0.35, t); eye(-0.5 + 0.3, -1.4, 0.24, t + 1);
    }, wake: '#B7E04A' },
    { id: 'foot', name: 'Stinky Foot', group: 'gross', draw: function (c, t) {
      f('#E8AE88', 'M-2.6-3.6H-.8Q-.8-1.9.2-1.6L2.3-1.1Q3.1-.8 3 .1 2.8.9 1.6.9H-1.8Q-2.9.8-2.7-.7Z'); f(c, 'M-2.75-3.9H-.65V-3H-2.75Z'); f(BONE, 'M-2.75-3.6H-.7V-3.35H-2.75Z');
      for (var i = 0; i < 5; i++) { var w = Math.max(0, Math.sin(t * 4 - i * 0.7)) * 0.22, r = 0.5 - i * 0.05; o('#E8AE88', 2.9 - i * 0.62, -0.75 - i * 0.2 - w, r * 0.72, r); o(i % 2 ? '#D8C84A' : '#9BA83A', 3 - i * 0.62, -1 - i * 0.2 - w, r * 0.4, r * 0.38); }
      o('#C4543F', -1.2, -0.6, 0.32); o('#F3E58A', -1.2, -0.62, 0.15); s('#7A4B30', 0.05, 'M-2.1-2.4L-2.3-2.8M-1.7-2.2L-1.8-2.6M-1.3-2.5L-1.3-2.9M-1.9-1.7L-2.1-2'); f('#F2D9B0', 'M-.5-.3L.5-.6.6-.2-.4.1Z'); s('#C99', 0.04, 'M0-.42L.1-.05');
      steam(t, '#A9C24A', 1.4, -1.6, 4); flies(t, 3, 0.6, -2.8);
    }, wake: '#A9C24A' },
    { id: 'toilet', name: 'The Royal Flush', group: 'gross', draw: function (c, t) {
      f(BONE, 'M-2.6-3.6H-.9V-.9H-2.6Z'); f('#CBD6D9', 'M-2.75-3.85H-.75V-3.5H-2.75Z'); s('#B9A14A', 0.15, 'M-1.2-3.1H-.6V-2.8');
      at(-0.8, -1.5, -0.12 + Math.abs(Math.sin(t * 3)) * -0.12, function () { f(c, 'M0 0Q-.4-2.3.3-2.5T.9-.2Z'); });
      f('#8FAF4A', 'M-.7-1.6H2.4V-1.1H-.7Z'); for (var i = 0; i < 3; i++) o('#A9CC55', 0 + i * 0.8, -1.6 - Math.abs(Math.sin(t * 3 + i)) * 0.3, 0.22);
      f(BONE, 'M-1.1-1.3H2.8Q2.7.2 1.4.4L1.6.9H-1.6L-1.4.2Q-1.2-.4-1.1-1.3Z'); f(c, 'M-1.2-1.5H2.95V-1.15H-1.2Z'); f('#C9B44A', 'M1.2-1.15h.3V-.4h-.3ZM-.3-1.15h.2v.5h-.2Z');
      at(2.3, -1.5, 0.35 + Math.sin(t * 2) * 0.1, function () { s('#B07B45', 0.14, 'M0 0V-2'); f('#C8402F', 'M-.55-1.9Q0-3 .55-1.9Z'); }); flies(t, 2, 0.8, -2.4);
    }, wake: '#A9CC55' },
    { id: 'eyeball', name: 'Eyeball', group: 'gross', draw: function (c, t) {
      s('#C9364A', 0.3, 'M-1.6-1.2Q-2.8-1-2.6 .1T-3.4 .6'); s('#E0687A', 0.16, 'M-1.6-1.6Q-3-1.7-3.2-.7');
      o('#F6F1E6', 0, -1.7, 2.1, 2.05); s('#D9485A', 0.07, 'M-2-1.9L-1.3-2-.9-1.7M-1.3-2L-1-2.4M-1.6-.8L-.9-1-.6-.7M.3.1L.4-.5.1-.8M1-3.5L.7-3 .9-2.7M-.8-3.5L-.6-3');
      at(Math.sin(t * 0.9) * 0.45, Math.sin(t * 1.7) * 0.15, 0, function () { o(c, 0.45, -1.8, 1); o(INK, 0.45, -1.8, 0.5 + Math.sin(t * 3) * 0.06); o('#fff', 0.15, -2.15, 0.2); });
      var k = t % 4 < 0.35 ? 1 : 0.28; g.save(); g.beginPath(); g.ellipse(0, -1.7, 2.15, 2.1, 0, 0, 7); g.clip(); g.fillStyle = '#B9705C'; g.fillRect(-2.2, -3.85, 4.4, 4.1 * k); g.restore();
      f('#C98', 'M-2.4-.2Q0 .9 2.4-.2L2 .9H-2Z'); for (var i = 0; i < 3; i++) o('#CFEA8A', -1.4 + i * 1.3, -0.2 + ((t * 0.4 + i * 0.4) % 1) * 0.9, 0.14, 0.24);
    }, wake: '#D9485A' },
    { id: 'fish', name: 'Rotten Fish', group: 'gross', draw: function (c, t) {
      f('#7E9A7A', 'M-2-.8L-3.5-2.1-3.1-.6-3.6.6Z'); f('#8FAE8A', 'M-2.3-.6Q-.8-2.3 1.2-2 2.9-1.7 3.2-.5 2.6.9.6.9-1.3.9-2.3-.6Z'); f('#F1E6D0', 'M-1.6-.7Q-.6-1.6.7-1.4L.8.3Q-.7.5-1.6-.7Z');
      s('#C9B99A', 0.12, 'M-1.5-.6L.8-.6M-.9-1.05L-.9-.2M-.35-1.25L-.35.1M.25-1.3L.25.15'); at(2.1, -1, 0, function () { o('#F3EBD0', 0, 0, 0.42); s('#A33', 0.12, 'M-.2-.2L.2.2M.2-.2L-.2.2'); });
      s(INK, 0.09, 'M3-.15Q2.5-.4 2 0'); s('#6B4226', 0.13, 'M.4-1.8V-4.3'); f(c, 'M.5-4.2L2.5-3.5 .5-2.7Z'); f('#8FAE8A', 'M-.6-2L.1-2.9.2-1.9Z');
      for (var i = 0; i < 3; i++) at(-1 + i * 0.75, -1.1 + i % 2 * 0.7, Math.sin(t * 6 + i) * 0.5, function () { s('#FBF6DC', 0.2, 'M-.22 0Q0-.2.22 0'); }); flies(t, 4, 0, -2.6); steam(t, '#A9C24A', -1.4, -1.6, 3);
    }, wake: '#A9C24A' },
    { id: 'garbage', name: 'Garbage Scow', group: 'gross', draw: function (c, t) {
      f('#2B3438', 'M-2.4-.7Q-2.7-2.4-1.6-2.7L-1.7-3.1H-1.1L-1.2-2.7Q0-2.3-.2-.7Z'); f('#3B474C', 'M-.6-.7Q-.8-2.8.4-3.3L.2-3.8H1L.8-3.3Q2-2.8 1.8-.7Z'); f('rgba(255,255,255,.18)', 'M-2-2Q-1.8-2.4-1.5-2.4-1.8-1.8-1.8-1.3ZM-.1-2.4Q.1-2.8.4-2.8.1-2 .1-1.5Z');
      f('#B8C4C8', 'M1.7-2.2H2.5V-.7H1.7Z'); f('#D9484A', 'M1.7-1.8H2.5V-1.1H1.7Z'); f('#9AA7AB', 'M1.6-2.3L2.4-2.9 2.6-2.7 2.5-2.2Z');
      s('#F1E6D0', 0.12, 'M-2.4-1L-1.2-.9M-2.2-1.2V-.8M-1.9-1.2V-.75M-1.6-1.2V-.7'); f('#F1E6D0', 'M-2.5-1.3L-3-1-2.5-.7Z');
      at(0.7, -1.3, Math.sin(t * 2) * 0.1, function () { f('#FFD84A', 'M-.1-.6Q-.9-.3-.8.3-.5-.1-.1-.2 0 .4.4.6.3 0 .2-.3.8-.2 1 .1.8-.6.1-.6Z'); });
      at(-0.4, -1 - Math.max(0, Math.sin(t * 1.3)) * 0.6, 0, function () { f('#8A7F7A', 'M-.5.6Q-.6-.4 0-.4T.5.6Z'); o('#E8A3A3', -0.4, -0.35, 0.18); o('#E8A3A3', 0.4, -0.35, 0.18); eye(-0.16, -0.02, 0.1, t); eye(0.16, -0.02, 0.1, t); o('#E57', 0, 0.2, 0.08); });
      f('#8C5A3A', 'M-3-.8H3.1L2.6.9H-2.5Z'); f(c, 'M-3.05-.95H3.15V-.55H-3Z'); f('#6E4229', 'M-1.8-.2h1v.6h-1ZM.6 0h1.2v.5H.6Z'); flies(t, 4, 0.4, -3.6); steam(t, '#A9C24A', -1.8, -2.8, 3);
    }, wake: '#7E8F4A' }
  ];
  var byId = {};
  list.forEach(function (b) { byId[b.id] = b; });

  return {
    list: list,
    byId: byId,
    groups: [['cool', 'Cool'], ['weird', 'Weird'], ['festive', 'Festive'], ['gross', 'Gross']],
    defaults: ['classic', 'sub', 'longship', 'serpent', 'bath', 'gift'],
    draw: function (ctx, id, colour, t) { g = ctx; g.save(); (byId[id] || list[0]).draw(colour, t); g.restore(); },
    // Every boat flies its crew's colours, so two crews can pick the same one and still be told apart.
    pennant: function (ctx, colour, t) {
      var w = Math.sin(t * 5) * 0.12;
      ctx.strokeStyle = '#DCE5E3'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.lineTo(-3, -3.4); ctx.stroke();
      ctx.fillStyle = colour; ctx.strokeStyle = '#10252C'; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(-3, -3.4); ctx.quadraticCurveTo(-3.6, -3.4 + w, -4.3, -2.95 - w); ctx.quadraticCurveTo(-3.6, -2.75 + w, -2.9, -2.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Boats;
