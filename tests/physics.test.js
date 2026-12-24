const test = require('node:test');
const assert = require('node:assert/strict');
const { S, single, run, duel } = require('../tools/helpers.js');

// Average height over the last 30 of 60 seconds, or -Infinity if the kite came down.
function height({ tunka, ...o }) {
  const { world, kite } = single({ gust: 0.25, ...o });
  kite.assist = false;
  let z = 0;
  run(world, 60, i => {
    if (tunka && i % 50 === 0) kite.tunka();
    if (i >= 1800) z += kite.kite[2] / 1800;
  });
  return kite.down ? -Infinity : z;
}
function kumeriTime(type) {
  const { world, kite } = single({ type, gust: 0.1 });
  run(world, 10);
  kite.kumeri(1);
  run(world, 4);
  assert.ok(kite.lastKum?.ok, `${type} should complete a kumeri`);
  return kite.lastKum.t;
}

test('tunka lifts the kite in light wind', () => {
  assert.ok(height({ wind: 10, tunka: true }) > height({ wind: 10 }) + 3);
});
test('tunka makes little difference in strong wind', () => {
  assert.ok(Math.abs(height({ wind: 26, tunka: true }) - height({ wind: 26 })) < 3);
});
test('a lower kunni knot gives a steeper angle to the wind', () => {
  const angle = tow => { const { world, kite } = single({ tow }); run(world, 25); return kite.alpha; };
  assert.ok(angle(0.35) < angle(0.38) && angle(0.38) < angle(0.42));
});
test('heavier dor sags more', () => {
  const sag = taar => { const { world, kite } = single({ type: 'machar', size: 0, taar, L: 80, wind: 9 }); run(world, 30); return kite.lamak; };
  assert.ok(sag(9) > sag(6) + 0.4);
});
test('the bottom-weighted Lakhnau-kat spins fastest and the gudda slowest', () => {
  const t = Object.fromEntries(Object.keys(S.KITES).map(k => [k, kumeriTime(k)]));
  for (const k in t) { if (k !== 'lakhnau') assert.ok(t.lakhnau < t[k]); if (k !== 'gudda') assert.ok(t.gudda > t[k]); }
});
test('out over the rival, down and back home makes a wal', () => {
  const { world, a, b, paicha } = duel({ position: 'ahead' });
  const pilot = new S.WalPilot(paicha, a);
  let done = false, wal = 0;
  run(world, 10, () => {
    if (!done) done = pilot.step(1 / 60);
    wal = Math.max(wal, paicha.wal);
    return !wal;
  });
  assert.equal(wal, 1);
  assert.ok(a.cut < 0 && b.cut < 0);
});
