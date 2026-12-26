// The moving sea behind the TV screen, plus the particle layer in front of it. Drawn from scratch on canvas.
var Scene = (function () {
  var sea = document.getElementById('sea'), fx = document.getElementById('fx');
  var g = sea.getContext('2d'), p = fx.getContext('2d');
  var W = 100, H = 56.25, scale = 10, fxScale = 10;   // both canvases are drawn in rem-like units, 100 wide
  var boats = [], parts = [], shouts = [], stars = [], snow = [], fogs = [];
  var lobby = true, snowing = false, storm = 0, party = 0, partyCrew = 0, last = 0, fxDirty = false, logoImgs = {};
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  for (i = 0; i < 70; i++) stars.push({ x: Math.random(), y: Math.random() * 0.75, r: rnd(0.05, 0.15), t: rnd(0, 6) });
  for (i = 0; i < 90; i++) snow.push({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(0.12, 0.34), v: rnd(0.04, 0.1), s: rnd(0, 6) });
  for (i = 0; i < 6; i++) fogs.push({ x: rnd(0, 1), y: rnd(0.5, 0.86), w: rnd(30, 55), v: rnd(0.004, 0.012) });

  // Soft fog puff, drawn once and reused.
  var puff = document.createElement('canvas'); puff.width = 256; puff.height = 64;
  (function () {
    var c = puff.getContext('2d'); c.scale(1, 0.25);
    var gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(200,220,222,.34)'); gr.addColorStop(1, 'rgba(200,220,222,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  })();

  function size() {
    var w = window.innerWidth, h = window.innerHeight;
    sea.width = Math.min(1280, w); sea.height = Math.round(sea.width * h / w); // capped so older TVs keep up
    fx.width = sea.width; fx.height = sea.height;
    var rem = Math.min(w / 100, h / 56.25);
    scale = fxScale = sea.width / (w / rem);
    W = w / rem; H = h / rem;
  }
  window.addEventListener('resize', size); size();

  function logoImg(code) {
    if (!logoImgs[code]) {
      var im = new Image();
      im.src = 'data:image/svg+xml,' + encodeURIComponent(logoSvg(code).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '));
      logoImgs[code] = im;
    }
    return logoImgs[code];
  }
  function waterY() { return lobby ? H - 9 : H - 5.6; }
  function wave(x, t, layer) { return Math.sin(x * 0.16 + t * (0.9 + layer * 0.22) + layer * 2) * 0.45 + Math.sin(x * 0.37 - t * 0.7 + layer) * 0.22; }

  function drawBoat(b, t) {
    if (b.sunk >= 1) return;
    var k = b.size, y = waterY() + b.lane + wave(b.x, t, 1) + b.sunk * 9;
    g.save();
    g.translate(b.x, y);
    g.rotate(Math.sin(t * 1.3 + b.c * 1.7) * 0.07 + (b.goal - b.x) * 0.006 + b.sunk * 1.3);
    if (b.active) y = Math.abs(Math.sin(t * 5)) * 0.25; else y = 0;
    g.translate(0, -y);
    g.scale(k, k);
    Boats.pennant(g, crewColor(b.c), t);
    var turnIn = Math.min(1, b.swap += 0.05); // new boats spin into place
    if (turnIn < 1) g.scale(Math.cos((1 - turnIn) * 9), 0.4 + turnIn * 0.6);
    Boats.draw(g, b.boat, crewColor(b.c), t + b.c);
    // Everyone aboard gets their logo along the hull.
    var n = b.logos.length;
    for (var j = 0; j < n; j++) {
      var f = (j + 0.5) / Math.max(n, 3), im = logoImg(b.logos[j]);
      var fxp = -2.7 + f * 5.6, fy = 0.05 + Math.sin(f * Math.PI) * 0.25 + Math.sin(t * 4 + j) * 0.06;
      if (im.complete && im.width) g.drawImage(im, fxp - 0.27, fy - 0.08, 0.54, 0.54);
    }
    g.restore();
  }

  function drawLighthouse(t) {
    var x = W - 7, y = waterY() + 0.6, k = lobby ? 1.25 : 0.58, s = Math.cos(t * 0.55), a;
    g.save(); g.translate(x, y); g.scale(k, k);
    for (a = 0; a < 2; a++) { // two beams, turning
      var dir = (a ? -1 : 1) * s, len = 95 * dir, open = 7 + 9 * Math.abs(s);
      if (Math.abs(s) > 0.04) {
        var gr = g.createLinearGradient(0, 0, len, 0);
        gr.addColorStop(0, 'rgba(255,236,170,' + (0.5 * Math.abs(s)) + ')'); gr.addColorStop(1, 'rgba(255,236,170,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, -7); g.lineTo(len, -7 - open * 1.8); g.lineTo(len, -7 + open * 0.3); g.fill();
      }
    }
    g.fillStyle = '#0A1A20'; g.beginPath(); g.moveTo(-4.4, 1.6); g.quadraticCurveTo(-3, -1.3, 0, -1.2); g.quadraticCurveTo(3.4, -1.2, 5, 1.6); g.fill();
    g.fillStyle = '#F1F5F2'; g.beginPath(); g.moveTo(-1.15, -1); g.lineTo(-0.75, -6.2); g.lineTo(0.75, -6.2); g.lineTo(1.15, -1); g.fill();
    g.fillStyle = '#D9483B'; g.fillRect(-1.02, -2.6, 2.04, 0.95); g.fillRect(-0.88, -4.7, 1.76, 0.95);
    g.fillStyle = '#FFF2B8'; g.fillRect(-0.55, -7.5, 1.1, 1.3);
    g.fillStyle = '#0A1A20'; g.fillRect(-1, -6.3, 2, 0.25); g.beginPath(); g.moveTo(-0.9, -7.5); g.lineTo(0, -8.4); g.lineTo(0.9, -7.5); g.fill();
    g.restore();
  }

  function drawSea(t, dt) {
    var j, x;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    var sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, storm > 0 ? '#07090D' : '#0B1F2B'); sky.addColorStop(0.8, storm > 0 ? '#17232B' : '#24525C');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (j = 0; j < stars.length; j++) {
      var s = stars[j];
      g.fillStyle = 'rgba(240,246,240,' + (0.35 + 0.35 * Math.sin(t * 1.5 + s.t)) + ')';
      g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill();
    }
    drawLighthouse(t);
    for (j = 0; j < fogs.length; j++) {
      var f = fogs[j]; f.x += f.v * dt; if (f.x > 1.5) f.x = -0.6;
      g.drawImage(puff, f.x * W - f.w / 2, f.y * H - 5, f.w, 10);
    }
    var tint = storm > 0 ? ['#1B2A31', '#141F25', '#0D151A'] : ['#1D5461', '#16414D', '#0E2C36'];
    for (var layer = 0; layer < 3; layer++) {
      if (layer === 1) for (j = 0; j < boats.length; j++) moveBoat(boats[j], t, dt);
      g.fillStyle = tint[layer]; g.beginPath(); g.moveTo(0, H);
      var top = waterY() + layer * 1.7 - 0.6;
      for (x = 0; x <= W + 1.5; x += 1.5) g.lineTo(x, top + wave(x, t, layer) * (storm > 0 ? 2 : 1));
      g.lineTo(W, H); g.fill();
    }
    if (snowing) {
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (j = 0; j < snow.length; j++) {
        var o = snow[j]; o.y += o.v * dt; if (o.y > 1) { o.y = -0.02; o.x = Math.random(); }
        g.beginPath(); g.arc((o.x + Math.sin(t * 0.6 + o.s) * 0.012) * W, o.y * H, o.r, 0, 7); g.fill();
      }
    }
    if (storm > 0) {
      storm -= dt;
      if (!calm && storm > 2.2 && storm < 2.5) { g.fillStyle = 'rgba(230,240,255,.4)'; g.fillRect(0, 0, W, H); } // one flash, not a strobe
    }
  }
  function moveBoat(b, t, dt) {
    var ease = 1 - Math.pow(0.2, dt), dx = (b.goal - b.x) * ease;
    b.x += dx; b.size += ((lobby ? (boats.length > 4 ? 1 : 1.5) : 0.88) - b.size) * ease;
    if (b.sinking && b.sunk < 1) b.sunk = Math.min(1, b.sunk + dt / 3.5);
    if (dx > 0.03 && Math.random() < 0.7) parts.push({ x: b.x - 2, y: waterY() + b.lane, vx: rnd(-6, -1), vy: rnd(-6, -2), g: 14, life: 0.7, r: rnd(0.1, 0.25), c: (Boats.byId[b.boat] || {}).wake || '#DCE5E3' });
    drawBoat(b, t);
  }

  function burst(x, y, color, n, power) {
    for (var j = 0; j < n && parts.length < 420; j++) {
      var a = rnd(0, 6.28), v = rnd(0.25, 1) * power;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3, g: 26, life: rnd(0.6, 1.3), r: rnd(0.18, 0.5), c: color, spin: rnd(-8, 8), sq: Math.random() < 0.6 });
    }
  }
  function drawFx(dt) {
    if (party > 0) {
      party -= dt;
      if (Math.random() < dt * 3.2) burst(rnd(10, W - 10), rnd(6, H * 0.55), Math.random() < 0.65 ? crewColor(partyCrew) : '#FFFFFF', 34, rnd(14, 24));
    }
    if (!parts.length && !shouts.length && !fxDirty) return;
    p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, fx.width, fx.height);
    p.setTransform(fxScale, 0, 0, fxScale, 0, 0);
    fxDirty = parts.length + shouts.length > 0;
    parts = parts.filter(function (q) {
      q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      p.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); p.fillStyle = q.c;
      if (q.sq) { p.save(); p.translate(q.x, q.y); p.rotate(q.life * q.spin); p.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); p.restore(); } else { p.beginPath(); p.arc(q.x, q.y, q.r, 0, 7); p.fill(); }
      return q.life > 0;
    });
    shouts = shouts.filter(function (q) {
      q.age += dt;
      var pop = Math.min(1, q.age * 6), y = q.y - q.age * 2.5 / q.stay, im = logoImg(q.logo);
      p.globalAlpha = Math.min(1, (q.stay - q.age) * 2.5); if (p.globalAlpha < 0 || q.age > q.stay) return false;
      p.font = '700 2.6px Barlow, sans-serif';
      var half = (p.measureText(q.text).width + 5.4) / 2 + 1.5, x = Math.max(half, Math.min(W - half, q.x)); // long messages stay on screen
      p.save(); p.translate(x + Math.sin(q.age * 3) * 0.6, y); p.scale(pop, pop); p.rotate(Math.sin(q.age * 7) * 0.05);
      p.font = '700 2.6px Barlow, sans-serif'; p.textBaseline = 'middle';
      var w = p.measureText(q.text).width + 5.4;
      p.fillStyle = crewColor(q.crew); p.fillRect(-w / 2, -2, w, 4);
      p.beginPath(); p.moveTo(-1, 1.9); p.lineTo(0, 3.2); p.lineTo(1, 1.9); p.fill();
      if (im.complete && im.width) p.drawImage(im, -w / 2 + 0.6, -1.4, 2.8, 2.8);
      p.fillStyle = '#10252C'; p.fillText(q.text, -w / 2 + 4.1, 0.2);
      p.restore();
      return true;
    });
    p.globalAlpha = 1;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 30) return; // about 30 fps is plenty and is kind to TV hardware
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    drawSea(now / 1000, dt); drawFx(dt);
  }
  requestAnimationFrame(frame);

  return {
    update: function (S) {
      lobby = S.phase === 'lobby';
      snowing = S.settings.packs.indexOf('winter') >= 0 || S.theme === 'Winter holidays';
      if (S.phase !== 'over') party = 0;
      var n = S.crewNames.length;
      while (boats.length < n) boats.push({ c: boats.length, x: -8, goal: 0, size: 1.2, sunk: 0, sinking: false, boat: '', swap: 0, logos: [], lane: 0 });
      boats.length = n;
      boats.forEach(function (b, c) {
        var crew = S.crews[c];
        if (b.boat !== S.boats[c]) { b.boat = S.boats[c]; b.swap = 0; }
        b.logos = S.players.filter(function (q) { return q.crew === c; }).map(function (q) { return q.logo; });
        b.lane = lobby ? 0.4 : c * 0.3 - 0.2;
        b.sinking = !!(crew && crew.sunk); if (!b.sinking) b.sunk = 0;
        b.active = !lobby && S.phase !== 'over' && S.turn === c;
        b.goal = lobby ? 39 + (c + 0.5) * (W - 54) / n : 5 + c * 5.4 + (W - 20 - c * 5.4) * (1 - crew.left / crew.total);
        if (S.phase === 'over' && S.winner === c) b.goal = W - 13;
      });
    },
    burstAt: function (el, crew, n) {
      var r = el.getBoundingClientRect(), k = W / window.innerWidth;
      burst((r.left + r.width / 2) * k, (r.top + r.height / 2) * k, typeof crew === 'number' ? crewColor(crew) : crew, n, 22);
    },
    shout: function (text, logo, crew, typed) {
      var lane = 0; // each message takes the lowest free row, so they never cover each other
      while (shouts.some(function (q) { return q.lane === lane; })) lane++;
      if (lane < 7) shouts.push({ text: text, logo: logo, crew: crew, stay: typed ? 5 : 2.6, x: lobby ? rnd(44, W - 24) : rnd(14, W - 22), y: H - 7 - lane * 4.6, lane: lane, age: 0 });
    },
    storm: function () { storm = 4.5; },
    party: function (crew) { party = 9; partyCrew = crew; }
  };
})();
