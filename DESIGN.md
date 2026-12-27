# Polygon pattern maker: design

A single-file HTML tool for building tilings and patterns. You add shapes to a canvas and clip them edge to edge. Every shape has the same side length, so any flat edge can meet any other flat edge of the same length.

This document describes how it works and why it was built that way. It matches `index.html` at the time of writing (about 1,300 lines).

## 1. Goals and constraints

- **One file.** `index.html` holds markup, CSS and script. No build step, no dependencies, works offline, opens from `file://`.
- **PC first, phone fine.** Mouse and touch go through the same Pointer Events code. A pinch zooms. The layout works at 400 px wide.
- **Equal sides.** The whole model rests on one rule: every straight edge is `L` long (60 world units). Regular polygons, polyominoes, polyhexes and curved shapes with flat sides all connect to one another.
- **Direct manipulation.** Drag to move, snap to clip, double-click to copy, double-right-click to delete. Everything is undoable.
- **Nothing is lost.** The pattern is saved to `localStorage` after every change, and older saves are migrated on load.

## 2. The core rule: connectors

Each shape is an **outline** (a polygon; arcs are sampled into short segments) plus a list of **connectors**.

A connector is a straight edge: its midpoint, the angle of its outward normal, its length and its two end points. Two connectors can join only when:

1. their lengths match within `EPS` (0.75 world units), and
2. their normals face each other (a snap rotates the dragged shape until they are exactly opposite).

Curved sides have no connector, so nothing clips to them. That is deliberate: it gives the "curved shapes that have only certain connection points" behaviour.

A straight side that is a whole number of `L` long (the hypotenuse of a 30-60-90 triangle, the legs of the needle triangle) is split into one connector per unit, so it can mate with several unit edges.

## 3. Architecture

`index.html` is organised into labelled sections, in this order:

| Section | Contents |
| --- | --- |
| constants | `L`, `EPS`, `STEP` (15° rotate), palette, squeeze limits, storage key |
| shape kinds | `KINDS` table, outline builders, `finish()`, lattice shapes, curved shapes, `CATS` (dock tabs) |
| state | `shapes`, `sel`, `view`, history arrays |
| geometry | `geom()` cache, world transforms, overlap tests, hit tests |
| view | world/screen transform, zoom, fit |
| drawing | canvas rendering, overlays, handles, brush ring |
| history and storage | `commit`, `undo`, `redo`, `normalize` (save migration) |
| editing actions | add shape, duplicate, delete, rotate, the starter example |
| abstract humanoids | tiling library, mirror search, body-part generator |
| paint | paint mode and the swatch bar |
| picking and snapping | `findSnaps`, `snapPositions`, `positionsFree`, `trySnap` |
| squeeze handles | handles for the square and rhombus |
| pointer input | mouse, touch, pinch, wheel, drag from the dock |
| interface | toolbar, dock, note pills, image export, keyboard |
| start | theme, first load, restore saved pattern |

Data flow for any edit: pointer event, then mutate `shapes`, then `commit()`, which pushes a JSON snapshot onto the history, saves to `localStorage` and calls `refresh()` (status text, button states, `invalidate()`). Drawing is on demand: `invalidate()` schedules one `requestAnimationFrame`, and `draw()` repaints the whole scene.

## 4. Data model

A shape is plain JSON:

```json
{ "id": 12, "k": "p6", "x": 120.5, "y": -40, "rot": 0.5236, "color": "#4ecdc4" }
```

- `k` is the kind key (`p3`, `rect`, `p6`, `n_l`, `plus`, ...).
- `x`, `y` is the **centroid** in world units. `rot` is radians. The outline is stored centred on its centroid, so rotating is a plain rotation about `(x, y)`.
- `h` exists only on `rect` (the squeezed height). `a` exists only on `rhomb` (the angle).
- Saved state is `{ shapes, nextId }` under the key `polygon-pattern-maker:v1`.

`normalize()` runs on every load and on every undo:

- Version 1 saves stored regular polygons as `n`. A square (`n: 4`) becomes `rect` with `rot - π/4`. Other polygons become `p<n>`.
- Unknown kinds are dropped. The circle was removed in version 4, and a saved circle is dropped with a note.

History is a list of up to 150 JSON snapshots with an index. A drag, a paint stroke or a squeeze is one step.

## 5. Geometry engine

`geom(shape)` returns, and caches by kind and parameters:

```
{ pts, pieces, conns, R, attach }
```

- `pts`: the outline, centred on its centroid.
- `pieces`: convex polygons that together fill the outline. Convex shapes have one piece. Concave shapes (L, plus, star, Pac) list several. Each piece carries a bounding circle for a cheap prefilter.
- `conns`: the connectors, with outward normals computed from the outline's winding, so they are correct on concave shapes too.
- `R`: the outline's bounding radius.
- `attach`: index of the connector a new shape is attached by when you click a shape button with something selected.

**Overlap** is a separating-axis test between every pair of pieces, with tolerance `EPS`, so shapes that merely touch do not count as overlapping. A circle prefilter on `R` skips distant pairs.

**Builders** (`finish(pts, edgeDefs, parts)` is the common tail):

- `regular(n)` for the pentagon and up (the triangle and the other regular polygons use it too; the square is a separate `rect` kind so it can be squeezed).
- `fromCells(cells)` builds a shape from unit cells on a square, triangle or hex lattice. It keeps every cell edge that is not shared, chains them into the outline, and uses the cells as the convex pieces. This one function makes all the polyomino, polyhex and "sphinx" shapes. Every outline edge is one side long, so every edge is a connector.
- `sector(θ)`, `band(θ)`, capsule, drop, arch, plus: arcs sampled to `SEG` (48) segments per full circle. Reflex sectors are cut into pieces of at most 90° so each piece is convex.

## 6. Shape catalogue (55)

| Tab | Shapes |
| --- | --- |
| Regular (9) | triangle, square, pentagon, hexagon, heptagon, octagon, nonagon, decagon, 12-gon |
| Angled (9) | rhombus, trapezoid, slant, big triangle, right triangle, 30-60-90, needle, house, sphinx |
| Blocks (17) | domino, bar 3, corner, bar 4, block, T, S, Z, L, J, cross, U, V, W, P, F, stairs |
| Hexes (7) | dihex, trihex, bent 3, triad, rhomb 4, flower, six-point star |
| Curved (13) | semicircle, quarter, slice, 120° slice, wedge, half disc, Pac, capsule, drop, arch, elbow, rainbow, plus |

Two shapes are **squeezable**: the square (drag the handles, 0.06 L to 4 L tall, magnets at 0.25, 0.5, 0.75, 1, 1.5, 2 and 3 L) and the rhombus (20° to 160°, magnets at 30, 45, 60, 90, 120, 135 and 150°). All sides of the rhombus stay `L`. The square keeps two sides `L` and squeezes the other two.

The circle was removed on purpose: every shape must have at least one flat side to connect by.

## 7. Snapping

While a shape or a group is dragged, `findSnaps` looks for pairs (dragged connector, target connector):

- within a distance of `min(0.55 L, 38 / zoom)` (so the capture zone is steady on screen),
- with matching lengths,
- facing opposite ways (candidates whose normals point the same way are discarded, as the shape would have to flip over),
- sorted by distance, at most 16 kept.

For each candidate, `snapPositions` rotates and translates the **whole dragged group** about the primary shape so the two edges coincide. `positionsFree` then rejects the candidate if any dragged shape would overlap a shape that is not being dragged. This is what stops a shape snapping onto an edge or vertex that is already in use: an occupied edge no longer attracts anything, and the next candidate is tried.

Holding **Alt** skips snapping for that move. The **Snap** toggle (S) turns it off entirely. A snapped target edge is highlighted while dragging.

## 8. Interaction reference

| Action | Result |
| --- | --- |
| Click shape in the bar | adds it; with a shape selected, clips it to a free edge of that shape |
| Drag shape out of the bar | creates it under the pointer once over the canvas, snaps like any drag; Esc or dropping outside cancels |
| Click a shape | selects it; Shift or Multi mode adds to the selection |
| Drag a shape | moves it; a multi-selection moves as one rigid group |
| Double-click a shape (within 380 ms) | copies it and carries the copy; if not moved, the copy is offset by 0.6 L |
| Double-right-click (within 420 ms) | deletes; the first click shows a dashed red outline |
| Drag empty space / middle-drag | pans; a plain click on empty space clears the selection |
| Wheel, pinch | zoom about the pointer (0.12x to 4x) |
| Round handles on a selected square or rhombus | squeeze it |
| Colour swatch with nothing selected | turns Paint mode on |
| Colour swatch with a selection | recolours the selection |

Keys: Ctrl+Z / Ctrl+Y undo and redo, Ctrl+A select all, Delete or Backspace delete, Q/E or [ ] rotate 15°, D duplicate, F fit, M multi-select, S snap, P paint, V or Esc leave paint, Esc clear selection, H new humanoid.

**Paint mode:** click or drag across shapes to colour them; one stroke is one undo step. Alt-click picks a colour from a shape (eyedropper). A ring follows the cursor.

**Export image:** renders the pattern to a PNG on a white background and shows it in a modal. The sandbox of the Claude artifact viewer blocks downloads, so the modal asks you to right-click or press and hold the image to save it. In your own hosting you may prefer a download link.

## 9. Abstract humanoids

The **Humanoid** button (or H) builds a figure whose head, torso, arms and legs are each a patch of a different edge-to-edge tiling.

**Tilings.** Nine are defined as a lattice plus a motif (the tiles in one lattice cell):

| Id | Vertex configuration |
| --- | --- |
| squares | 4.4.4.4 |
| triangles | 3.3.3.3.3.3 |
| hexagons | 6.6.6 |
| kagome | 3.6.3.6 |
| rhombi | 3.4.6.4 |
| elongated | 3.3.3.4.4 |
| octsq | 4.8.8 |
| dodecatri | 3.12.12 |
| great | 4.6.12 |

A motif entry is `[sides, x, y, angle of first corner, colour class]`. The colour class picks one of three colours from the part's palette, so each tiling shows its own structure. Squares use a checkerboard and hexagons a proper three-colouring.

**Symmetry.** Head and torso are mirror symmetric about a vertical line. `symChoices(tiling)` searches rotations in 15° steps and candidate x positions (the x of every tile centre and every vertex) for placements where the tiling really has a vertical mirror line, then caches them. Arms and legs are built on the right and mirrored exactly (x becomes -x, a corner angle `a` becomes `π - a`).

**Body plan.** Each press picks a seeded random plan, in side lengths:

- torso: trapezoid, box or hourglass polygon, about 7 to 9 tall;
- head: ellipse, diamond, box or hexagon region above a neck gap;
- arms: a tapering strip from the shoulder at one of six angles (hanging to raised);
- legs: a tapering strip from the hip at one of four stances.

Four different tilings are chosen. The limbs only get tilings with small cells (the 12-gon tilings suit the head and torso). Four palettes of three colours are picked from a curated list.

**Cut-out and overlap rule.** For each part the generator tries 24 shifts of the tiling, keeps the one with the most tiles whose centre falls inside the part's region, then places the tiles in order: torso, head, legs, arms. A tile that would overlap anything already placed is dropped. A mirrored limb pair is placed or dropped together, which keeps the figure symmetric. The result never overlaps itself, and it can have small gaps where a big tile was dropped.

The seed is a 32-bit integer with a small PRNG, so `HU.make(seed)` is reproducible. The button uses a random seed each press and undo restores the previous pattern.

## 10. Rendering

- One `<canvas>`. Size follows its container, scaled by `devicePixelRatio`.
- View transform: `screen = world * s + offset`. The dotted background grid is drawn in screen space so it stays crisp.
- Shapes are filled paths with a dark stroke. Overlapping shapes get a red tint and a red outline. Selected shapes get an accent outline. Handles and the snap highlight are drawn last.
- Colours for the grid, accent and error come from CSS custom properties, read again on theme change. Light and dark themes follow `prefers-color-scheme`, or a `data-theme` attribute on the root element.
- The dock icons are inline SVG built from the same outlines, scaled to fit a 26 px box.

## 11. Tests

Browser tests live in `tests/`. `tests/make_test.js` copies `index.html` with a tiny hook that exposes internals as `window.__t` and appends one test script. `tests/run.sh` runs each build in headless Chrome with a virtual time budget and reads the result from the page.

| Suite | Checks |
| --- | --- |
| `main` | starter pattern, chains of shapes around a hexagon, drag snap with rotation, refusal of used edges, Alt to skip snap, rigid group drags, curved shapes and the plus, squeeze handles, paint mode, double-click copy and double-right-click delete, drag from the bar, zoom, pinch, PNG export, persistence |
| `kinds` | all 55 shapes: pieces fill the outline exactly, connector normals face outward, the attach edge is one side long, each shape clips to a neighbour edge to edge without overlap, a chain of every kind has no overlaps |
| `migrate` | a version 1 save loads with its squares still glued to the hexagon and a saved circle is dropped with a note |
| `human` | each of the 9 tilings has no overlapping tiles and no gaps (checked with random sample points), each has a mirror-symmetric placement, 40 seeded humanoids have no overlaps, are left-right symmetric and use at least four colours, plus the button, undo and redo, the H key and saving |

Things to know:

- In this headless mode `requestAnimationFrame` does not fire, so tests read state, not pixels. A screenshot needs a manual `draw()` call first.
- Tests use simulated pointer events. The app has not been exercised with a real mouse or touchscreen by the author of these tests.

Run with `bash tests/run.sh` (set `CHROME` if Chrome or Chromium is not on your PATH).

## 12. Decisions and rejected ideas

- **Why equal sides:** it removes edge-matching logic. Any flat edge fits any other, so shapes from different families combine freely.
- **Why connectors are straight only:** curved edges would need a profile match (a bulge fitting a dent). That is possible but a different feature (see the roadmap).
- **Why a shared `fromCells`:** polyominoes, polyhexes and the sphinx all reduce to unions of unit cells. One routine gives correct outlines, connectors and convex pieces, instead of hand-typed coordinates for 30 shapes.
- **Why pieces for overlap:** a separating-axis test only works on convex shapes. Splitting concave shapes into convex pieces keeps one simple test.
- **Why refuse used edges:** snapping onto an occupied edge produced overlapping shapes. Testing the final position removes the case entirely.
- **Why a dock tab bar:** 55 shapes in one row was unusable on a phone.

## 13. Roadmap ideas

- Curved edges that mate: add a connector type with a profile (bulge or dent, radius), matched like lengths are now.
- Notched shapes: a real star and other concave outlines beyond the lattice shapes.
- A shape builder: draw your own outline from unit edges.
- Humanoid controls: lock one part's tiling and re-roll the rest, or choose each part's tiling and palette.
- SVG export, and a real download link for hosts that allow downloads.
- Saved patterns: more than one slot, and import/export of the JSON.

## 14. Further reading

- [Euclidean tilings by convex regular polygons](https://en.wikipedia.org/wiki/Euclidean_tilings_by_convex_regular_polygons)
- [Polyomino](https://en.wikipedia.org/wiki/Polyomino) and [polyhex](https://en.wikipedia.org/wiki/Polyhex_(mathematics))
- [Separating axis theorem](https://en.wikipedia.org/wiki/Hyperplane_separation_theorem)
- [Pointer Events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)
