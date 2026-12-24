# Patang bazi (پتنگ بازی)

**This is an experiment to understand and simulate kite physics.** It models South Asian fighter kites, the thread (*dor*) that flies them, the wind, and what happens when two lines cross in a *paicha* (kite fight).

It runs in the browser on a 2D canvas, with no build step, no dependencies and no backend. It is a physics sandbox first and a game second. It has one player and a computer rival, with no networking.

## Run it

Open `index.html` in a browser. To serve it locally instead:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>. Because everything is static, it also works on GitHub Pages from the repository root. The page loads its fonts from Google Fonts and falls back to system fonts when offline.

## Controls

| Key | Action |
|---|---|
| Space | Tunka: a short, sharp pull |
| ▼ or S | Khich: pull line in |
| ▲ or W | Dheel: give line |
| ◀ ▶ or A D | Turn the kite. A long press carries it over into a dive |
| K | Kumeri: a full spin |
| R | Launch again |
| P | Pause |

On a phone, use the on-screen buttons.

**To make a wal:** choose "Paicha: rival ahead" and hold ▶ for about three seconds, until your kite dives past the rival. Let go, and as it comes home the two lines wind together. Then use khich.

## How the simulation works

The physics runs in 3D and is drawn in 2D, because one line has to be able to pass over or under the other. It advances in steps of about one millisecond.

- **Kite:** a flat plate that feels lift, drag and weight. Its area and balance point are worked out from its outline, paper, bamboo, tail and any added weight.
- **Dor:** 24 linked segments with weight, stretch and wind drag. They can pull but not push, so the line sags (*lamakna*) and can go slack.
- **Tunka:** pulling adds to the wind the kite feels. No rule says a tunka lifts the kite. It comes out of the forces, which is why it matters in light wind and hardly at all in strong wind.
- **Kunni (bridle):** the kite settles at the angle where the centre of wind pressure lines up with the knot. Moving the knot changes that angle.
- **Spin:** tension bends the bow (*kaman*), and the bend keeps the kite straight. A slack line lets it flatten and turn.
- **Ghar:** the line straight downwind of the flyer, which the kite drifts back to.
- **Wal:** the game tracks how far the two lines have turned around each other. A full loop around the rival counts as one wal.
- **Cutting:** wear grows with pressure, rubbing speed and the sharpness of the coating (*manjha*). A moving line spreads the wear along its length, while a still line is sawn in one place.

### Some measurements

`npm run measure` prints these for the default size of each kite, on 9 taar dor:

| Kite | Full kumeri at 16 km/h | Steady pull at 18 km/h |
|---|---|---|
| Lakhnau-kat | 0.5 s | 5.6 N |
| Patang | 0.8 s | 8.2 N |
| Machar | 0.9 s | 3.7 N |
| Pari | 1.1 s | 5.2 N |
| Gudda | 1.4 s | 8.8 N |

These describe the model. They are not measurements of real kites.

## What is not accurate yet

- Kite weights, bow stiffness, damping and the wear rate are estimates tuned by feel, not measured.
- The turn keys and the kumeri button are game controls. A real flyer steers by timing the pull and release.
- A crossing is handled as a single contact point, even when the lines are wound around each other.
- *Chattar* (catching the rival close to the bridle) can happen but is not tuned. Two or more wals are barely tested.
- Kites are drawn about eleven times life size so that they can be seen.

## Project layout

| Path | What it holds |
|---|---|
| `index.html` | Drawing, controls, the rival's tactics and the settings panel |
| `sim.js` | The physics, with no browser code, so it also runs in Node |
| `tests/` | Checks on the physical behaviour described above |
| `tools/` | Shared set-ups and the measuring script |

With Node 18 or later:

```sh
npm test
npm run measure
```

## Glossary

| Term | Meaning |
|---|---|
| Patang, gudda, pari, machar, lakhnau-kat | Kite types, each with its own shape and handling |
| Githi, tawa | Traditional size measures for the patang and the gudda |
| Dor | The flying line |
| Taar | A strand of the dor. More taar is stronger and heavier |
| Manjha | The abrasive coating on the dor |
| Kunni | The bridle that ties the dor to the kite |
| Paicha | A duel between two crossed lines |
| Wal (ول) | One full wind of the two lines around each other |
| Bo kata! | The shout when a rival's line is cut |

## Safety

This is only a simulation. Real abrasive line can seriously injure people and birds, and kite flying is restricted by law in some places. Check your local rules.
