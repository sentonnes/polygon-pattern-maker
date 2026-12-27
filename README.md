# Polygon pattern maker

Add shapes to a canvas and clip them together edge to edge to make patterns and tilings. Every shape has the same side length, so any flat edge fits any other.

Open `index.html` in a browser. There is nothing to install or build.

![Eight generated humanoids](docs/humanoids.png)

## What it does

- 55 shapes in five tabs: regular polygons, angled shapes, polyomino blocks, hexagon clusters, and curved shapes.
- Snapping: drag a shape near an edge and it rotates and clips on. It will not snap onto an edge that is already in use.
- Squeezable square and rhombus, with handles.
- Paint mode: pick a colour, then paint shapes.
- A **Humanoid** button that builds an abstract figure whose head, torso, arms and legs are each a different tiling.
- Undo and redo, multi-select, rotate by 15 degrees, zoom and pan, PNG export, autosave in the browser.

## Controls

| Action | How |
| --- | --- |
| Add a shape | click it in the bar, or drag it onto the canvas |
| Clip to the selected shape | select a shape, then click one in the bar |
| Copy | double-click a shape |
| Delete | double-right-click a shape, or Delete |
| Rotate | Q and E, or the rotate buttons |
| Skip snapping once | hold Alt while dragging |
| Paint | click a colour with nothing selected |
| New humanoid | H, or the Humanoid button |

Full list of gestures and keys: see [DESIGN.md](DESIGN.md#8-interaction-reference).

## Tests

Needs Node and Chrome or Chromium.

```
bash tests/run.sh          # all four suites
bash tests/run.sh kinds    # one suite: main, kinds, migrate or human
```

Set `CHROME=/path/to/chrome` if it is not on your PATH.

## Design

[DESIGN.md](DESIGN.md) describes the data model, geometry engine, snapping, the humanoid generator and the tests.

## Working with AI agents

[AGENTS.md](AGENTS.md) holds the rules and commands for coding agents. `CLAUDE.md` imports it.

## Licence

[MIT](LICENSE).
