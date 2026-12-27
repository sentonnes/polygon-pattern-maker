// Builds a test copy of ../index.html with a test hook and one test script injected.
// usage: node make_test.js <main|kinds|migrate|human> <output-dir>
const fs = require('fs'), path = require('path');
const mode = process.argv[2] || 'main', outDir = process.argv[3] || path.join(require('os').tmpdir(), 'polygon-pattern-maker-tests');
const scripts = { main: 'test_body.js', kinds: 'test_kinds.js', migrate: 'test_migrate.js', human: 'test_human.js' };
if (!scripts[mode]) throw new Error('unknown mode ' + mode);
let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// the hook exposes internals to the test script; nothing in index.html knows about it
const hook = "window.__t={get view(){return view},get shapes(){return shapes},get sel(){return sel},get hist(){return hist},get painting(){return painting},get brush(){return brush},wpoly,wconns,geom,overlaps:shapesOverlap,inside,get HU(){return HU},buildHumanoid,newHumanoid};";
const marker = "'use strict';\n\n/* ---------- constants";
if (!html.includes(marker)) throw new Error('marker not found in index.html');
html = html.replace(marker, "'use strict';\n" + hook + "\n\n/* ---------- constants");
let pre = '<script>try{localStorage.clear()}catch(e){}</script>';
if (mode === 'migrate') {
  // a save written by the first version: hexagon plus six squares, regular polygons stored as n
  const L = 60, TAU = Math.PI * 2, shapes = [];
  const hexRot = Math.PI / 2 - Math.PI / 6, aHex = L / (2 * Math.tan(Math.PI / 6));
  shapes.push({ id: 1, n: 6, x: 0, y: 0, rot: hexRot, color: '#4ecdc4' });
  for (let j = 0; j < 6; j++) {
    const t = hexRot + TAU * (j + 0.5) / 6, d = aHex + L / 2;
    shapes.push({ id: 2 + j, n: 4, x: d * Math.cos(t), y: d * Math.sin(t), rot: t + Math.PI - Math.PI / 4, color: '#f2c14e' });
  }
  shapes.push({ id: 99, k: 'circle', x: 500, y: 500, rot: 0, color: '#00798c' });   // a v2 save that used the removed circle
  pre = '<script>localStorage.setItem("polygon-pattern-maker:v1", ' + JSON.stringify(JSON.stringify({ shapes, nextId: 8 })) + ');</script>';
}
html = html.replace('<script>\n(() => {', pre + '<script>\n(() => {');
const test = fs.readFileSync(path.join(__dirname, scripts[mode]), 'utf8');
html = html.replace('</body>', '<pre id="testout"></pre><script>' + test + '</script></body>');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'test_' + mode + '.html'), html);
