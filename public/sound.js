// The whole soundtrack is written and synthesised here: no audio files to license or load.
// One tune in D minor, built in layers. The mood decides which layers play.
var Sound = (function () {
  var ctx = null, master, musicBus, echo, noise, timer = null, wanted = false;
  var mood = 'lobby', step = 0, nextAt = 0, urgent = false;

  // Which layers each mood uses, and how loud.
  var MOODS = {
    lobby:  { bpm: 112, kick: 1, snare: 1, hat: 1, bass: 1, chords: 1, lead: 1 },
    signal: { bpm: 96, kick: 0.6, snare: 0, hat: 0.5, bass: 0.8, chords: 0.8, lead: 0 },
    guess:  { bpm: 118, kick: 1, snare: 1, hat: 1, bass: 1, chords: 0.7, lead: 0.55 },
    lock:   { bpm: 118, kick: 1, snare: 0, hat: 0, bass: 0.6, chords: 0, lead: 0, roll: 1 },
    over:   { bpm: 124, kick: 1, snare: 1, hat: 1, bass: 1, chords: 1, lead: 1 }
  };
  // One chord per bar, as MIDI notes: Dm7, G, Bbmaj7, C, Dm7, F, Gm7, A7
  var CHORDS = [[62, 65, 69, 72], [62, 67, 71, 74], [62, 65, 70, 74], [60, 64, 67, 72], [62, 65, 69, 72], [60, 65, 69, 72], [62, 65, 67, 70], [61, 64, 67, 69]];
  var ROOTS = [38, 43, 46, 36, 38, 41, 43, 45];
  // Bass: offsets from the root on sixteenths; '.' rests.
  var BASS = '0..0..c.0.c..7ac';
  var KICK = 'x..x..x.x..x....', SNARE = '....x.......x..x', HAT = 'x.xxx.xxx.xxx.xo';
  // Lead, eighth notes: eight bars of eight. 0 rests.
  var LEAD = [
    [74, 0, 77, 76, 0, 74, 72, 0], [71, 0, 74, 0, 79, 0, 77, 74], [70, 0, 74, 77, 0, 81, 79, 77], [76, 0, 72, 0, 67, 0, 0, 0],
    [74, 0, 77, 76, 0, 74, 77, 0], [81, 0, 79, 77, 0, 72, 0, 74], [70, 72, 74, 0, 77, 74, 70, 0], [73, 0, 76, 0, 79, 0, 81, 0]
  ];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function start() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      var squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 0.7; master.connect(squash);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(master);
      echo = ctx.createDelay(1); echo.delayTime.value = 0.38;
      var back = ctx.createGain(); back.gain.value = 0.32;
      echo.connect(back); back.connect(echo); back.connect(musicBus);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
    if (wanted) run();
  }
  function env(at, len, vol, out, attack) {
    var a = ctx.createGain();
    a.gain.setValueAtTime(0.0001, at);
    a.gain.exponentialRampToValueAtTime(vol, at + (attack || 0.006));
    a.gain.exponentialRampToValueAtTime(0.0001, at + len);
    a.connect(out); return a;
  }
  function osc(type, f, at, len, vol, out, to, attack, detune) {
    var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    if (detune) o.detune.value = detune;
    o.connect(env(at, len, vol, out, attack)); o.start(at); o.stop(at + len + 0.03);
  }
  function hiss(at, len, vol, freq, type, out, to) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true;
    f.type = type; f.frequency.setValueAtTime(freq, at); if (to) f.frequency.exponentialRampToValueAtTime(to, at + len);
    s.connect(f); f.connect(env(at, len, vol, out)); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.03);
  }
  function soft(at, len, freq, out) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(260, at + len); f.connect(out); return f; }

  function sixteenth(at, len) {
    var m = MOODS[mood], s = step % 16, bar = Math.floor(step / 16) % 8, root = ROOTS[bar];
    if (m.kick && KICK.charAt(s) === 'x') osc('sine', 140, at, 0.2, 0.9 * m.kick, musicBus, 42);
    if (m.snare && SNARE.charAt(s) === 'x') { hiss(at, 0.15, s === 15 ? 0.14 : 0.42, 1700, 'highpass', musicBus); osc('triangle', 210, at, 0.09, 0.3, musicBus, 130); }
    if (m.hat && HAT.charAt(s) !== '.') hiss(at, HAT.charAt(s) === 'o' ? 0.2 : 0.045, (s % 4 === 2 ? 0.2 : 0.1) * m.hat, 7500, 'highpass', musicBus);
    if (urgent && mood === 'guess') hiss(at, 0.03, 0.1, 9500, 'highpass', musicBus);
    var b = BASS.charAt(s);
    if (m.bass && b !== '.') osc('sawtooth', hz(root + parseInt(b, 16)), at, len * 1.8, 0.42 * m.bass, soft(at, len * 1.8, 1100, musicBus));
    if (m.chords && (s === 2 || s === 7 || s === 10)) { // squeezebox stabs
      CHORDS[bar].forEach(function (n, i) { osc('square', hz(n), at, len * 1.5, 0.055 * m.chords, musicBus, null, 0.012, i % 2 ? 7 : -7); });
    }
    if (m.lead && s % 2 === 0) {
      var n = LEAD[bar][s / 2];
      if (n) {
        var f = soft(at, len * 2.6, 2600, musicBus); f.connect(echo);
        osc('sawtooth', hz(n), at, len * 2.6, 0.13 * m.lead, f, null, 0.015, 6); osc('square', hz(n), at, len * 2.6, 0.08 * m.lead, f, null, 0.015, -6);
      }
    }
    if (m.roll) hiss(at, 0.05, 0.12 + (step % 32) * 0.008, 1500, 'highpass', musicBus);
    step++;
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.18) {
      var len = 60 / (MOODS[mood].bpm * (urgent && mood === 'guess' ? 1.08 : 1)) / 4;
      sixteenth(nextAt + (step % 2 ? len * 0.16 : 0), len); // a touch of swing
      nextAt += len;
    }
  }
  function run() { if (!timer) timer = setInterval(schedule, 50); }

  function tone(f, wait, len, type, vol, to) { osc(type, f, ctx.currentTime + wait, len, vol, master, to, 0.012); }
  function horn(wait) { [73.4, 110, 146.8].forEach(function (f, i) { osc('sawtooth', f, ctx.currentTime + (wait || 0), 1.5, 0.26 - i * 0.05, soft(ctx.currentTime + (wait || 0), 1.5, 900, master), f * 0.94, 0.07); }); }
  function splashy(wait, vol) { hiss(ctx.currentTime + wait, 0.5, vol, 2600, 'bandpass', master, 500); }
  var fx = {
    join: function () { tone(587, 0, 0.12, 'triangle', 0.35); tone(880, 0.09, 0.2, 'triangle', 0.35); splashy(0, 0.12); },
    start: function () { horn(); for (var i = 0; i < 12; i++) tone(300 + i * 45, 0.5 + i * 0.05, 0.06, 'triangle', 0.16); },
    signal: function () { horn(); },
    locking: function () { [0, 1, 2].forEach(function (s) { tone(440 * Math.pow(1.19, s), s, 0.12, 'square', 0.12); }); hiss(ctx.currentTime, 2.9, 0.12, 300, 'bandpass', master, 5000); },
    good: function () { [587, 740, 880, 1175].forEach(function (f, i) { tone(f, i * 0.07, 0.32, 'triangle', 0.36); }); splashy(0, 0.25); },
    bad: function () { tone(233, 0, 0.22, 'sawtooth', 0.22, 210); tone(185, 0.22, 0.5, 'sawtooth', 0.24, 120); },
    fog: function () { hiss(ctx.currentTime, 0.9, 0.35, 1400, 'lowpass', master, 200); tone(311, 0, 0.6, 'sine', 0.3, 196); },
    storm: function () { hiss(ctx.currentTime, 3, 0.7, 900, 'lowpass', master, 60); tone(220, 0, 2.6, 'sawtooth', 0.35, 28); tone(98, 0.1, 2.6, 'square', 0.2, 25); },
    flare: function () { tone(300, 0, 0.7, 'sine', 0.35, 2100); hiss(ctx.currentTime + 0.7, 0.8, 0.35, 5000, 'bandpass', master, 800); },
    timeout: function () { tone(440, 0, 0.2, 'square', 0.16); tone(330, 0.22, 0.45, 'square', 0.16); },
    pass: function () { tone(440, 0, 0.18, 'sine', 0.3, 330); },
    pop: function () { tone(rndPitch(), 0, 0.1, 'sine', 0.22, 1200); },
    tick: function () { tone(1000, 0, 0.04, 'square', 0.1); },
    cool: function () { hiss(ctx.currentTime, 0.6, 0.35, 400, 'bandpass', master, 6000); tone(196, 0, 0.5, 'sawtooth', 0.14, 392); },
    weird: function () { for (var i = 0; i < 5; i++) tone(180 + i * 60, i * 0.08, 0.1, 'sine', 0.35, 420 - i * 30); },
    festive: function () { [0, 0.12, 0.24, 0.42, 0.54, 0.66].forEach(function (w) { tone(2093, w, 0.14, 'triangle', 0.14); tone(2637, w, 0.1, 'sine', 0.12); hiss(ctx.currentTime + w, 0.06, 0.12, 8000, 'highpass', master); }); },
    gross: function () { for (var i = 0; i < 9; i++) tone(95 + Math.random() * 45, i * 0.055, 0.07, 'sawtooth', 0.32, 60); hiss(ctx.currentTime + 0.5, 0.25, 0.3, 700, 'lowpass', master, 150); },
    catchup: function () { [440, 554, 659, 554, 880].forEach(function (f, i) { tone(f, i * 0.1, 0.22, 'triangle', 0.32); }); },
    shout: function () { tone(rndPitch(), 0, 0.16, 'triangle', 0.28, 900); },
    win: function () { [[587, 0], [587, 0.14], [587, 0.28], [784, 0.42], [740, 0.7], [784, 0.84], [988, 0.98], [1175, 1.2]].forEach(function (n) { tone(n[0], n[1], 0.4, 'square', 0.16); tone(n[0] / 2, n[1], 0.4, 'sawtooth', 0.16); }); horn(1.5); }
  };
  function rndPitch() { return [440, 523, 587, 698, 784][Math.floor(Math.random() * 5)]; }

  return {
    start: start,
    play: function (name) { if (ctx && ctx.state === 'running' && fx[name]) fx[name](); },
    music: function (on, m, hurry) {
      wanted = on; urgent = !!hurry;
      if (m !== mood) { mood = m; if (m === 'over' || m === 'lobby') step = 0; }
      if (on && ctx) run();
      if (!on) { clearInterval(timer); timer = null; }
    },
    duck: function (down) { if (musicBus) musicBus.gain.setTargetAtTime(down ? 0.09 : 0.42, ctx.currentTime, 0.15); }
  };
})();
