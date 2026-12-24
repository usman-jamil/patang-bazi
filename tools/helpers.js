// Shared set-ups for the tests and the measuring script.
const S = require('../sim.js');
const FPS = 60;

function single({ type = 'patang', size, taar = 9, L = 50, wind = 16, gust = 0, ...rest } = {}) {
  const world = new S.World(new S.Wind(wind, gust));
  const kite = new S.Flyer({ type, size: size ?? S.KITES[type].def, dor: [taar, 'med'], L, elev: 0.75, ...rest });
  world.f = [kite];
  return { world, kite };
}
function run(world, seconds, each) {
  for (let i = 0; i < seconds * FPS; i++) { if (each && each(i) === false) return; world.step(1 / FPS); }
}
// Rival positions, as in the game: [hand position in metres, dor let out]
const POSITIONS = { beside: [[9, 0, 0], 55], ahead: [[7, 24, 0], 42], behind: [[7, -24, 0], 78] };
function duel({ position = 'ahead', wind = 18, gust = 0.2 } = {}) {
  const { world, kite: a } = single({ wind, gust, L: 52 });
  const [hand, L] = POSITIONS[position];
  const b = new S.Flyer({ type: 'gudda', size: S.KITES.gudda.def, dor: [9, 'med'], hand, L, elev: 0.75 });
  world.f.push(b);
  world.px = new S.Paicha(a, b);
  run(world, 2);
  return { world, a, b, paicha: world.px };
}
module.exports = { S, FPS, single, run, duel };
