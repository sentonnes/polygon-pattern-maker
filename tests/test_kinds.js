(async () => {
  const out = [], log = (...a) => out.push(a.join(' ')), errs = [];
  window.addEventListener('error', e => errs.push(e.message));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = window.__t, L = 60;
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; log('FAIL:', m); } };
  const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
  await sleep(300);

  // collect every kind from every tab
  const keys = [];
  for (const t of document.querySelectorAll('.tab')) {
    t.click();
    for (const b of document.querySelectorAll('.shape')) keys.push(b.dataset.k);
  }
  log('kinds:', keys.length, 'tabs:', document.querySelectorAll('.tab').length);
  ok(keys.length >= 50, 'at least 50 shapes, got ' + keys.length);
  ok(new Set(keys).size === keys.length, 'no kind appears twice');
  const btnFor = k => {
    let b = document.querySelector('.shape[data-k="' + k + '"]');
    if (!b) for (const t of document.querySelectorAll('.tab')) { t.click(); b = document.querySelector('.shape[data-k="' + k + '"]'); if (b) break; }
    return b;
  };
  const clear = () => { T.shapes.length = 0; T.sel.clear(); };
  const sharesEdge = (a, b) => T.wconns(a).some(m => T.wconns(b).some(k => m.ends && k.ends && Math.hypot(m.x - k.x, m.y - k.y) < 0.05 && m.nx * k.nx + m.ny * k.ny < -0.999 && Math.abs(m.len - k.len) < 0.5));
  const lines = [];

  for (const k of keys) {
    clear(); btnFor(k).click(); await sleep(5);
    const s = T.shapes[T.shapes.length - 1];
    ok(s && s.k === k, k + ': added');
    const g = T.geom(s), A = area(g.pts), at = { k, x: 0, y: 0, rot: 0, h: s.h, a: s.a };
    // pieces fill the outline exactly, once
    const pa = g.pieces.reduce((t, p) => t + area(p.poly), 0);
    ok(Math.abs(pa - A) / A < 0.005, k + ': pieces area ' + pa.toFixed(0) + ' vs outline ' + A.toFixed(0));
    ok(g.pieces.every(p => { const cx = p.mx, cy = p.my; return T.inside(at, cx, cy); }), k + ': piece centres lie inside the outline');
    // every connector faces outward and is one side long
    ok(g.conns.length >= 1, k + ': has a connector');
    let outward = true, lens = new Set();
    for (const c of g.conns) {
      const nx = Math.cos(c.a), ny = Math.sin(c.a);
      if (T.inside(at, c.x + 3 * nx, c.y + 3 * ny) || !T.inside(at, c.x - 3 * nx, c.y - 3 * ny)) outward = false;
      lens.add(Math.round(c.len));
    }
    ok(outward, k + ': connector normals point outward');
    ok(Math.abs(g.conns[g.attach].len - L) < 0.75, k + ': attach connector is one side long');
    lines.push(k.padEnd(10) + ' pts ' + String(g.pts.length).padStart(3) + ' conns ' + String(g.conns.length).padStart(2) + ' lens ' + [...lens].join('/') + ' area ' + (A / (L * L)).toFixed(2) + ' L2');

    // adding it with a neighbour selected clips it on, edge to edge, with no overlap (a Pac needs a square's 90 degree corner)
    let clipped = false;
    for (const anchorKind of ['p6', 'rect']) {
      clear(); btnFor(anchorKind).click(); await sleep(5);
      const a = T.shapes[0]; T.sel.clear(); T.sel.add(a.id);
      btnFor(k).click(); await sleep(5);
      const n = T.shapes[T.shapes.length - 1];
      if (T.shapes.length === 2 && sharesEdge(a, n)) { clipped = true; ok(!T.overlaps(a, n), k + ': no overlap with the ' + anchorKind); break; }
    }
    ok(clipped, k + ': clips onto a neighbour edge-to-edge');
    if (k === 'pac') ok(clipped && T.shapes.length === 2 && T.shapes[0].k === 'rect', 'pac clips onto the square, not the hexagon');
  }

  // a connector split check: no connector longer than one side except by design
  const longest = Math.max(...keys.map(k => { clear(); btnFor(k).click(); return Math.max(...T.geom(T.shapes[0]).conns.map(c => c.len)); }));
  log('longest connector', longest.toFixed(1));

  // chain: every kind clipped onto the previous one in turn, nothing overlaps
  clear();
  btnFor(keys[0]).click(); await sleep(5);
  let placed = 1;
  for (let i = 1; i < keys.length; i++) {
    const prev = T.shapes[T.shapes.length - 1]; T.sel.clear(); T.sel.add(prev.id);
    const before = T.shapes.length; btnFor(keys[i]).click(); await sleep(3);
    if (T.shapes.length === before + 1) placed++;
  }
  let ov = 0; for (let i = 0; i < T.shapes.length; i++) for (let j = i + 1; j < T.shapes.length; j++) if (T.overlaps(T.shapes[i], T.shapes[j])) ov++;
  ok(placed === keys.length, 'chain placed all ' + keys.length + ', got ' + placed);
  ok(ov === 0, 'chain has no overlapping shapes, got ' + ov);

  ok(errs.length === 0, 'no errors: ' + errs.join('|'));
  log(lines.join('\n'));
  log('PASS', pass, 'FAIL', fail);
  document.getElementById('testout').textContent = out.join('\n');
})();
