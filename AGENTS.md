# AGENTS.md

Instructions for AI coding agents working in this repository. Humans: see [README.md](README.md) and [DESIGN.md](DESIGN.md).

## What this is

A single-file HTML tool (`index.html`) for clipping equal-sided shapes into patterns. No build step, no dependencies, no framework. It must keep working when opened from `file://`.

## Commands

- Run it: open `index.html` in a browser.
- Test everything: `bash tests/run.sh` (needs Node and Chrome or Chromium; set `CHROME=/path/to/chrome` if needed).
- Test one suite: `bash tests/run.sh main|kinds|migrate|human`. Each prints `PASS n FAIL m`. Every suite must end with `FAIL 0`.

Run the tests before every commit. Do not commit with a failing suite.

## Rules that must not break

1. **One side length.** Every straight edge is `L` (60 world units) long, or a whole multiple of `L` that `finish()` splits into unit connectors. Two edges join only if their lengths match within `EPS` (0.75).
2. **Curved sides have no connector.** Nothing clips to a curve. Every shape needs at least one flat side. There is no circle on purpose.
3. **Overlap is tested on convex pieces.** `geom(shape).pieces` must be convex polygons that together fill the outline. A concave shape needs several pieces.
4. **Saved patterns keep loading.** Saves live in `localStorage` under `polygon-pattern-maker:v1`. If a kind is renamed or removed, handle it in `normalize()` so old saves migrate or drop cleanly. Never change the key without a migration.
5. **One undo step per gesture.** A drag, a paint stroke, a squeeze, a humanoid: each ends in a single `commit()`.
6. **Stay in one file.** Do not split `index.html` into modules or add a bundler. Keep the labelled sections (`/* ---------- name ---------- */`) in their order.
7. **No `alert`, `confirm` or `prompt`**, and no download links. The tool also runs inside the Claude artifact viewer, which blocks them. Use the in-page note pills and the image modal.

## Where things are

`DESIGN.md` has the full map. In short, inside `index.html`: constants, shape kinds (`KINDS`, `addKind`, `finish`, `fromCells`, `CATS`), state, geometry (`geom`, `shapesOverlap`), view, drawing, history and storage (`commit`, `normalize`), editing actions, abstract humanoids (`HU`), paint, snapping (`findSnaps`, `snapPositions`, `positionsFree`, `trySnap`), squeeze handles, pointer input, interface, start.

## Common changes

**Add a shape.**
1. Define it with `addKind(key, 'Name', () => ..., rot0)`, or add a lattice shape to `BLOCKS` or `HEXES`. Build outlines with `finish(pts, edgeDefs, parts)` or `fromCells(cells)`.
2. Add its key to the right entry of `CATS` so it shows in the bar.
3. Run `bash tests/run.sh kinds`. It discovers shapes from the bar and checks the pieces, the outward connector normals, edge-to-edge clipping and no overlaps.
4. Update the shape count and table in `DESIGN.md` and the shape count in the `claude:search` meta tag.

**Add a humanoid tiling.** Add an `mk(...)` entry to `TL` in the `HU` block: a lattice plus a motif of `[sides, x, y, angle of first corner in degrees, colour class]`. Run `bash tests/run.sh human`; it checks the tiling for gaps, overlaps and a mirror-symmetric placement with random sample points. Cell sizes above 2.7 side lengths are kept off the limbs.

**Change snapping.** Keep `positionsFree`. It is what stops a shape clipping onto an edge that is already used. `bash tests/run.sh main` has a test that fails if it is removed.

## Pitfalls already hit

- Connector normals come from the outline's winding (`finish`), not from the centroid, because the centroid of a concave shape can lie outside it.
- A square's first corner sits at 225 degrees, so a `rect` with corner angle `a` has `rot = a - 1.25 * Math.PI`. Regular polygons have corner 0 at angle `rot`.
- `fromCells` throws on a shape that touches itself at a single vertex, or has holes or several loops. Choose cell sets that avoid that.
- In headless Chrome `requestAnimationFrame` does not fire. Tests read state, not pixels. A screenshot of a fresh scene needs `draw()` called by hand first.
- The tests only simulate pointer events. Real mouse and touch use have not been tried by the test author, so say so in your summary instead of claiming it was checked.

## Style

- Plain JavaScript, `'use strict'`, 2-space indent, `const` by default, short comments that say why.
- Do not add dependencies. Do not add a framework.
- Keep the page's `<title>` and `claude:search` meta tag truthful when you change what the tool does.
- Prefer small commits with a message that says what changed and why.
