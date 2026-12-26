'use strict';
process.env.LOCK_MS = '20';
process.env.OFFLINE_GRACE_MS = '30';
const assert = require('assert');
const { Room, FOG, STORM } = require('./game');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function setup(crews, perCrew) {
  const r = new Room('TEST', () => {});
  const host = r.join('P0', '012'); r.connect(host);
  if (crews !== 2) r.act(host, { type: 'set', crews });
  for (let i = 1; i < crews * perCrew; i++) r.connect(r.join('P' + i, '012'));
  r.act(host, { type: 'start' });
  return { r, host };
}
const keeper = (r) => r.players.find((p) => p.crew === r.turn && p.keeper);
const find = (r, k) => r.tiles.findIndex((t) => !t.up && t.k === k);
const signal = (r, n) => r.act(keeper(r), { type: 'signal', word: 'zzyzx', n });
async function pick(r, target) { r.guessers(r.turn).forEach((p) => r.act(p, { type: 'vote', target })); await wait(35); }

(async () => {
  for (const [crews, size] of [[2, 24], [3, 30], [4, 35]]) {
    const { r } = setup(crews, 2);
    assert.equal(r.tiles.length, size);
    assert.equal(new Set(r.tiles.map((t) => t.w)).size, size, 'words are unique');
    assert.equal(r.tiles.filter((t) => t.k === STORM).length, 1);
    r.destroy();
  }
  { // chart is hidden from everyone but keepers
    const { r } = setup(2, 3);
    assert(r.view(null).tiles.every((t) => t.k === null));
    r.players.forEach((p) => assert.equal(r.view(p).tiles.every((t) => t.k !== null), p.keeper));
    assert(!JSON.stringify(r.view(r.players[0])).includes(r.players[1].token), 'tokens stay private');
    r.destroy();
  }
  { // signal checks, guess limit, wrong picks
    const { r } = setup(2, 3);
    const first = r.turn, k = keeper(r);
    assert.throws(() => r.act(k, { type: 'signal', word: r.tiles[0].w, n: 1 }));
    assert.throws(() => r.act(k, { type: 'signal', word: 'two words', n: 1 }));
    assert.throws(() => r.act(r.guessers(first)[0], { type: 'signal', word: 'zzyzx', n: 1 }));
    signal(r, 1);
    assert.throws(() => r.act(k, { type: 'vote', target: 0 }), 'keeper cannot guess');
    r.act(r.guessers(first)[0], { type: 'vote', target: 0 }); // one of two is not a majority
    await wait(35);
    assert(!r.tiles[0].up);
    r.act(r.guessers(first)[0], { type: 'vote', target: 0 });
    await pick(r, find(r, first)); assert.notEqual(r.turn, first, 'a signal of 1 gives exactly 1 guess');
    signal(r, 2); await pick(r, find(r, FOG)); assert.equal(r.turn, first, 'fog ends turn');
    const rival = 1 - first, before = r.crews[rival].left;
    signal(r, 2); await pick(r, find(r, rival));
    assert.equal(r.crews[rival].left, before - 1); assert.equal(r.turn, rival);
    signal(r, 2); await pick(r, 'pass'); assert.equal(r.turn, first);
    // flare: tells, does not turn
    signal(r, 0); r.act(r.guessers(first)[0], { type: 'flare' });
    const i = find(r, STORM); await pick(r, i);
    assert.equal(r.tiles[i].up, false); assert.equal(r.tiles[i].mark.ok, false); assert.equal(r.turn, first);
    assert.throws(() => r.act(r.guessers(first)[0], { type: 'flare' }));
    while (r.phase === 'guess') await pick(r, find(r, first));
    assert.equal(r.winner, first);
    r.act(r.players.find((p) => p.id === r.hostId), { type: 'start' });
    assert.notEqual(r.turn, first, 'first turn rotates');
    r.destroy();
  }
  { // the number is the limit; a catch-up guess needs a word missed on an earlier turn
    for (const catchup of [true, false]) {
      const { r, host } = setup(2, 2);
      r.act(host, { type: 'lobby' }); r.act(host, { type: 'set', catchup }); r.act(host, { type: 'start' });
      const t = r.turn;
      signal(r, 2); await pick(r, find(r, t)); await pick(r, find(r, t));
      assert.notEqual(r.turn, t, 'nothing missed, so 2 means 2');
      signal(r, 1); await pick(r, 'pass');
      signal(r, 2); await pick(r, find(r, t)); await pick(r, find(r, FOG)); // finds 1 of 2
      assert.equal(r.crews[t].owed, 1);
      signal(r, 1); await pick(r, 'pass');
      signal(r, 1); assert.equal(r.signal.catchup, false); await pick(r, find(r, t));
      assert.equal(r.turn === t, catchup);
      if (catchup) {
        assert.equal(r.signal.catchup, true); assert.equal(r.signal.left, 0, 'not added to the count');
        await pick(r, find(r, t));
        assert.notEqual(r.turn, t, 'one catch-up only'); assert.equal(r.crews[t].owed, 0);
        signal(r, 1); await pick(r, 'pass');
        signal(r, 1); await pick(r, find(r, t)); assert.notEqual(r.turn, t, 'debt is cleared');
      }
      r.destroy();
    }
  }
  { // maelstrom: 2 crews ends, 3 crews plays on without them
    const a = setup(2, 2).r; const t = a.turn; signal(a, 1); await pick(a, find(a, STORM));
    assert.equal(a.winner, 1 - t); a.destroy();
    const b = setup(3, 2).r; signal(b, 1); await pick(b, find(b, STORM));
    assert.equal(b.phase, 'signal'); assert.equal(b.turn, 1);
    b.act(b.byToken(b.players[0].token), { type: 'skip' }); b.act(b.players[0], { type: 'skip' });
    assert.equal(b.turn, 1, 'sunk crew is skipped'); b.destroy();
  }
  { // boats: most votes wins, ties go to the earlier vote, locked at sea
    const { r, host } = setup(2, 3); const crew = r.inCrew(0);
    assert.throws(() => r.act(crew[0], { type: 'boat', id: 'toilet' }), /at sea/);
    r.act(host, { type: 'lobby' });
    r.act(crew[0], { type: 'boat', id: 'toilet' }); r.act(crew[1], { type: 'boat', id: 'gift' }); assert.equal(r.boatOf(0), 'toilet');
    r.act(crew[2], { type: 'boat', id: 'gift' }); assert.equal(r.boatOf(0), 'gift');
    assert.throws(() => r.act(crew[0], { type: 'boat', id: 'constructor' })); assert.equal(r.boatOf(1), 'sub');
    r.destroy();
  }
  { // leaving: seat freed, host passed on, crew can replace its keeper
    const { r, host } = setup(2, 3); const n = r.players.length;
    r.act(host, { type: 'leave' }); assert.equal(r.players.length, n - 1); assert.notEqual(r.hostId, host.id); assert(r.hostId);
    const k = r.players.find((p) => p.keeper), c = k.crew; // the host may have been the other keeper
    r.act(k, { type: 'leave' }); const g = r.guessers(c)[0];
    r.act(g, { type: 'takeKeeper' }); assert(g.keeper); r.destroy();
  }
  { // locked phones still count towards starting, and the keeper is someone who is awake
    const r = new Room('TEST', () => {}); const ps = ['a', 'b', 'c', 'd'].map((n) => { const p = r.join(n, '012'); r.connect(p); return p; });
    r.disconnect(ps[1]); r.disconnect(ps[2]); await wait(50);
    assert(!ps[1].on && !ps[2].on);
    r.act(ps[0], { type: 'start' }); assert.equal(r.phase, 'signal');
    assert(r.players.filter((p) => p.keeper).every((p) => p.on));
    r.act(ps[0], { type: 'lobby' }); r.act(ps[3], { type: 'leave' });
    assert.throws(() => r.act(ps[0], { type: 'start' }), /have 1/); r.destroy();
  }
  { // shouts: limited, and never from a keeper mid-game
    const { r } = setup(2, 2); const g = r.guessers(0)[0], n = r.seq;
    r.act(g, { type: 'shout', n: 0 }); r.act(g, { type: 'shout', n: 0 });
    assert.equal(r.seq, n + 1); assert.throws(() => r.act(keeper(r), { type: 'shout', n: 0 }), /quiet/);
    r.act(r.players.find((p) => p.id === r.hostId), { type: 'lobby' }); assert.equal(r.phase, 'lobby');
    r.destroy();
  }
  { // 20 seats, absent guessers do not block, keeper can be replaced
    const { r } = setup(4, 5);
    assert.equal(r.players.length, 20);
    assert.throws(() => r.join('Extra', '012'), /full/);
    signal(r, 2);
    const g = r.guessers(r.turn), i = find(r, r.turn);
    r.act(g[0], { type: 'vote', target: i });
    r.act(g[1], { type: 'vote', target: i });
    await wait(35); assert(!r.tiles[i].up, 'two of four is not enough');
    r.disconnect(g[3]); await wait(80); assert(r.tiles[i].up, 'two of three is');
    const k = keeper(r); r.disconnect(k); await wait(50);
    r.act(g[0], { type: 'takeKeeper' }); assert.equal(keeper(r), g[0]);
    r.join('Extra', '012'); assert.equal(r.players.length, 20, 'takes an empty seat');
    r.destroy();
  }
  console.log('All rules tests passed');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
