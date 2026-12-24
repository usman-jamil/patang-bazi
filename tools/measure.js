// Prints the numbers quoted in the README. Run: npm run measure
const { S, single, run } = require('./helpers.js');

console.log('Kite          kumeri @16 km/h   pull @18 km/h   weight');
for (const [type, k] of Object.entries(S.KITES)) {
  const a = single({ type, gust: 0.1 });
  run(a.world, 10); a.kite.kumeri(1); run(a.world, 4);
  const b = single({ type, wind: 18 });
  run(b.world, 30);
  console.log(k.name.padEnd(14), (a.kite.lastKum?.ok ? a.kite.lastKum.t.toFixed(1) + ' s' : 'failed').padEnd(17), (b.kite.tens.toFixed(1) + ' N').padEnd(15), (b.kite.m * 1000).toFixed(0) + ' g');
}
console.log('\nSmall machar, 80 m of dor, 9 km/h');
for (const taar of [6, 7, 8, 9]) {
  const { world, kite } = single({ type: 'machar', size: 0, taar, L: 80, wind: 9 });
  run(world, 30);
  console.log(`${taar} taar: height ${(kite.kite[2]).toFixed(0)} m above the hand, sag ${kite.lamak.toFixed(1)} m`);
}
console.log('\n4.5 githi patang, 16 km/h: knot position and angle to the wind');
for (const tow of [0.33, 0.36, 0.38, 0.40, 0.44]) {
  const { world, kite } = single({ tow });
  run(world, 25);
  console.log(`tow ${tow.toFixed(2)}: ${(kite.alpha * 57.3).toFixed(0)} degrees, height ${kite.kite[2].toFixed(0)} m, pull ${kite.tens.toFixed(1)} N`);
}
