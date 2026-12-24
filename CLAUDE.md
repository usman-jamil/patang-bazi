# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A browser simulation of South Asian fighter kites: the kite, its line (*dor*), the wind, and line fights (*paicha*). It is a physics sandbox first and a game second. Plain JavaScript and a 2D canvas, with no build step, no dependencies and no backend. The README explains the physics and has a glossary of the Urdu terms used as identifiers throughout the code.

## Commands

```sh
npm test                                                  # all tests (Node >= 18, built-in runner)
node --test --test-name-pattern="wal" tests/physics.test.js   # one test, by name
npm run measure                                           # print kumeri times, pull, sag and bridle angles
python3 -m http.server 8000                               # serve the game (opening index.html directly also works)
```

There is no linter or formatter.

## Architecture

- `sim.js`: all the physics, with no browser code. It is loaded as a classic `<script>` and also `require`d by Node.
- `index.html`: everything else in one file: styles, markup, rival tactics, drawing, controls and the settings panel.
- `tools/helpers.js`: `single()`, `duel()` and `run()` set-ups shared by the tests and `tools/measure.js`.

**How `sim.js` reaches its users.** In the browser, its top-level declarations are globals, and `index.html` uses some that are not exported (`ROOF`, `mulberry`). In Node, only the names in the `module.exports` line at the bottom are visible, so add anything a test needs there. The page's script is wrapped in a block `{ ... }` so that its short names (`W`, `P`, `F`, `w`, `h`) do not collide with those globals. Do not convert `sim.js` to an ES module: that would break opening `index.html` from disk.

**Step loop.** `World.step(1/60)` updates the wind, each flyer's `hands()` (reel and tunka) and `pilot()` (steering target), and `Paicha.wind()` (twist and wal count). It then runs about 17 substeps of roughly 1 ms, each calling `Paicha.step()` (contact forces, wear, cutting) *before* `Flyer.step()`, because contact forces accumulate in `f[]`, which `Flyer.step()` consumes and clears. The page calls `logic(1/60)` from a fixed-step accumulator, separate from drawing.

**Main classes**

- `Flyer`: one person, line and kite. The line is `NSEG` (24) segments; `p[0]` is the hand and `p[NSEG]` is the kite. Tension is a direct tridiagonal solve in which segments can only pull. `aero()` handles the kite's forces, pitch (`beta`) and yaw (`psi`).
- `Paicha(a, b)`: the crossing of two lines. `a` is the player and `b` the rival. `tw` is accumulated twist, `hook` means the lines are wound together, `wal` is the count, and `winner` is `'a'`, `'b'` or `'both'`.
- `WalPilot`: autopilot that flies a wal. Used by the "Show me a wal" button, the Ustad rival and a test.

**Conventions**

- SI units. x = right, y = downwind, z = up, with the origin at the player's hand. The ground is at z = `-ROOF`, so displayed height is `z + ROOF`.
- `cut` is the index of the severed segment, and `-1` means intact. Test it with `cut < 0`, not truthiness.
- `pull`: `1` is khich (pull in), `-1` is dheel (give line). `dir`: `1` is right, `-1` is left.
- Kite outlines in `KITES` are the right half only, nose to tail, in half-widths, with the wing tips at y = 0 and y pointing toward the tail. Area and balance are derived from the outline, so changing a shape changes how it flies.
- `Wind` uses a fixed random seed, so simulation runs are repeatable. Keep `Math.random` out of `sim.js`; the page uses it only for visual effects.

## Changing the physics

- Behaviour should emerge from the forces. For example, nothing says "a tunka lifts the kite"; it follows from the added airspeed. Prefer fixing a force over scripting an outcome.
- The coefficients are tuned by feel and interact. After any change run both `npm test` and `npm run measure`, and compare the measurements with those from before.
- Tests check qualitative behaviour (which kite spins fastest, whether heavier dor sags more), not exact numbers. Follow that style.

Some values are kept in several places by hand, so update them together:

- Measured figures: the README table and `FACT` in `index.html`.
- Rival positions: `POS` in `index.html` and `POSITIONS` in `tools/helpers.js`.
- A new kite type: `KITES` in `sim.js`, its artwork in `paint()` and its `FACT` entry in `index.html`, plus the README table.

Settings persist in `localStorage` under `patang1` and are merged over the defaults in `cfg`, so renaming or removing an option can leave stale values in returning players' browsers.

The page has no automated tests. Check changes to `index.html` in a browser, including a narrow window, since the layout and camera change on small screens.
