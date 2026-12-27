# Changelog

Development history, written up from the conversation that built the tool. Versions were not tagged.

## 2026-12-27
- Added the MIT licence, `AGENTS.md`, `CLAUDE.md`, this changelog and a screenshot of generated humanoids.
- First push to GitHub, with `README.md`, `DESIGN.md` and the browser tests.

## 2026-12-20: abstract humanoids
- Humanoid button (and the H key): head, torso, arms and legs are each a patch of a different tiling.
- Nine edge-to-edge tilings, including the 3.12.12 and 4.6.12 tilings.
- Head and torso are mirror symmetric. Arms and legs are exact mirror pairs.
- Tiles that would overlap an earlier part are dropped, so a figure never overlaps itself.

## 2026-12-19: 55 shapes
- Shapes grouped into five tabs: Regular, Angled, Blocks, Hexes, Curved.
- New regular polygons (heptagon, nonagon), angled shapes (trapezoid, slant, big triangle, right triangle, 30-60-90, needle, house, sphinx), 17 polyomino blocks, 7 polyhexes and a star, and more curved shapes (half disc, Pac, capsule, drop, elbow, rainbow, 120 degree slice, wedge).
- A straight side two units long now gives two connectors.
- The shape builder `fromCells` makes blocks and hexes from unit cells.

## Earlier in the build
- **Drag from the bar:** drag a shape button onto the canvas to create it there.
- **Plus:** a square enlarged three times with a circle cut from each corner. The circle shape was removed because every shape needs a flat side.
- **Experimental shapes:** squeezable square (0.06 to 4 side lengths) and rhombus (20 to 160 degrees); semicircle, quarter, slice and arch with connectors only on their flat sides.
- **Paint mode:** pick a colour, then paint shapes. Alt-click is an eyedropper.
- **Gestures:** double-click copies a shape, double-right-click deletes it.
- **Snapping:** it no longer snaps onto an edge or vertex that is already in use.
- **First version:** regular polygons with equal sides, snapping with rotation, select and rotate, PNG export, clear, a colour palette and autosave. Saves from this version still load.
