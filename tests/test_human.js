(async () => {
  const out = [], log = (...a) => out.push(a.join(' ')), errs = [];
  window.addEventListener('error', e => errs.push(e.message));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = window.__t, L = 60, PI = Math.PI;
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; log('FAIL:', m); } };
  await sleep(300);
  const HU = T.HU;
  ok(HU.TL.length === 9, 'nine tilings, got ' + HU.TL.length);

  // every tiling: no overlaps, no gaps, in a window well inside the generated patch
  for (const tl of HU.TL) {
    const tiles = HU.gen(tl, [-14 * L, 14 * L, -14 * L, 14 * L], 0, 0, 0);
    const shapes = tiles.map(t => HU.toShape(t, '#fff'));
    const near = shapes.filter(s => Math.abs(s.x) < 9 * L && Math.abs(s.y) < 9 * L);
    let ov = 0;
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) if (T.overlaps(near[i], near[j])) ov++;
    ok(ov === 0, tl.id + ': ' + ov + ' overlapping tile pairs');
    let gaps = 0, dbl = 0, N = 1500, seed = 12345;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let n = 0; n < N; n++) {
      const x = (rnd() - 0.5) * 7 * L, y = (rnd() - 0.5) * 7 * L;
      let c = 0; for (const s of shapes) if (Math.abs(s.x - x) < 2.2 * L && Math.abs(s.y - y) < 2.2 * L && T.inside(s, x, y)) c++;
      if (c === 0) gaps++; else if (c > 1) dbl++;
    }
    ok(gaps <= N * 0.01, tl.id + ': ' + gaps + ' of ' + N + ' sample points fall in a gap');
    ok(dbl <= N * 0.01, tl.id + ': ' + dbl + ' of ' + N + ' sample points are covered twice');
    const sc = HU.symChoices(tl);
    ok(sc.length > 0, tl.id + ': has a mirror-symmetric placement (' + sc.length + ')');
    log(tl.id.padEnd(10), 'tiles', tiles.length, 'overlaps', ov, 'gaps', gaps, 'double', dbl, 'sym placements', sc.length);
  }

  // humanoids
  let asym = 0, tooSmall = 0, anyOverlap = 0;
  const kinds = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const h = HU.make(seed), sh = h.shapes;
    let ov = 0;
    for (let i = 0; i < sh.length; i++) for (let j = i + 1; j < sh.length; j++) if (T.overlaps(sh[i], sh[j])) ov++;
    if (ov) { anyOverlap++; log('seed', seed, 'overlaps', ov); }
    if (sh.length < 60) tooSmall++;
    for (const k of Object.keys(h.counts)) if (!(h.counts[k] >= 2)) { tooSmall++; log('seed', seed, 'part', k, 'has', h.counts[k], 'tiles', JSON.stringify(h.names)); }
    // left and right halves mirror each other
    const has = (x, y, k, rot) => sh.some(o => o.k === k && Math.abs(o.x - x) < 0.6 && Math.abs(o.y - y) < 0.6);
    let miss = 0; for (const s of sh) if (!has(-s.x, s.y, s.k)) miss++;
    if (miss > sh.length * 0.03) { asym++; log('seed', seed, 'not mirror symmetric: ', miss, 'of', sh.length, JSON.stringify(h.counts), JSON.stringify(h.names)); for (const q of sh) if (!has(-q.x, q.y, q.k)) log('  missing mirror of', q.k, (q.x / L).toFixed(2), (q.y / L).toFixed(2), q.color); }
    const xs = sh.map(s => s.x), ys = sh.map(s => s.y);
    const w = Math.max(...xs) - Math.min(...xs), hgt = Math.max(...ys) - Math.min(...ys);
    ok(hgt > w * 0.6 && hgt < w * 3, 'seed ' + seed + ' plausible proportions ' + (hgt / w).toFixed(2));
    for (const s of sh) kinds.add(s.k);
    ok(new Set(sh.map(s => s.color)).size >= 4, 'seed ' + seed + ' uses at least four colours');
  }
  ok(anyOverlap === 0, anyOverlap + ' humanoids have overlapping tiles');
  ok(tooSmall === 0, tooSmall + ' humanoids or parts are too small');
  ok(asym === 0, asym + ' humanoids are not left-right symmetric');
  log('kinds used', [...kinds].sort().join(' '));

  // the button
  T.shapes.length = 0; T.sel.clear();
  document.getElementById('b-human').click(); await sleep(50);
  ok(T.shapes.length > 60, 'button builds a humanoid, ' + T.shapes.length + ' shapes');
  const n1 = T.shapes.length;
  document.getElementById('b-undo').click(); await sleep(20);
  ok(T.shapes.length !== n1, 'undo removes it');
  document.getElementById('b-redo').click(); await sleep(20);
  ok(T.shapes.length === n1, 'redo brings it back');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' })); await sleep(50);
  ok(T.shapes.length > 60, 'the H key makes another');
  const st = JSON.parse(localStorage.getItem('polygon-pattern-maker:v1'));
  ok(st.shapes.length === T.shapes.length, 'saved');
  ok(document.getElementById('note').textContent.includes('Head '), 'note names the patterns: ' + document.getElementById('note').textContent);
  ok(errs.length === 0, 'no errors: ' + errs.join('|'));
  log('PASS', pass, 'FAIL', fail);
  document.getElementById('testout').textContent = out.join('\n');
})();
