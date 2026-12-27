(async () => {
  const out = [];
  const log = (...a) => out.push(a.join(' '));
  const errs = [];
  window.addEventListener('error', e => errs.push(e.message));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);
  const T = window.__t;
  const cv = $('cv');
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; log('FAIL:', m); } };
  const store = () => JSON.parse(localStorage.getItem('polygon-pattern-maker:v1'));
  const L = 60, TAU = Math.PI * 2;

  // independent separating-axis overlap, tolerance 1.0
  function overlap(A, B) {
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length]; let nx = q[1] - p[1], ny = p[0] - q[0]; const l = Math.hypot(nx, ny); if (l < 1e-9) continue; nx /= l; ny /= l;
      const pr = V => { let a = 1e9, b = -1e9; for (const v of V) { const d = v[0] * nx + v[1] * ny; a = Math.min(a, d); b = Math.max(b, d); } return [a, b]; };
      const [a0, a1] = pr(A), [b0, b1] = pr(B);
      if (Math.min(a1, b1) - Math.max(a0, b0) <= 1.0) return false;
    }
    return true;
  }
  const countOverlaps = list => { let c = 0; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (overlap(T.wpoly(list[i]), T.wpoly(list[j]))) c++; return c; };
  const sharesEdge = (a, b) => T.wconns(a).some(m => T.wconns(b).some(k => m.ends && k.ends && Math.hypot(m.x - k.x, m.y - k.y) < 0.05 && m.nx * k.nx + m.ny * k.ny < -0.999 && Math.abs(m.len - k.len) < 0.5));
  const portTouch = (a, b) => T.wconns(a).some(m => T.wconns(b).some(k => (m.len === 0 || k.len === 0) && Math.hypot(m.x - k.x, m.y - k.y) < 0.05 && m.nx * k.nx + m.ny * k.ny < -0.999));
  const rect = () => cv.getBoundingClientRect();
  const scr = w => { const v = T.view, r = rect(); return [w[0] * v.s + v.ox + r.left, w[1] * v.s + v.oy + r.top]; };
  const fire = (type, [x, y], id = 1, extra = {}) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, ...extra }));
  async function dragTo(fromW, toW, extra = {}) {
    const a = scr(fromW), b = scr(toW);
    fire('pointerdown', a, 1, extra);
    for (let i = 1; i <= 8; i++) { fire('pointermove', [a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8], 1, extra); await sleep(5); }
    fire('pointerup', b, 1, extra);
    await sleep(30);
  }
  const clickAt = (w, extra = {}) => { fire('pointerdown', scr(w), 1, extra); fire('pointerup', scr(w), 1, extra); };
  const emptyClick = () => { const r = rect(), p = [r.left + 3, r.top + r.height - 3]; fire('pointerdown', p); fire('pointerup', p); };
  const click = id => $(id).click();
  const btnFor = k => {
    let b = document.querySelector('.shape[data-k="' + k + '"]');
    if (!b) for (const t of document.querySelectorAll('.tab')) { t.click(); b = document.querySelector('.shape[data-k="' + k + '"]'); if (b) break; }
    return b;
  };
  const add = k => btnFor(k).click();
  const ofKind = k => T.shapes.filter(s => s.k === k);
  await sleep(300);

  // 1. starter
  ok(errs.length === 0, 'errors at start: ' + errs.join('|'));
  let st = store();
  ok(st && st.shapes.length === 13, 'starter has 13 shapes, got ' + (st && st.shapes.length));
  ok(countOverlaps(T.shapes) === 0, 'starter overlaps');
  ok(!$('status').textContent.includes('overlapping'), 'status flags overlap on starter');
  const hex = ofKind('p6')[0], sqs = ofKind('rect'), tris = ofKind('p3');
  ok(sqs.length === 6 && tris.length === 6 && hex, 'starter composition');
  ok(sqs.every(q => sharesEdge(hex, q)), 'squares glued to hexagon');
  ok(tris.every(t => sqs.filter(q => sharesEdge(t, q)).length === 2), 'each triangle touches two squares');
  // every regular polygon has side L
  for (const k of ['p3', 'p5', 'p6', 'p8', 'p10', 'p12']) {
    add(k); await sleep(2);
    const s = T.shapes[T.shapes.length - 1], P = T.wpoly(s);
    let good = true; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; if (Math.abs(Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) - L) > 1e-6) good = false; }
    ok(good && s.k === k, 'side length for ' + k);
  }
  log('starter ok');

  // 2. chain of triangles around a hexagon
  click('b-clear'); await sleep(30);
  ok(store().shapes.length === 0 && !$('empty').hidden, 'clear + empty state');
  add('p6'); await sleep(10);
  ok(T.shapes.length === 1 && T.sel.size === 1, 'hex added + selected');
  for (let i = 0; i < 6; i++) { add('p3'); await sleep(5); }
  ok(T.shapes.length === 7 && countOverlaps(T.shapes) === 0, 'hex + 6 triangles, no overlap');
  ok(ofKind('p3').every(t => sharesEdge(T.shapes.find(s => s.k === 'p6'), t)), 'triangles clipped to hex');
  ok(T.sel.size === 1 && T.shapes.find(s => T.sel.has(s.id)).k === 'p6', 'selection stays on anchor');
  add('p3'); await sleep(10);
  ok(T.shapes.length === 8 && countOverlaps(T.shapes) === 0, 'fallback placement is free: ' + countOverlaps(T.shapes));
  log('chain ok');

  // 3. drag snap with rotation
  click('b-clear'); await sleep(20);
  add('rect'); await sleep(5); emptyClick(); await sleep(10);
  ok(T.sel.size === 0, 'deselect by empty click');
  add('p3'); await sleep(5);
  ok(T.shapes.length === 2 && countOverlaps(T.shapes) === 0, 'second shape placed free');
  let sq = ofKind('rect')[0], tri = ofKind('p3')[0];
  click('b-rotr'); click('b-rotr'); await sleep(10);
  const sc = T.wconns(sq)[1], aTri = T.geom(tri).conns[0];
  const triApothem = Math.hypot(aTri.x, aTri.y);
  const goal = [sc.x + sc.nx * (triApothem + 9) + sc.ny * 6, sc.y + sc.ny * (triApothem + 9) - sc.nx * 6];
  await dragTo([tri.x, tri.y], goal);
  sq = ofKind('rect')[0]; tri = ofKind('p3')[0];
  ok(sharesEdge(sq, tri), 'triangle snapped flush (rotation + position)');
  ok(countOverlaps(T.shapes) === 0, 'no overlaps after snap');
  log('drag snap ok');

  // 4. snap refuses an edge that is already used
  click('b-clear'); await sleep(10);
  add('rect'); await sleep(5);                 // A selected
  add('rect'); await sleep(5);                 // B attached to A
  emptyClick(); add('p5'); await sleep(5);     // C free
  const A = T.shapes[0], B = T.shapes[1], C = T.shapes[2];
  ok(sharesEdge(A, B), 'B glued to A');
  const used = T.wconns(A).find(m => T.wconns(B).some(k => Math.hypot(m.x - k.x, m.y - k.y) < 0.05));
  const aC = Math.hypot(T.geom(C).conns[0].x, T.geom(C).conns[0].y);
  const target = [used.x + used.nx * (aC + 5), used.y + used.ny * (aC + 5)];  // C's edge would sit on A's used edge
  await dragTo([C.x, C.y], target);
  const C2 = T.shapes.find(s => s.k === 'p5');
  ok(!sharesEdge(A, C2), 'pentagon did not clip onto A\'s used edge');
  // and a free edge does still snap
  const free = T.wconns(A).find(m => !T.wconns(B).some(k => Math.hypot(m.x - k.x, m.y - k.y) < 0.05) && Math.abs(m.nx * used.nx + m.ny * used.ny) < 0.1);
  const freeTarget = [free.x + free.nx * (aC + 8), free.y + free.ny * (aC + 8)];
  await dragTo([C2.x, C2.y], freeTarget);
  const C3 = T.shapes.find(s => s.k === 'p5');
  ok(sharesEdge(A, C3) && countOverlaps(T.shapes) === 0, 'pentagon snaps to a free edge, no overlaps');
  log('used-edge ok');

  // 5. far drag, alt, overlap flag, undo/redo
  click('b-clear'); await sleep(10);
  add('rect'); emptyClick(); add('p3'); await sleep(5);
  let q1 = ofKind('rect')[0], t1 = ofKind('p3')[0];
  const nHist = T.hist.length;
  await dragTo([t1.x, t1.y], [q1.x + 5, q1.y + 5], { altKey: true });
  ok($('status').textContent.includes('overlapping'), 'overlap flagged: ' + $('status').textContent);
  ok(T.hist.length === nHist + 1, 'drag is one history step');
  click('b-undo'); await sleep(20);
  ok(!$('status').textContent.includes('overlapping'), 'undo clears overlap');
  click('b-redo'); await sleep(20);
  ok($('status').textContent.includes('overlapping'), 'redo restores overlap');
  click('b-undo'); await sleep(20);

  // 6. group drag is rigid
  click('b-clear'); await sleep(10);
  click('b-example'); await sleep(30);
  const before = T.shapes.map(s => ({ id: s.id, x: s.x, y: s.y }));
  click('b-all'); await sleep(10);
  ok(T.sel.size === 13, 'select all');
  const c0 = T.shapes[0];
  await dragTo([c0.x, c0.y], [c0.x + 150, c0.y + 80]);
  let maxd = 0;
  for (let i = 0; i < before.length; i++) for (let j = i + 1; j < before.length; j++) {
    const d0 = Math.hypot(before[i].x - before[j].x, before[i].y - before[j].y);
    const Aa = T.shapes.find(s => s.id === before[i].id), Bb = T.shapes.find(s => s.id === before[j].id);
    maxd = Math.max(maxd, Math.abs(d0 - Math.hypot(Aa.x - Bb.x, Aa.y - Bb.y)));
  }
  ok(maxd < 1e-6 && countOverlaps(T.shapes) === 0, 'group rigid, drift ' + maxd);

  // 7. curved shapes and the curved plus
  click('b-clear'); await sleep(10);
  ok(!btnFor('circle') && btnFor('plus'), 'circle button gone, plus button present');
  document.querySelector('.tab[data-cat="regular"]').click();
  add('rect'); await sleep(5);
  for (const k of ['semi', 'arch', 'quarter', 'slice']) { add(k); await sleep(5); }
  const base = ofKind('rect')[0];
  ok(T.shapes.length === 5 && countOverlaps(T.shapes) === 0, 'curved shapes placed without overlap: ' + T.shapes.length + '/' + countOverlaps(T.shapes));
  ok(['semi', 'arch', 'quarter', 'slice'].every(k => ofKind(k).length === 1 && sharesEdge(base, ofKind(k)[0])), 'semicircle, arch, quarter and slice clip to the square by flat sides');
  ok(T.geom(ofKind('semi')[0]).conns.length === 1 && T.geom(ofKind('arch')[0]).conns.length === 3 && T.geom(ofKind('quarter')[0]).conns.length === 2 && T.geom(ofKind('slice')[0]).conns.length === 2, 'connector counts');
  // the curved plus
  const PL = { k: 'plus', x: 0, y: 0, rot: 0 }, pg = T.geom(PL);
  ok(pg.conns.length === 4 && pg.conns.every(c => Math.abs(c.len - L) < 1e-6), 'plus has four flat ends of length L');
  const ends = pg.conns.map(c => Math.round(Math.hypot(c.x, c.y)));
  ok(ends.every(d => d === 90), 'plus arm ends sit 1.5 sides from the centre: ' + ends);
  ok(T.inside(PL, 80, 20) && T.inside(PL, 45, 45) && !T.inside(PL, 80, 80) && !T.inside(PL, 80, 40), 'plus hit-test: arms yes, curved corner notches no');
  const d = Math.SQRT1_2, thin = (dist) => ({ k: 'rect', h: 4, x: 90 - dist * d, y: 90 - dist * d, rot: Math.PI / 4 });
  ok(!T.overlaps(PL, thin(25)), 'a sliver lying wholly inside a corner notch does not overlap the plus');
  ok(T.overlaps(PL, thin(50)), 'the same sliver poking out of the notch into the plus does overlap');
  ok(T.overlaps(PL, { k: 'rect', h: L, x: 70, y: 0, rot: 0 }) && !T.overlaps(PL, { k: 'rect', h: L, x: 120, y: 0, rot: 0 }), 'a square on an arm overlaps; one flush against the arm end does not');
  click('b-clear'); await sleep(10);
  add('plus'); await sleep(5);
  for (let i = 0; i < 4; i++) { add('p6'); await sleep(5); }
  const plus1 = ofKind('plus')[0];
  ok(ofKind('p6').length === 4 && ofKind('p6').every(h => sharesEdge(plus1, h)) && countOverlaps(T.shapes) === 0, 'a hexagon clips to each arm end of the plus');
  log('curved ok');

  // 8. squeeze handles
  click('b-clear'); await sleep(10);
  add('rect'); await sleep(5);
  let r0 = T.shapes[0];
  const handlePos = s => { const e = s.h / 2, c = Math.cos(s.rot), n = Math.sin(s.rot); return [s.x - e * n, s.y + e * c]; };   // sign +1
  const worldOf = (s, lx, ly) => { const c = Math.cos(s.rot), n = Math.sin(s.rot); return [s.x + lx * c - ly * n, s.y + lx * n + ly * c]; };
  const fixedBefore = worldOf(r0, 0, -r0.h / 2);
  const hp = handlePos(r0);
  // pointer to a point 24 units above the fixed edge, in the shape's frame
  await dragTo(hp, worldOf(r0, 0, -r0.h / 2 + 24));
  r0 = T.shapes[0];
  ok(Math.abs(r0.h - 24) < 1e-6, 'rectangle squeezed to 24, got ' + r0.h);
  const fixedAfter = worldOf(r0, 0, -r0.h / 2);
  ok(Math.hypot(fixedAfter[0] - fixedBefore[0], fixedAfter[1] - fixedBefore[1]) < 1e-6, 'opposite side stays put');
  const lens = T.geom(r0).conns.map(c => Math.round(c.len)).join(',');
  ok(lens === '60,24,60,24', 'edge lengths after squeeze ' + lens);
  // magnet back to a square
  await dragTo(handlePos(r0), worldOf(r0, 0, -r0.h / 2 + 61));
  r0 = T.shapes[0];
  ok(Math.abs(r0.h - L) < 1e-9, 'magnet returns to square, h=' + r0.h);
  // thin sliver
  await dragTo(handlePos(r0), worldOf(r0, 0, -r0.h / 2 + 2));
  r0 = T.shapes[0];
  ok(r0.h >= 3.5 && r0.h < 4, 'sliver clamped at minimum ' + r0.h);
  ok(store().shapes[0].h === r0.h, 'squeeze persisted');
  // rhombus
  click('b-clear'); await sleep(10);
  add('rhomb'); await sleep(5);
  let rb = T.shapes[0];
  ok(Math.abs(rb.a - Math.PI / 3) < 1e-9, 'rhombus starts at 60 degrees');
  const apex = s => worldOf(s, 0, L * Math.sin(s.a / 2));
  await dragTo(apex(rb), worldOf(rb, 0, 40));
  rb = T.shapes[0];
  ok(Math.abs(rb.a - 2 * Math.asin(40 / L)) < 1e-6, 'rhombus angle follows pointer ' + rb.a);
  ok(T.geom(rb).conns.every(c => Math.abs(c.len - L) < 1e-6), 'every rhombus side stays L');
  await dragTo(apex(rb), worldOf(rb, 0, L * Math.sin(Math.PI / 4) + 0.3));
  rb = T.shapes[0];
  ok(Math.abs(rb.a - Math.PI / 2) < 1e-9, 'rhombus magnet to 90 degrees');
  // a squeezed rectangle's long side still snaps to a regular polygon edge
  click('b-clear'); await sleep(10);
  add('rect'); await sleep(5);
  let r1 = T.shapes[0];
  await dragTo(handlePos(r1), worldOf(r1, 0, -r1.h / 2 + 20));
  emptyClick(); add('p6'); await sleep(5);
  const hx = ofKind('p6')[0]; r1 = ofKind('rect')[0];
  const hc = T.wconns(hx)[0], ap = 10;
  const rc0 = T.geom(r1).conns[0];
  await dragTo([r1.x, r1.y], [hc.x + hc.nx * (Math.hypot(rc0.x, rc0.y) + 6), hc.y + hc.ny * (Math.hypot(rc0.x, rc0.y) + 6)]);
  ok(sharesEdge(hx, ofKind('rect')[0]) && countOverlaps(T.shapes) === 0, 'squeezed rectangle clips to a hexagon edge');
  log('squeeze ok');

  // 9. paint mode
  click('b-clear'); await sleep(10);
  add('p6'); await sleep(5); add('rect'); add('rect'); add('rect'); await sleep(5);
  emptyClick(); await sleep(5);
  ok(T.sel.size === 0, 'nothing selected');
  const n0 = T.hist.length;
  document.querySelector('.sw[data-c="#d1495b"]').click(); await sleep(10);
  ok(T.painting && T.brush === '#d1495b', 'swatch with no selection starts paint mode');
  ok($('b-paint').getAttribute('aria-pressed') === 'true', 'paint button pressed');
  const sqA = ofKind('rect');
  clickAt([sqA[0].x, sqA[0].y]); await sleep(10);
  ok(T.shapes.find(s => s.id === sqA[0].id).color === '#d1495b', 'click paints a shape');
  ok(T.sel.size === 0, 'painting does not select');
  // drag across several shapes in one stroke
  const hx2 = ofKind('p6')[0];
  await dragTo([sqA[1].x, sqA[1].y], [hx2.x, hx2.y]);
  const painted = T.shapes.filter(s => s.color === '#d1495b').length;
  ok(painted >= 3, 'stroke paints every shape it crosses: ' + painted);
  ok(T.hist.length === n0 + 2, 'each stroke is one undo step: ' + (T.hist.length - n0));
  click('b-undo'); await sleep(10);
  ok(T.shapes.filter(s => s.color === '#d1495b').length === 1, 'undo reverts the last stroke only');
  // eyedropper
  clickAt([hx2.x, hx2.y], { altKey: true }); await sleep(5);
  ok(T.brush === '#4ecdc4', 'alt-click picks the shape colour: ' + T.brush);
  fire('pointerdown', scr([0, 0])); fire('pointerup', scr([0, 0]));
  addEventListener('keydown', () => {}, { once: true });
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await sleep(5);
  ok(!T.painting, 'Esc leaves paint mode');
  // swatch with a selection recolours it and does not enter paint mode
  clickAt([sqA[2].x, sqA[2].y]); await sleep(10);
  ok(T.sel.size === 1, 'select a square');
  document.querySelector('.sw[data-c="#5b8def"]').click(); await sleep(10);
  ok(!T.painting && T.shapes.find(s => s.id === sqA[2].id).color === '#5b8def', 'swatch recolours the selection');
  log('paint ok');

  // 10. double-click copies, double-right-click deletes
  click('b-clear'); await sleep(10);
  add('p6'); await sleep(5);
  emptyClick(); await sleep(400);              // let the click window expire
  let h1 = T.shapes[0];
  const count0 = T.shapes.length;
  clickAt([h1.x, h1.y]); clickAt([h1.x, h1.y]); await sleep(20);
  ok(T.shapes.length === count0 + 1 && T.sel.size === 1, 'double-click makes a copy');
  const dup = T.shapes.find(s => T.sel.has(s.id));
  ok(Math.hypot(dup.x - h1.x, dup.y - h1.y) > 10, 'copy is offset from the original');
  await sleep(450);
  // double-click and drag: copy follows the pointer
  const hA = T.shapes[0];
  fire('pointerdown', scr([hA.x, hA.y])); fire('pointerup', scr([hA.x, hA.y]));
  await dragTo([hA.x, hA.y], [hA.x + 260, hA.y + 40]);   // second click starts the drag
  const cnt = T.shapes.length;
  ok(cnt === count0 + 2 || cnt === count0 + 3, 'double-click-drag clones: ' + cnt);
  // right-click: one click does nothing, two delete
  await sleep(450);
  const target2 = T.shapes[T.shapes.length - 1], c1 = T.shapes.length;
  fire('pointerdown', scr([target2.x, target2.y]), 5, { button: 2, buttons: 2 }); fire('pointerup', scr([target2.x, target2.y]), 5, { button: 2, buttons: 0 });
  await sleep(10);
  ok(T.shapes.length === c1, 'single right-click does not delete');
  fire('pointerdown', scr([target2.x, target2.y]), 5, { button: 2, buttons: 2 }); fire('pointerup', scr([target2.x, target2.y]), 5, { button: 2, buttons: 0 });
  await sleep(10);
  ok(T.shapes.length === c1 - 1 && !T.shapes.some(s => s.id === target2.id), 'double right-click deletes the shape');
  click('b-undo'); await sleep(10);
  ok(T.shapes.length === c1, 'delete can be undone');
  // right double-click on empty space does nothing
  const c2 = T.shapes.length, rr = rect(), ep = [rr.left + 4, rr.top + 4];
  fire('pointerdown', ep, 5, { button: 2, buttons: 2 }); fire('pointerdown', ep, 5, { button: 2, buttons: 2 });
  ok(T.shapes.length === c2, 'right double-click on empty canvas is harmless');
  log('gestures ok');

  // 10b. drag a shape out of the bottom bar
  click('b-clear'); await sleep(10);
  add('rect'); await sleep(5); emptyClick(); await sleep(5);
  const A0 = T.shapes[0], nShapes = T.shapes.length, h0 = T.hist.length;
  const fireOn = (el, type, x, y, extra = {}) => el.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, ...extra }));
  const centreOf = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const btn = document.querySelector('.shape[data-k="p3"]'), b0 = centreOf(btn);
  const conn1 = T.wconns(A0)[1], triAp = Math.hypot(T.geom({ k: 'p3', x: 0, y: 0, rot: 0 }).conns[0].x, T.geom({ k: 'p3', x: 0, y: 0, rot: 0 }).conns[0].y);
  const tgt = scr([conn1.x + conn1.nx * (triAp + 9), conn1.y + conn1.ny * (triAp + 9)]);
  fireOn(btn, 'pointerdown', b0[0], b0[1]);
  fireOn(btn, 'pointermove', b0[0] + 3, b0[1] - 3);
  ok(T.shapes.length === nShapes, 'a tiny movement does not create a shape yet');
  for (let i = 1; i <= 10; i++) { fireOn(btn, 'pointermove', b0[0] + (tgt[0] - b0[0]) * i / 10, b0[1] + (tgt[1] - b0[1]) * i / 10); await sleep(5); }
  ok(T.shapes.length === nShapes + 1 && T.sel.size === 1, 'shape appears under the pointer once over the canvas');
  fireOn(btn, 'pointerup', tgt[0], tgt[1]);
  btn.click();                                   // browsers fire a click after the pointer is released; it must be ignored
  await sleep(20);
  const triD = ofKind('p3')[0];
  ok(T.shapes.length === nShapes + 1, 'the click after a drag does not add a second shape');
  ok(sharesEdge(T.shapes.find(s => s.k === 'rect'), triD) && countOverlaps(T.shapes) === 0, 'dragged-in triangle snaps flush');
  ok(T.hist.length === h0 + 1, 'drop is a single undo step');
  click('b-undo'); await sleep(10);
  ok(T.shapes.length === nShapes, 'undo removes the dropped shape');
  // dropping back on the bar cancels
  await sleep(150);
  const hexBtn = document.querySelector('.shape[data-k="p6"]'), hp0 = centreOf(hexBtn), midPt = scr([A0.x + 300, A0.y - 50]);
  fireOn(hexBtn, 'pointerdown', hp0[0], hp0[1]);
  for (let i = 1; i <= 8; i++) { fireOn(hexBtn, 'pointermove', hp0[0] + (midPt[0] - hp0[0]) * i / 8, hp0[1] + (midPt[1] - hp0[1]) * i / 8); await sleep(5); }
  ok(T.shapes.length === nShapes + 1, 'hexagon follows the pointer');
  for (let i = 1; i <= 8; i++) { fireOn(hexBtn, 'pointermove', midPt[0] + (hp0[0] - midPt[0]) * i / 8, midPt[1] + (hp0[1] - midPt[1]) * i / 8); await sleep(5); }
  fireOn(hexBtn, 'pointerup', hp0[0], hp0[1]);
  await sleep(20);
  ok(T.shapes.length === nShapes && T.sel.size === 0, 'dropping back on the bar cancels');
  // Escape cancels mid-drag
  await sleep(150);
  fireOn(hexBtn, 'pointerdown', hp0[0], hp0[1]);
  for (let i = 1; i <= 8; i++) { fireOn(hexBtn, 'pointermove', hp0[0] + (midPt[0] - hp0[0]) * i / 8, hp0[1] + (midPt[1] - hp0[1]) * i / 8); await sleep(5); }
  ok(T.shapes.length === nShapes + 1, 'hexagon follows the pointer again');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await sleep(5);
  fireOn(hexBtn, 'pointerup', midPt[0], midPt[1]); await sleep(20);
  ok(T.shapes.length === nShapes, 'Escape cancels a drag from the bar');
  // a plain click on the button still adds
  await sleep(150);
  fireOn(hexBtn, 'pointerdown', hp0[0], hp0[1]); fireOn(hexBtn, 'pointerup', hp0[0], hp0[1]); hexBtn.click(); await sleep(10);
  ok(T.shapes.length === nShapes + 1, 'plain click still adds a shape');
  // the dragged shape can clip to a cluster just like any other drag
  click('b-clear'); await sleep(10);
  click('b-example'); await sleep(30);
  { const r0 = cv.getBoundingClientRect(); cv.dispatchEvent(new WheelEvent('wheel', { deltaY: 400, clientX: r0.left + r0.width / 2, clientY: r0.top + r0.height / 2, bubbles: true, cancelable: true })); }   // leave room around the pattern
  await sleep(10);
  const octBtn = document.querySelector('.shape[data-k="p8"]'), ob = centreOf(octBtn);
  const squareOuter = T.shapes.find(s => s.k === 'rect');
  const outer = T.wconns(squareOuter).reduce((m, c) => Math.hypot(c.x, c.y) > Math.hypot(m.x, m.y) ? c : m);
  const aOct = Math.hypot(T.geom({ k: 'p8', x: 0, y: 0, rot: 0 }).conns[0].x, T.geom({ k: 'p8', x: 0, y: 0, rot: 0 }).conns[0].y);
  const oTgt = scr([outer.x + outer.nx * (aOct + 8), outer.y + outer.ny * (aOct + 8)]);
  fireOn(octBtn, 'pointerdown', ob[0], ob[1]);
  for (let i = 1; i <= 12; i++) { fireOn(octBtn, 'pointermove', ob[0] + (oTgt[0] - ob[0]) * i / 12, ob[1] + (oTgt[1] - ob[1]) * i / 12); await sleep(5); }
  fireOn(octBtn, 'pointerup', oTgt[0], oTgt[1]); octBtn.click(); await sleep(20);
  const oct = ofKind('p8')[0];
  const rr2 = cv.getBoundingClientRect();
  ok(!!oct && T.shapes.length === 14, 'octagon exists, count ' + T.shapes.length);
  ok(oct && countOverlaps(T.shapes) === 0, 'no overlaps after octagon drop: ' + countOverlaps(T.shapes) + ' target=' + oTgt.map(Math.round) + ' canvas=' + [rr2.left, rr2.top, rr2.right, rr2.bottom].map(Math.round) + ' status=' + $('status').textContent);
  ok(oct && T.shapes.filter(s => s.k !== 'p8').some(s => sharesEdge(s, oct)), 'octagon clipped: pos=' + (oct && [oct.x, oct.y].map(Math.round)) + ' outer=' + [outer.x, outer.y].map(Math.round));
  log('dock drag ok');

  // 11. zoom, pinch, png, persistence
  const s0 = T.view.s, r = rect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  fire('pointerdown', [cx - 40, cy], 11); fire('pointerdown', [cx + 40, cy], 12);
  fire('pointermove', [cx - 80, cy], 11); fire('pointermove', [cx + 80, cy], 12);
  fire('pointerup', [cx - 80, cy], 11); fire('pointerup', [cx + 80, cy], 12);
  await sleep(10);
  ok(T.view.s > s0 * 1.5, 'pinch zoom');
  const s1 = T.view.s; cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
  ok(T.view.s > s1, 'wheel zoom');
  click('b-fit'); await sleep(20);
  click('b-img'); await sleep(50);
  ok(!$('modal').hidden && $('out').src.startsWith('data:image/png'), 'png modal');
  click('b-close');
  ok($('modal').hidden && store().shapes.length === T.shapes.length, 'modal closes, state persisted');
  ok(errs.length === 0, 'runtime errors: ' + errs.join('|'));

  log('PASS ' + pass + ' FAIL ' + fail);
  $('testout').textContent = out.join('\n');
})();
