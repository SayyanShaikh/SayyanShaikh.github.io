/* sayyanshaikh.com: tabs, photo viewer, header animations, weather, music */
(() => {
  /* ---------- Tabs ---------- */
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  function show(id, focus) {
    const i = Math.max(0, panels.findIndex(p => p.id === id));
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    if (window.setScene) window.setScene(panels[i].id);
    if (panels[i].id === 'achievements' && window.playAchievements) window.playAchievements();
    if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', e => {
      e.preventDefault();
      history.replaceState(null, '', '#' + panels[i].id);
      show(panels[i].id);
      const top = document.querySelector('.monitor').offsetHeight;
      window.scrollTo({ top, behavior: 'instant' });
    });
    t.addEventListener('keydown', e => {
      let k = null;
      if (e.key === 'ArrowRight') k = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') k = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') k = 0;
      if (e.key === 'End') k = tabs.length - 1;
      if (k !== null) { e.preventDefault(); history.replaceState(null, '', '#' + panels[k].id); show(panels[k].id, true); }
    });
  });
  show(location.hash.slice(1) || 'about');
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  /* ---------- Achievements animation ---------- */
  const ach = document.getElementById('achievements');
  ach.querySelectorAll('.timeline li').forEach((li, i) => li.style.setProperty('--i', i));
  const groups = new Map();
  ach.querySelectorAll('[data-reveal]').forEach(e => {
    const k = e.parentElement; const n = groups.get(k) || 0; groups.set(k, n + 1);
    e.style.setProperty('--d', Math.min(n, 8) * 90 + 'ms');
  });
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  window.playAchievements = () => {
    ach.classList.remove('play'); void ach.offsetWidth; ach.classList.add('play');
    ach.querySelectorAll('[data-reveal]').forEach(e => { e.classList.remove('in'); if (io) io.observe(e); else e.classList.add('in'); });
  };
  if (!ach.hidden) window.playAchievements();

  /* ---------- Header video: pause for reduced motion ---------- */
  const hv = document.getElementById('hero-video');
  if (hv && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { hv.removeAttribute('autoplay'); hv.pause(); }

  /* ---------- Rotating portrait ---------- */
  const pics = [...document.querySelectorAll('#portrait img')];
  const fetchPic = i => { const im = pics[i % pics.length]; if (im && !im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src; };
  let pi = 0;
  window.addEventListener('load', () => fetchPic(1));
  setInterval(() => {
    if (document.hidden) return;
    const n = (pi + 1) % pics.length, nx = pics[n];
    fetchPic(n);
    if (!nx.complete || !nx.naturalWidth) return;
    pics[pi].classList.remove('on');
    pi = n;
    nx.classList.add('on');
    fetchPic(pi + 1);
  }, 2500);

  /* ---------- Floating buttons hide while scrolling down on phones ---------- */
  const fabs = [document.getElementById('wa-fab'), document.getElementById('music')];
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, phone = window.matchMedia('(max-width: 640px)').matches;
    const away = phone && y > lastY + 4 && y > 200 && document.getElementById('wa-card').hidden;
    if (away || y < lastY - 4 || !phone) fabs.forEach(f => f.classList.toggle('fab-away', away));
    lastY = y;
  }, { passive: true });

  /* ---------- WhatsApp chat ---------- */
  const fab = document.getElementById('wa-fab'), card = document.getElementById('wa-card');
  function waOpen(o) { card.hidden = !o; fab.setAttribute('aria-expanded', o); if (o) document.getElementById('wa-msg').focus(); }
  fab.addEventListener('click', () => waOpen(card.hidden));
  document.getElementById('wa-close').addEventListener('click', () => { waOpen(false); fab.focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) { waOpen(false); fab.focus(); } });
  document.getElementById('wa-form').addEventListener('submit', e => {
    e.preventDefault();
    const t = document.getElementById('wa-msg').value.trim() || 'Hi Sayyan';
    window.open('https://wa.me/918722614128?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });

  /* ---------- Photo viewer with zoom ---------- */
  const dlg = document.getElementById('viewer'), wrap = document.getElementById('zoom-wrap'), vimg = document.getElementById('viewer-img');
  const vcap = document.getElementById('viewer-cap'), gbtns = [...document.querySelectorAll('.gallery button')];
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  let zs = 1, zx = 0, zy = 0, gi = 0, moved = false, start = null, pinch = null;
  const pts = new Map();
  function apply() {
    const w = vimg.offsetWidth, h = vimg.offsetHeight;
    zs = lim(zs, 1, 4); zx = lim(zx, w - w * zs, 0); zy = lim(zy, h - h * zs, 0);
    vimg.style.transform = `translate(${zx}px, ${zy}px) scale(${zs})`;
    wrap.classList.toggle('zoomed', zs > 1.01);
  }
  function zoomAt(cx, cy, s2) {
    const r = wrap.getBoundingClientRect(), x = cx - r.left - vimg.offsetLeft, y = cy - r.top - vimg.offsetTop;
    s2 = lim(s2, 1, 4); zx = x - (x - zx) * (s2 / zs); zy = y - (y - zy) * (s2 / zs); zs = s2; apply();
  }
  function resetZoom() { zs = 1; zx = 0; zy = 0; apply(); }
  function openPhoto(i) {
    gi = (i + gbtns.length) % gbtns.length;
    const b = gbtns[gi];
    resetZoom();
    vimg.src = b.dataset.full; vimg.alt = b.querySelector('img').alt; vcap.textContent = b.dataset.cap;
    if (!dlg.open) dlg.showModal();
  }
  vimg.addEventListener('load', resetZoom);
  gbtns.forEach((b, i) => b.addEventListener('click', () => openPhoto(i)));
  document.getElementById('viewer-prev').addEventListener('click', () => openPhoto(gi - 1));
  document.getElementById('viewer-next').addEventListener('click', () => openPhoto(gi + 1));
  document.getElementById('viewer-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') openPhoto(gi - 1); if (e.key === 'ArrowRight') openPhoto(gi + 1); });
  wrap.addEventListener('pointerdown', e => {
    wrap.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = pts.size > 1 ? true : false;
    start = { x: e.clientX, y: e.clientY, zx, zy };
    if (pts.size === 2) { const [p1, p2] = [...pts.values()]; pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y), s: zs }; wrap.classList.add('pinching'); }
  });
  wrap.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) {
      const [p1, p2] = [...pts.values()];
      zoomAt((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, pinch.s * Math.hypot(p1.x - p2.x, p1.y - p2.y) / pinch.d);
      return;
    }
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 6) moved = true;
    if (moved && zs > 1.01) { wrap.classList.add('dragging'); zx = start.zx + dx; zy = start.zy + dy; apply(); }
  });
  const lift = e => {
    if (!pts.has(e.pointerId)) return;
    const dx = e.clientX - start.x;
    pts.delete(e.pointerId);
    wrap.classList.remove('dragging');
    if (pts.size < 2) { pinch = null; wrap.classList.remove('pinching'); }
    if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p.x, y: p.y, zx, zy }; return; }
    if (e.type !== 'pointerup' || pts.size) return;
    if (!moved) { if (zs > 1.01) resetZoom(); else zoomAt(e.clientX, e.clientY, 2.5); }
    else if (zs <= 1.01 && Math.abs(dx) > 60) openPhoto(gi + (dx < 0 ? 1 : -1));
  };
  wrap.addEventListener('pointerup', lift);
  wrap.addEventListener('pointercancel', lift);
  wrap.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, zs * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); }, { passive: false });
  window.addEventListener('resize', () => { if (dlg.open) resetZoom(); });

  /* ---------- Header scenes: one per tab ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const stage = document.getElementById('stage');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FLOOR = 126, H = 130;
  let W = stage.clientWidth || 1200;
  const mkG = tr => { const g = document.createElementNS(NS, 'g'); if (tr) g.setAttribute('transform', tr); stage.appendChild(g); return g; };
  const skyG = mkG(), world = mkG('translate(0 40)'), wolfG = mkG(), fxG = mkG();   // wolfG: full-moon wolf, in front of every scene
  let OFF = 40;   // sky height above the scene; grows with the stage
  let RAIN = false;
  const MEN = [];
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || world).appendChild(e);
    return e;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const defs = document.createElementNS(NS, 'defs'); stage.insertBefore(defs, stage.firstChild);
  function grad(id, stops) {
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  }
  grad('river-water', [[0, '#3A7FB8', .5], [.55, '#1C4C7C', .62], [1, '#0B2140', .85]]);
  grad('light-ray', [[0, '#CFE8FF', .16], [1, '#CFE8FF', 0]]);
  grad('sea-front', [[0, '#245C8F', 1], [1, '#0E2440', 1]]);
  function gradH(id, stops) {   // right to left
    const g = el('linearGradient', { id, x1: 1, y1: 0, x2: 0, y2: 0 }, defs);
    stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  }
  gradH('fin-grad', [[0, '#A3B2C6', 1], [.45, '#6A7A91', 1], [1, '#36424F', 1]]);
  gradH('wake-grad', [[0, '#F5FAFF', .85], [1, '#F5FAFF', 0]]);
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  function rot(e, a, cx, cy) { e.setAttribute('transform', `rotate(${a.toFixed(1)} ${cx} ${cy})`); }
  function limb(e, a) { rot(e, a, 0, e.getAttribute('y1')); }
  function place(g, x, y, extra) { g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${extra || ''}`); }

  function stickman(parent) {
    const g = el('g', {}, parent), m = { g, hand: { L: null, R: null }, foot: { L: null, R: null }, dir: 1, busyR: false, seed: MEN.length * 1.9 };
    const hidden = e => { e.style.display = 'none'; return e; };
    el('line', { class: 'stick', x1: 0, y1: -57, x2: 0, y2: -28 }, g);
    ['armL', 'armR'].forEach(k => { m[k] = el('line', { class: 'stick', x1: 0, y1: -50, x2: 0, y2: -28 }, g); });
    ['ikL', 'ikR'].forEach(k => { m[k] = hidden(el('path', { class: 'stick' }, g)); });
    ['legL', 'legR'].forEach(k => { m[k] = el('line', { class: 'stick', x1: 0, y1: -28, x2: 0, y2: 0 }, g); });
    ['ikLegL', 'ikLegR'].forEach(k => { m[k] = hidden(el('path', { class: 'stick' }, g)); });
    el('circle', { class: 'stick-head', cx: 0, cy: -66, r: 9 }, g);
    m.face = el('g', { class: 'face' }, g);
    [[-3.2, -68.6], [3.2, -68.6]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 1.5 }, m.face));
    el('path', { class: 'mouth', d: 'M-4 -63.8 Q0 -60 4 -63.8' }, m.face);
    // umbrella, drawn tip-up: tip at 0 0, shaft runs down +y, hands grip the wooden handle at y 40 (and 47)
    m.umb = hidden(el('g', { class: 'umb' }, g));
    el('path', { class: 'umb-shaft', d: 'M0 -9 V38' }, m.umb);
    el('path', { class: 'umb-hook', d: 'M0 36 V51 Q0 57 -5 57 Q-9.5 57 -9.5 52.5' }, m.umb);
    el('path', { class: 'umb-top', d: 'M-27 14 C-26 1 -13 -3 0 -3 C13 -3 26 1 27 14 Q20.3 10 13.5 14 Q6.8 10 0 14 Q-6.8 10 -13.5 14 Q-20.3 10 -27 14 Z' }, m.umb);
    el('path', { class: 'umb-mid', d: 'M0 -3 Q-10 1 -13.5 14 Q-6.8 10 0 14 Q6.8 10 13.5 14 Q10 1 0 -3 Z' }, m.umb);
    el('path', { class: 'umb-rib', d: 'M0 -3 Q-10 1 -13.5 14 M0 -3 Q10 1 13.5 14 M0 -3 V14' }, m.umb);
    ['fistL', 'fistR'].forEach(k => { m[k] = hidden(el('circle', { class: 'fist', r: 2.3 }, g)); });
    MEN.push(m);
    return m;
  }
  // two-part limb: returns the elbow/knee for a hand/foot target, bending toward (px, py)
  function bend(sx, sy, hx, hy, seg, px, py) {
    const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1;
    const k = d >= seg * 2 ? 0 : Math.sqrt(seg * seg - d * d / 4);
    let nx = -dy / d, ny = dx / d; if (nx * px + ny * py < 0) { nx = -nx; ny = -ny; }
    return [sx + dx / 2 + nx * k, sy + dy / 2 + ny * k];
  }
  const f1 = v => v.toFixed(1);
  // hands/feet set this frame (scene or umbrella) are drawn with a bent limb; the rest keep their straight lines
  function applyHands(m) {
    ['L', 'R'].forEach(s => {
      const h = m.hand[s], ik = m['ik' + s], fist = m['fist' + s];
      m['arm' + s].style.display = h ? 'none' : ''; ik.style.display = fist.style.display = h ? '' : 'none';
      if (h) {
        const [ex, ey] = h.ex != null ? [h.ex, h.ey] : bend(0, -50, h.x, h.y, 11, 0, 1);
        ik.setAttribute('d', `M0 -50 L${f1(ex)} ${f1(ey)} L${f1(h.x)} ${f1(h.y)}`);
        fist.setAttribute('cx', f1(h.x)); fist.setAttribute('cy', f1(h.y));
      }
      const f = m.foot[s], ikl = m['ikLeg' + s];
      m['leg' + s].style.display = f ? 'none' : ''; ikl.style.display = f ? '' : 'none';
      if (f) {
        const [kx, ky] = bend(0, -28, f.x, f.y, 14.5, m.dir, -.6);
        ikl.setAttribute('d', `M0 -28 L${f1(kx)} ${f1(ky)} L${f1(f.x)} ${f1(f.y)}`);
      }
    });
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  function stride(m, t, walking) {
    const s = Math.sin(t * Math.PI * 2 * 1.7);
    if (walking) { limb(m.legL, s * 28); limb(m.legR, -s * 28); limb(m.armL, 24 - s * 16); limb(m.armR, -24 + s * 16); }
    else { limb(m.legL, 12); limb(m.legR, -12); limb(m.armL, 22); limb(m.armR, -22); }
    m.face.setAttribute('transform', 'translate(1.6 0)');
    return walking ? -Math.abs(s) * 2 : 0;
  }

  /* Teacher: walks to the board, draws, walks off */
  function teacher(chalkD) {
    const g = el('g', { class: 'scene' });
    el('line', { class: 'floor', x1: 0, y1: FLOOR, x2: '100%', y2: FLOOR }, g);
    const board = el('g', {}, g);
    el('line', { class: 'board-legs', x1: 8, y1: 40, x2: 2, y2: 86 }, board);
    el('line', { class: 'board-legs', x1: 62, y1: 40, x2: 68, y2: 86 }, board);
    el('rect', { class: 'board-frame', x: 0, y: 6, width: 70, height: 42, rx: 2 }, board);
    const chalk = el('path', { class: 'chalk', d: chalkD, pathLength: 1 }, board);
    chalk.style.strokeDasharray = '1';
    const m = stickman(g), speed = 62, teach = 4.2, pause = 1.5;
    let sx = 0;
    return {
      g, ground: { y: FLOOR, type: 'splash' },
      layout() { const bx = Math.round(W * (W < 640 ? .62 : .72)); place(board, bx, FLOOR - 86); sx = bx - 30; },
      frame(t) {
        const a = (sx + 30) / speed, b = a + teach, d = b + (W + 30 - sx) / speed, c = t % (d + pause);
        if (c < a) { place(m.g, -30 + c * speed, FLOOR + stride(m, t, true)); chalk.style.strokeDashoffset = '1'; }
        else if (c < b) { m.busyR = true; stride(m, t, false); limb(m.armR, -128 + Math.sin(t * 6) * 10); place(m.g, sx, FLOOR); chalk.style.strokeDashoffset = String(clamp(1 - (c - a) / (teach * .8), 0, 1)); }
        else if (c < d) { place(m.g, sx + (c - b) * speed, FLOOR + stride(m, t, true)); chalk.style.strokeDashoffset = '0'; }
        else place(m.g, W + 40, FLOOR);
      },
      still() { m.busyR = true; stride(m, 0, false); limb(m.armR, -128); place(m.g, sx, FLOOR); chalk.style.strokeDashoffset = '0'; }
    };
  }

  /* Tiger: stalks, pounces, is held off by the spear, backs away */
  function tigerScene() {
    const g = el('g', { class: 'scene' });
    el('line', { class: 'floor', x1: 0, y1: FLOOR, x2: '100%', y2: FLOOR }, g);
    const m = stickman(g);
    const shaft = el('line', { class: 'spear' }, m.g);
    const tip = el('path', { class: 'spear-tip' }, m.g);
    const R = Math.PI / 180;
    function hold(delta) {
      const ab = 55 + delta, af = -58 + delta;
      limb(m.armL, ab); limb(m.armR, af);
      const hand = a => [-22 * Math.sin(a * R), -50 + 22 * Math.cos(a * R)];
      let [bx, by] = hand(ab); const [fx, fy] = hand(af);
      if (RAIN) { const p = (-12 + delta * .5) * R; bx = fx - Math.cos(p) * 10; by = fy - Math.sin(p) * 10; }
      let ux = fx - bx, uy = fy - by; const L = Math.hypot(ux, uy); ux /= L; uy /= L;
      const ex = fx + ux * 44, ey = fy + uy * 44, px = -uy, py = ux;
      shaft.setAttribute('x1', (bx - ux * 18).toFixed(1)); shaft.setAttribute('y1', (by - uy * 18).toFixed(1));
      shaft.setAttribute('x2', ex.toFixed(1)); shaft.setAttribute('y2', ey.toFixed(1));
      tip.setAttribute('d', `M${(ex + px * 4).toFixed(1)} ${(ey + py * 4).toFixed(1)} L${(ex + ux * 13).toFixed(1)} ${(ey + uy * 13).toFixed(1)} L${(ex - px * 4).toFixed(1)} ${(ey - py * 4).toFixed(1)} Z`);
    }
    const tg = el('g', {}, g), tb = el('g', {}, tg);
    const leg = (x, top, cls) => {
      const hip = el('g', {}, tb), knee = top + (-4 - top) * .55;
      el('line', { class: cls, x1: x, y1: top, x2: x, y2: knee }, hip);
      el('path', { class: 'tiger-stripe thin', d: `M${x - 4} ${top + 8} h8 M${x - 4} ${top + 15} h8` }, hip);
      const low = el('g', {}, hip);
      el('line', { class: cls, x1: x, y1: knee, x2: x, y2: -4 }, low);
      el('ellipse', { class: cls === 'tl-far' ? 'paw-far' : 'paw', cx: x - 3, cy: -2.5, rx: 6, ry: 3 }, low);
      return { hip, low, x, top, knee };
    };
    // far-side legs first (behind the body)
    const farF = leg(18, -46, 'tl-far'), farB = leg(90, -50, 'tl-far');
    const up = el('g', {}, tb);
    const tail = el('g', {}, up);
    el('path', { class: 'tiger-tail', d: 'M102 -46 Q128 -50 134 -70 Q136 -78 131 -82' }, tail);
    el('path', { class: 'tiger-tail-rings', d: 'M102 -46 Q128 -50 134 -70 Q136 -78 131 -82' }, tail);
    el('path', { class: 'tiger', d: 'M-6 -46 C10 -62 40 -58 58 -55 C78 -60 99 -57 106 -44 C110 -32 101 -23 90 -21 C70 -17 40 -17 20 -21 C4 -23 -9 -31 -6 -46 Z' }, up);
    el('path', { class: 'tiger-belly', d: 'M12 -23 C40 -17 70 -17 92 -22 C72 -27 40 -27 12 -23 Z' }, up);
    ['M16 -58 q5 9 1 20', 'M27 -59 q6 11 1 24 q-1 -12 -5 -22', 'M39 -58 q5 12 0 26', 'M51 -56 q6 12 1 26 q-1 -12 -5 -24', 'M63 -57 q5 11 0 24', 'M75 -58 q6 12 1 25 q-1 -12 -5 -23', 'M87 -56 q5 10 1 22', 'M98 -52 q4 8 0 17']
      .forEach(d => el('path', { class: 'tiger-stripe', d }, up));
    const nearF = leg(8, -44, 'tl'), nearB = leg(80, -48, 'tl');
    const head = el('g', {}, up);
    const hs = el('g', { transform: 'translate(-15 -46) scale(1.2) translate(15 46)' }, head);
    el('path', { class: 'tiger-ear', d: 'M-4 -60 q2 -10 10 -6 q-1 6 -6 9 Z M-22 -63 q-1 -10 8 -8 q0 6 -4 10 Z' }, hs);
    el('path', { class: 'ear-in', d: 'M0 -61 q2 -5 5 -3 M-19 -63 q0 -5 4 -4' }, hs);
    el('path', { class: 'tiger', d: 'M2 -56 C-6 -67 -28 -66 -34 -52 C-38 -42 -35 -32 -26 -29 C-17 -26 -6 -29 -1 -38 C1 -44 4 -50 2 -56 Z' }, hs);
    el('path', { class: 'tiger-cheek', d: 'M-12 -30 C-20 -24 -32 -27 -36 -37 C-30 -33 -22 -33 -12 -30 Z M-4 -37 C-1 -31 -5 -27 -11 -28 C-8 -31 -6 -33 -4 -37 Z' }, hs);
    el('ellipse', { class: 'muzzle', cx: -30, cy: -40, rx: 7, ry: 5.5 }, hs);
    el('path', { class: 'tiger-dark', d: 'M-37 -45 l5 -1 l-2 4 Z' }, hs);
    el('path', { class: 'tiger-line', d: 'M-35 -37 q4 3 9 1' }, hs);
    const roar = el('g', { class: 'roar' }, hs); roar.style.display = 'none';
    el('path', { class: 'roar-mouth', d: 'M-37 -37 Q-32 -29 -24.5 -35 Q-31 -33.5 -37 -37 Z' }, roar);
    el('path', { class: 'roar-fang', d: 'M-35.4 -36.4 l1 2.8 l1 -2.5 Z M-28.6 -35.2 l1 2.5 l.9 -2.6 Z' }, roar);
    el('ellipse', { class: 'tiger-eye', cx: -22, cy: -50, rx: 3, ry: 2.2 }, hs);
    el('circle', { class: 'tiger-dark', cx: -23, cy: -50, r: 1.2 }, hs);
    ['M-13 -64 l-1 6', 'M-17 -63 l1 5', 'M-9 -63 l-2 5', 'M-4 -52 q4 3 4 8', 'M-6 -46 q4 2 5 6', 'M-18 -45 q-3 3 -2 6']
      .forEach(d => el('path', { class: 'tiger-stripe thin', d }, hs));
    // diagonal gait: near-front with far-back, far-front with near-back
    const gait = [[nearF, 0], [farB, 0], [farF, Math.PI], [nearB, Math.PI]];
    function legsAt(phase, amp) {
      gait.forEach(([l, off]) => {
        const p = phase + off, a = Math.sin(p) * amp;
        const lift = amp ? Math.max(0, Math.cos(p)) * -38 : 0;
        rot(l.hip, a, l.x, l.top); rot(l.low, lift, l.x, l.knee);
      });
    }
    const T = 11, STRIDE = 70;
    let mx = 0;
    return {
      g, ground: { y: FLOOR, type: 'splash' },
      layout() { mx = Math.round(W * (W < 640 ? .12 : .26)); },
      frame(t) {
        const c = t % T, near = mx + 124, far = mx + (W < 640 ? 205 : 255);
        // --- tiger ---
        let x, y = 0, sx = 1, sy = 1, flip = false, walk = false, tailA = Math.sin(t * 2.5) * 5, bob = 0, pose = null, tilt = 0;
        if (c < 4.5) { x = W + 150 - (W + 150 - far) * (c / 4.5); walk = true; }
        else if (c < 5.4) {   // crouch, rear wiggle, about to spring
          const k = clamp((c - 4.5) / .3, 0, 1);
          x = far; y = 5 * k; tailA = Math.sin(t * 16) * 9; tilt = -4 * k + Math.sin(t * 18) * .8 * k;
          pose = { f: -12 * k, b: 16 * k, kf: -34 * k, kb: 30 * k };
        }
        else if (c < 6.1) {   // the leap: front legs reach forward, hind legs stretch back, body arcs
          const p = (c - 5.4) / .7, k = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2);
          x = far - (far - near) * ease(p); y = -Math.sin(p * Math.PI) * 38; sx = 1.06;
          tilt = (.5 - p) * 18; tailA = -22;
          pose = { f: 58 * k, b: -62 * k, kf: 8 * k, kb: 22 * k };
        }
        else if (c < 6.7) {   // pushed off by the spear: lands and springs back
          const p = (c - 6.1) / .6;
          x = near + (far - 40 - near) * ease(p); y = -Math.sin(p * Math.PI) * 8; tilt = 6 * (1 - p);
          pose = { f: 24 * (1 - p), b: -18 * (1 - p), kf: -10 * Math.sin(p * Math.PI), kb: 12 * Math.sin(p * Math.PI) };
        }
        else if (c < 8) { x = far - 40; bob = Math.sin(t * 10) * 1.4; tailA = Math.sin(t * 8) * 8; }
        else if (c < 10.4) { const p = (c - 8) / 2.4; x = far - 40 + (W + 260 - far) * p; flip = true; walk = true; }
        else x = W + 300;
        const phase = x / STRIDE * Math.PI * 2;
        legsAt(walk ? (flip ? -phase : phase) : 0, walk ? 20 : 0);
        if (pose) [[nearF, pose.f, pose.kf], [farF, pose.f * .85, pose.kf], [nearB, pose.b, pose.kb], [farB, pose.b * .85, pose.kb]]
          .forEach(([l, a, k]) => { rot(l.hip, a, l.x, l.top); rot(l.low, k, l.x, l.knee); });
        roar.style.display = c > 5.1 && c < 6.9 ? '' : 'none';
        up.setAttribute('transform', `translate(0 ${(-10 - (walk ? Math.abs(Math.sin(phase)) * 1.8 : 0)).toFixed(1)})`);
        rot(tail, tailA, 102, -46);
        place(head, 0, bob + (walk ? Math.sin(phase * 2) * .8 : 0));
        tb.setAttribute('transform', `rotate(${f1(tilt)} 50 -30) scale(${sx} ${sy})`);
        if (flip) place(tg, x + 96, FLOOR + y, ' scale(-1 1)'); else place(tg, x, FLOOR + y);
        // --- stickman: both hands on the spear ---
        let lunge = 0, delta = Math.sin(t * 2.3) * 9;
        if (c < 4.5) lunge = .35 * Math.pow(Math.max(0, Math.sin(c * Math.PI * 2 / 1.1)), 3);
        else if (c < 5.5) delta = -4 + Math.sin(t * 9) * 2;
        else if (c < 6.8) { lunge = Math.sin(clamp((c - 5.75) / 1, 0, 1) * Math.PI); delta = 2; }
        else if (c < 8) lunge = .6 * Math.pow(Math.max(0, Math.sin(c * Math.PI * 2 / .8)), 3);
        m.busyR = true; hold(delta);
        limb(m.legL, 16 + lunge * 12); limb(m.legR, -18 - lunge * 14);
        m.face.setAttribute('transform', 'translate(1.6 0)');
        place(m.g, mx + lunge * 12, FLOOR, ` rotate(${(lunge * 8).toFixed(1)})`);
      },
      still() { this.frame(7.2); }
    };
  }

  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  /* Fish: one fish fights upstream in a fast river (water flows left to right) */
  function fishScene() {
    const g = el('g', { class: 'scene' });
    const SURF = 36, BED = 118, VMAX = 190;
    const water = el('path', { fill: 'url(#river-water)' }, g);
    const rays = [0, 1, 2, 3].map(i => ({ e: el('path', { fill: 'url(#light-ray)' }, g), f: .12 + i * .25, ph: i * 1.9, w: 14 + (i % 2) * 10 }));
    const bed = el('path', { class: 'riverbed' }, g), stones = el('g', {}, g), weeds = el('g', {}, g);
    let weedList = [];
    const streaks = Array.from({ length: 48 }, (_, i) => ({ e: el('path', { class: i % 3 ? 'flow' : 'flow thick' }, g), i, life: 1.4 + (i * .37) % .9, ph: (i * .618) % 1 * 3 }));
    const silt = Array.from({ length: 46 }, (_, i) => ({ e: el('circle', { class: 'silt', r: .7 + (i % 3) * .35 }, g), d: (i * .381) % 1, off: i * 131, ph: i * 1.1 }));
    const bubbles = [0, 1, 2, 3].map(() => el('circle', { class: 'bubble', r: 2 }, g));
    const f = el('g', {}, g);
    const tail = el('path', { class: 'fish', d: 'M30 0 L44 -9 L41 0 L44 9 Z' }, f);
    el('path', { class: 'fish-fin', d: 'M12 -6 Q18 -15 24 -6 Z M14 6 Q19 12 22 6 Z' }, f);
    el('path', { class: 'fish', d: 'M0 0 Q12 -12 32 0 Q12 12 0 0 Z' }, f);
    el('circle', { class: 'fish-eye', cx: 7, cy: -2, r: 1.8 }, f);
    const surface = el('path', { class: 'surface' }, g);
    // faster near the surface, slower near the bed
    const vel = d => VMAX * (.3 + .7 * Math.sqrt(1 - d));
    const surfY = (x, t) => SURF + 1.6 * Math.sin(x * .05 - t * 2.2) + .9 * Math.sin(x * .13 - t * 3.4 + 1);
    return {
      g, ground: { y: 36, type: 'ripple' }, noLeaves: true,
      layout() {
        let bd = '';
        for (let x = -10; x <= W + 10; x += 20) bd += (x < 0 ? 'M' : 'L') + `${x} ${f1(BED + 2 * Math.sin(x * .03) + 1.5 * Math.sin(x * .11))}`;
        bed.setAttribute('d', bd + ` L${W + 10} 131 L-10 131 Z`);
        while (stones.firstChild) stones.removeChild(stones.firstChild);
        const n = Math.round(W / 26);
        for (let i = 0; i < n; i++) {
          const x = (i + hash(i, 1) * .8) * W / n, rx = 2.5 + hash(i, 2) * 5;
          el('ellipse', { class: i % 3 ? 'pebble' : 'pebble dark', cx: f1(x), cy: f1(BED + 4 + hash(i, 3) * 5), rx: f1(rx), ry: f1(rx * (.5 + hash(i, 4) * .2)) }, stones);
        }
        while (weeds.firstChild) weeds.removeChild(weeds.firstChild);
        weedList = [];
        const m = Math.max(3, Math.round(W / 150));
        for (let i = 0; i < m; i++) {
          const x0 = (i + .3 + hash(i, 5) * .4) * W / m;
          for (let k = 0; k < 4; k++) weedList.push({ e: el('path', { class: k % 2 ? 'weed light' : 'weed' }, weeds), x: x0 + (k - 1.5) * 3.5, h: 18 + hash(i, k + 6) * 26, ph: hash(i, k + 9) * 6 });
        }
      },
      frame(t) {
        let sd = '';
        for (let x = -10; x <= W + 10; x += 10) sd += (x < 0 ? 'M' : 'L') + `${x} ${f1(surfY(x, t))}`;
        surface.setAttribute('d', sd);
        water.setAttribute('d', sd + ` L${W + 10} 131 L-10 131 Z`);
        rays.forEach(r => {
          const x = r.f * W + Math.sin(t * .35 + r.ph) * 12, sk = 26 + Math.sin(t * .5 + r.ph) * 8;
          r.e.setAttribute('d', `M${f1(x)} ${SURF} L${f1(x + r.w)} ${SURF} L${f1(x + r.w + sk + 20)} ${BED} L${f1(x + sk)} ${BED} Z`);
          r.e.style.opacity = (.6 + .4 * Math.sin(t * .9 + r.ph)).toFixed(2);
        });
        weedList.forEach(w => {
          const dx = w.h * (.42 + .16 * Math.sin(t * 2.6 + w.ph + w.x * .01)), y0 = BED + 3;
          w.e.setAttribute('d', `M${f1(w.x)} ${y0} C${f1(w.x)} ${f1(y0 - w.h * .45)} ${f1(w.x + dx * .3)} ${f1(y0 - w.h * .8)} ${f1(w.x + dx)} ${f1(y0 - w.h * .92)}`);
        });
        // the fish
        const start = W * .82, span = W * .66, base = start - ((t * 18) % span);
        const surge = Math.sin(t * Math.PI * 2 / 1.6);
        const x = base + surge * 10, y = 78 + Math.sin(t * 1.3) * 8, fo = clamp((start - base) / 40, 0, 1) * clamp((base - (start - span)) / 40, 0, 1);
        f.style.opacity = String(fo);
        rot(tail, Math.sin(t * (surge < 0 ? 22 : 12)) * 16, 31, 0);
        f.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(Math.cos(t * 1.3) * 6)}) scale(1.5)`);
        const fcx = x + 30, fcy = y;
        // flow lines: short-lived tracers carried by the current, bending around the fish, with a wake behind it
        streaks.forEach(st => {
          const c = (t + st.ph) / st.life, n = Math.floor(c), u = c - n;
          const d = .04 + hash(st.i, n) * .9, y0 = SURF + 6 + d * (BED - SURF - 12), v = vel(d) * (.85 + hash(st.i, n + 7) * .3);
          const len = 26 + v * .32, hx = -60 + hash(n, st.i + 3) * (W + 80) + u * st.life * v;
          let pd = '';
          for (let j = 0; j <= 8; j++) {
            const px = hx - len + j * len / 8, dx = px - fcx, dy = y0 - fcy;
            let py = y0 + 2.6 * Math.sin(px * .045 - t * 3 + st.i);
            py += (dy >= 0 ? 1 : -1) * 13 * fo * Math.exp(-dx * dx / 3200 - dy * dy / 500);
            if (dx > 20 && Math.abs(dy) < 16) py += Math.sin(px * .16 - t * 9) * 3.2 * fo * Math.exp(-(dx - 20) / 90);
            pd += (j ? 'L' : 'M') + f1(px) + ' ' + f1(py);
          }
          st.e.setAttribute('d', pd);
          st.e.style.opacity = (Math.sin(Math.PI * u) * (.45 + .5 * (1 - d))).toFixed(2);
        });
        silt.forEach(p => {
          const sy = SURF + 4 + p.d * (BED - SURF - 6), sx = ((p.off + t * vel(p.d) * .9) % (W + 20)) - 10;
          p.e.setAttribute('cx', f1(sx)); p.e.setAttribute('cy', f1(sy + Math.sin(t * 1.7 + p.ph) * 3));
        });
        bubbles.forEach((bb, i) => {
          const q = (t * .7 + i / 4) % 1;
          bb.setAttribute('cx', f1(x + 62 + q * 90));
          bb.setAttribute('cy', f1(y - 4 - q * 22 + Math.sin(q * 9 + i) * 2));
          bb.setAttribute('r', f1(1 + q * 2));
          bb.style.opacity = String((1 - q) * fo);
        });
      },
      still() { this.frame(3); }
    };
  }

  /* Ship: a ship fights high seas, the stickman at the wheel, a shark circling */
  function shipScene() {
    const g = el('g', { class: 'scene' });
    const back = el('path', { class: 'wave-back' }, g);
    const sharkBack = el('g', {}, g);
    const mid = el('path', { class: 'wave-mid' }, g), midFoam = el('path', { class: 'foam soft' }, g);
    const ship = el('g', {}, g);
    el('line', { class: 'mast', x1: 2, y1: -4, x2: 2, y2: -58 }, ship);
    const sail = el('path', { class: 'sail' }, ship);
    el('path', { class: 'jib', d: 'M0 -52 L-24 -14 L0 -14 Z' }, ship);
    const flag = el('path', { class: 'flag' }, ship);
    el('line', { class: 'wheel-post', x1: 24, y1: -6, x2: 24, y2: -22 }, ship);
    const wheel = el('g', {}, ship);
    el('circle', { class: 'wheel', cx: 0, cy: 0, r: 5.5 }, wheel);
    el('path', { class: 'wheel', d: 'M-8 0 H8 M0 -8 V8 M-5.7 -5.7 L5.7 5.7 M-5.7 5.7 L5.7 -5.7' }, wheel);
    const crew = el('g', {}, ship);
    const m = stickman(crew); m.dir = -1;
    el('path', { class: 'hull', d: 'M-38 -6 L38 -6 L28 10 L-30 10 Z' }, ship);
    el('path', { class: 'hull-trim', d: 'M-35 -1 H35' }, ship);
    const front = el('path', { class: 'wave-front' }, g);
    const sharkFront = el('g', {}, g);
    const foam = el('path', { class: 'foam' }, g);
    const spray = Array.from({ length: 9 }, () => el('circle', { class: 'spray', r: 1.8 }, g));
    // shark fin, drawn moving right; y 0 is the waterline
    const shark = el('g', {}, sharkFront);
    el('ellipse', { class: 'fin-shadow', cx: -1, cy: 2.6, rx: 15, ry: 1.8 }, shark);
    const ripples = [0, 1, 2, 3, 4, 5].map(() => el('path', { class: 'ripple' }, shark));
    const trail = [0, 1, 2, 3, 4, 5].map(() => el('circle', { class: 'foam-blob' }, shark));
    const finG = el('g', {}, shark);
    el('path', { class: 'fin', d: 'M12 1 C9.5 -5 4.5 -13.5 -3.5 -21 C-4.6 -22 -6.4 -21.6 -6.6 -20 C-6.2 -13 -7.4 -5.5 -11 1 Z' }, finG);
    el('path', { class: 'fin-wet', d: 'M12 1 C11.4 -.4 10.8 -1.5 10.2 -2.6 Q0 -1.6 -9.9 -2.6 C-10.3 -1.2 -10.6 0 -11 1 Z' }, finG);
    el('path', { class: 'fin-edge', d: 'M10.4 -1.8 C8 -6.8 3.8 -13.9 -3.3 -20.4' }, finG);
    el('path', { class: 'fin-collar', d: 'M7.2 1.5 Q11.5 -4.2 18.4 .9 Q15 -.3 13 1.2 Q10.2 .1 7.2 1.5 Z' }, shark);
    el('path', { class: 'fin-collar soft', d: 'M-9 1.4 Q-12.5 -1.2 -16.5 1.2 Q-13 .5 -9 1.4 Z' }, shark);
    const spr = [0, 1, 2, 3].map(() => el('circle', { class: 'foam-blob', r: .8 }, shark));
    let near = true;
    function swell(t) { return 1 + 1.1 * Math.pow(Math.max(0, Math.sin(t * .45)), 4); }
    function wy(x, t, base, A, k, w, ph) {
      return base + A * swell(t) * Math.sin(k * x - w * t + ph) + A * .45 * Math.sin(k * 2.3 * x - w * 1.6 * t + ph * 2);
    }
    function wave(t, base, A, k, w, ph) {
      let d = `M0 ${H}`;
      for (let x = 0; x <= W + 12; x += 12) d += ` L${x} ${f1(wy(x, t, base, A, k, w, ph))}`;
      return d + ` L${W + 12} ${H} Z`;
    }
    // front sea: trochoidal (Gerstner) waves, sharp crests and wide troughs
    const FW = [{ A: 10, k: .026, w: 2.1, ph: 2.6 }, { A: 4.5, k: .061, w: 3.2, ph: .7 }];
    function gerst(x0, t, big) {
      let x = x0, y = 112, crest = 0;
      FW.forEach((c, i) => {
        const A = c.A * (i ? 1 : big), th = c.k * x0 - c.w * t + c.ph, D = Math.min(.5 / c.k, A * 1.5);
        x -= D * Math.sin(th); y -= A * Math.cos(th); if (!i) crest = Math.cos(th);
      });
      return [x, y, crest];
    }
    function frontY(x, t, big) { let x0 = x; for (let i = 0; i < 3; i++) x0 += x - gerst(x0, t, big)[0]; return gerst(x0, t, big)[1]; }
    return {
      g, ground: { y: 78, type: 'ripple' }, noLeaves: true, layout() {},
      frame(t) {
        const big = swell(t);
        back.setAttribute('d', wave(t, 76, 8, .028, 1.2, 0));
        mid.setAttribute('d', wave(t, 90, 11, .02, 1.6, 1.3));
        // whitecaps on the mid swell
        let md = '', on = false;
        for (let x = 0; x <= W + 12; x += 7) {
          const c = Math.sin(.02 * x - 1.6 * t + 1.3) < -.8;
          if (c) { md += `${on ? 'L' : 'M'}${x} ${f1(wy(x, t, 90, 11, .02, 1.6, 1.3) + 1.5)}`; on = true; } else on = false;
        }
        midFoam.setAttribute('d', md);
        let fd = `M-40 ${H}`, cd = ''; on = false;
        for (let x0 = -40; x0 <= W + 40; x0 += 7) {
          const [x, y, c] = gerst(x0, t, big);
          fd += ` L${f1(x)} ${f1(y)}`;
          if (c > .72) { cd += `${on ? 'L' : 'M'}${f1(x)} ${f1(y + 1.6)}`; on = true; } else on = false;
        }
        front.setAttribute('d', fd + ` L${W + 40} ${H} Z`);
        foam.setAttribute('d', cd);
        const sx = W * (W < 640 ? .5 : .45) + Math.sin(t * .35) * W * .05;
        const y = wy(sx, t, 90, 11, .02, 1.6, 1.3), y2 = wy(sx + 10, t, 90, 11, .02, 1.6, 1.3);
        const ang = clamp(Math.atan2(y2 - y, 10) * 180 / Math.PI * 1.5, -30, 30);
        place(ship, sx, y - 2, ` rotate(${f1(ang)})`);
        sail.setAttribute('d', `M4 -54 Q${f1(24 + Math.sin(t * 3) * 4)} -36 4 -16 Z`);
        flag.setAttribute('d', `M2 -58 L${f1(15 + Math.sin(t * 11) * 2.5)} ${f1(-61 + Math.sin(t * 11 + 1) * 1.5)} L2 -64 Z`);
        const steer = Math.sin(t * 1.9) * 40 - ang * 1.5;
        place(wheel, 24, -24, ` rotate(${f1(steer)})`);
        const strain = Math.sin(t * 3.8);
        limb(m.legL, 18 + strain * 4); limb(m.legR, -14 + strain * 4);
        m.busyR = true; limb(m.armL, 27 + strain * 6); limb(m.armR, 25 - strain * 6);
        m.face.setAttribute('transform', 'translate(-1.6 0)');
        place(crew, 31, -6, ` rotate(${f1(-ang * .55 + strain * 3)}) scale(.6)`);
        const p = (t % 2.2) / 2.2;
        spray.forEach((s2, i) => {
          const q = clamp(p * 1.5 - i * .045, 0, 1), a = -1.9 - i * .14, r = 22 + big * 14;
          s2.setAttribute('cx', f1(sx - 36 + Math.cos(a) * q * r));
          s2.setAttribute('cy', f1(y + Math.sin(a) * q * r + q * q * 26));
          s2.style.opacity = q > 0 && q < 1 ? String(1 - q) : '0';
        });
        // shark circles the ship: near side in front (bigger, lower), far side behind it; dives at the turns
        const th = t * 2 * Math.PI / 10, R = Math.min(W * .32, 300), cs = Math.cos(th), sn = Math.sin(th);
        const isNear = sn > 0, vis = clamp(Math.abs(sn) * 2.4, 0, 1);
        if (isNear !== near) { (isNear ? sharkFront : sharkBack).appendChild(shark); near = isNear; }
        const kx = sx + R * cs, sc = (W < 640 ? .9 : 1.2) * (near ? 1 : .62);
        const ky = near ? frontY(kx, t, big) : wy(kx, t, 76, 8, .028, 1.2, 0);
        place(shark, kx, ky, ` scale(${f1(near ? -sc : sc)} ${f1(sc)})`);
        // the fin sinks into the water (shrinks from the waterline) when the shark dives at the turns
        finG.setAttribute('transform', `scale(1 ${(vis * (.92 + .08 * Math.sin(t * 3))).toFixed(2)})`);
        shark.style.opacity = Math.min(1, vis * 1.6).toFixed(2);
        // foam left behind the fin, and spray thrown off its front edge
        trail.forEach((c, i) => {
          const q = (t * 1.1 + i / trail.length) % 1;
          c.setAttribute('cx', f1(-12 - q * 36)); c.setAttribute('cy', f1(.9 + Math.sin(q * 7 + i) * 1.3));
          c.setAttribute('r', f1(.9 + q * 1.7)); c.style.opacity = ((1 - q) * .75).toFixed(2);
        });
        ripples.forEach((r, i) => {   // small ripples fanning out behind the fin
          const q = (t * .9 + i / ripples.length) % 1, side = i % 2 ? 1 : -1, x = -9 - q * 38, y = .9 + side * (.4 + q * 4.5), w = 2.2 + q * 4.5;
          r.setAttribute('d', `M${f1(x - w)} ${f1(y)} Q${f1(x)} ${f1(y - 1.6 - q)} ${f1(x + w)} ${f1(y)}`);
          r.style.opacity = ((1 - q) * .8).toFixed(2);
        });
        spr.forEach((c, i) => {
          const q = (t * 1.7 + i / spr.length) % 1;
          c.setAttribute('cx', f1(15 + q * 8)); c.setAttribute('cy', f1(-1.5 - q * 6.5 + q * q * 9));
          c.style.opacity = (1 - q).toFixed(2);
        });
      },
      still() { this.frame(3.4); }
    };
  }

  /* Bicycle: rides past and waves goodbye */
  function bikeScene() {
    const g = el('g', { class: 'scene' });
    el('line', { class: 'floor', x1: 0, y1: FLOOR, x2: '100%', y2: FLOOR }, g);
    const bike = el('g', {}, g), RW = 15, HIP = [-9, -39], LEAN = 14, R = Math.PI / 180;
    const SPOKES = 'M-13.5 0 H13.5 M0 -13.5 V13.5 M-9.5 -9.5 L9.5 9.5 M-9.5 9.5 L9.5 -9.5';
    const wheel = (x, y) => {
      const w = el('g', { transform: `translate(${x} ${y})` }, bike);
      el('circle', { class: 'bk-tyre', r: RW }, w);
      const sp = el('path', { class: 'bk-spoke', d: SPOKES }, w);
      el('circle', { class: 'bk-hub', r: 1.8 }, w);
      return sp;
    };
    const spokes = [wheel(-24, -15), wheel(25, -15)];
    el('path', { class: 'bk-frame', d: 'M-24 -15 L-3 -17 L18 -35 M-3 -17 L-8 -36 M-24 -15 L-7 -33 L19 -36 M25 -15 L18.5 -38 L17.5 -45' }, bike);
    el('path', { class: 'bk-bar', d: 'M17.5 -45 Q15 -47.5 10.5 -46.5' }, bike);
    el('line', { class: 'bk-saddle', x1: -14, y1: -38, x2: -4, y2: -38.5 }, bike);
    el('circle', { class: 'bk-ring', cx: -3, cy: -17, r: 4.2 }, bike);
    const crank = el('path', { class: 'bk-crank' }, bike);
    const rider = el('g', {}, bike), m = stickman(rider);
    m.tilt = LEAN; m.ikLegL.classList.add('far-limb');
    // a point on the bike -> the rider's own coordinates (hip at 0 -28, leaning forward)
    const cs = Math.cos(LEAN * R), sn = Math.sin(LEAN * R);
    const local = (x, y) => { const dx = x - HIP[0], dy = y - HIP[1]; return { x: dx * cs + dy * sn, y: -dx * sn + dy * cs - 28 }; };
    const GRIP = local(11, -46.5), GE = bend(0, -50, GRIP.x, GRIP.y, 11, 0, 1);
    const speed = () => W < 640 ? 70 : 92;
    return {
      g, ground: { y: FLOOR, type: 'splash' }, layout() {},
      frame(t) {
        const v = speed(), c = t % ((W + 170) / v + 1.2), x = -80 + c * v;
        place(bike, x, FLOOR);
        spokes.forEach(s => s.setAttribute('transform', `rotate(${f1((x / RW / R) % 360)})`));
        const a = x / RW * .62, bob = Math.sin(a * 2) * .5;
        const P = [0, Math.PI].map(o => [-3 + Math.cos(a + o) * 6.5, -17 + Math.sin(a + o) * 6.5]);
        crank.setAttribute('d', P.map(([px, py]) => `M-3 -17 L${f1(px)} ${f1(py)} M${f1(px - 3)} ${f1(py)} h6`).join(''));
        place(rider, HIP[0], HIP[1] + bob, ` rotate(${LEAN}) translate(0 28)`);
        m.foot.L = local(P[0][0], P[0][1] - 1 - bob); m.foot.R = local(P[1][0], P[1][1] - 1 - bob);
        // left hand on the bar; right hand leaves the bar to wave bye as he passes
        m.busyR = true;
        m.hand.L = { x: GRIP.x, y: GRIP.y };
        const z0 = W * (RAIN ? .38 : .2), z1 = W * (RAIN ? .66 : .84);
        const w = clamp((x - z0) / 40, 0, 1) * clamp((z1 - x) / 40, 0, 1);
        const aw = (14 + Math.sin(t * 10) * 26) * R, hx = 13 + Math.sin(aw) * 11, hy = -60 - Math.cos(aw) * 11;
        m.hand.R = { x: lerp(GRIP.x, hx, w), y: lerp(GRIP.y, hy, w), ex: lerp(GE[0], 13, w), ey: lerp(GE[1], -60, w) };
        m.face.setAttribute('transform', `translate(${f1(1.6 - w * 1.2)} 0)`);
      },
      still() { this.frame((W * .5 + 80) / speed()); }
    };
  }

  const scenes = {
    about: teacher('M8 30 L14 30 L17 22 L21 38 L25 16 L29 34 L33 26 L37 30 L44 30 L48 24 L52 34 L56 28 L62 30'),
    photos: tigerScene(),
    achievements: fishScene(),
    contact: shipScene(),
    ask: bikeScene()
  };
  let cur = null, t0 = 0;
  function layoutAll() {
    W = stage.clientWidth || W;
    OFF = Math.max(40, (stage.clientHeight || 170) - 130); world.setAttribute('transform', `translate(0 ${OFF})`);
    Object.values(scenes).forEach(s => s.layout());
  }
  function render(now) {
    MEN.forEach(m => { m.hand.L = m.hand.R = m.foot.L = m.foot.R = null; m.busyR = false; });
    if (cur) { if (still) cur.still(); else cur.frame((now - t0) / 1000); }
    if (window.__wx) window.__wx(still ? 2 : now / 1000);
    MEN.forEach(applyHands);
  }
  window.setScene = id => {
    const s = scenes[id] || scenes.about;
    Object.values(scenes).forEach(x => { x.g.style.display = x === s ? '' : 'none'; });
    cur = s; t0 = performance.now();
    render(t0);
  };
  layoutAll();
  window.addEventListener('resize', () => { layoutAll(); if (still) render(0); });
  const sel = document.querySelector('[role="tab"][aria-selected="true"]');
  window.setScene(sel ? sel.getAttribute('aria-controls') : 'about');
  if (!still) {
    const loop = now => { render(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  /* ---------- Live weather for Haliyal (Open-Meteo), drawn above the scene ---------- */
  const qs = new URLSearchParams(location.search);
  function istNow() {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'numeric', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const g = k => +((p.find(x => x.type === k) || {}).value || 0);
    return { d: g('day'), m: g('month'), h: g('hour') };
  }
  function seasonNow() {
    const o = qs.get('season'); if (['winter', 'autumn', 'monsoon', 'summer'].includes(o)) return o;
    const { m } = istNow();
    return (m === 12 || m <= 2) ? 'winter' : (m === 10 || m === 11) ? 'autumn' : (m >= 6 && m <= 9) ? 'monsoon' : 'summer';
  }
  // where the Moon is in its 29.53-day cycle: 0 new, .25 first quarter, .5 full, .75 last quarter
  // (counted from the new moon of 6 Jan 2000, 18:14 UTC; within about half a day of the true phase)
  function moonPhase() {
    const o = qs.get('moon'), named = { new: 0, crescent: .12, first: .25, gibbous: .38, full: .5, waning: .62, last: .75, old: .88 };
    if (Object.prototype.hasOwnProperty.call(named, o)) return named[o];
    if (o !== null && o !== '' && isFinite(o)) return ((+o % 1) + 1) % 1;   // preview any phase, e.g. ?moon=0.3
    return (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1;
  }
  // lit part of a moon of radius R: the lit-side half disc, closed by the elliptical terminator
  // (lit on the right while waxing, on the left while waning, as seen from India)
  function moonLit(R, ph) {
    const k = Math.cos(2 * Math.PI * ph), waxing = ph < .5;
    return `M0 ${-R}A${R} ${R} 0 0 ${waxing ? 1 : 0} 0 ${R}A${f1(R * Math.abs(k))} ${R} 0 0 ${(k > 0) === waxing ? 0 : 1} 0 ${-R}Z`;
  }
  const WX = { kind: 'sunny', rain: 'rain', day: true, windy: false, text: '', season: seasonNow() };
  const DESC = { 0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'rain showers', 81: 'rain showers', 82: 'heavy showers', 85: 'snow showers', 86: 'snow showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail' };
  function kindOf(c) {
    if (c >= 95) return 'thunder';
    if ((c >= 51 && c <= 67) || (c >= 71 && c <= 77) || (c >= 80 && c <= 86)) return 'rain';
    if (c === 3 || c === 45 || c === 48) return 'cloudy';
    if (c === 2) return 'partly';
    return 'sunny';
  }
  const rainOf = c => [51, 53, 55, 56, 57].includes(c) ? 'drizzle' : [65, 67, 75, 82, 86, 95, 96, 99].includes(c) ? 'heavy' : 'rain';
  const R0 = Math.PI / 180;

  // sky layer (behind the scene) and effects layer (in front)
  const skyLayer = el('g', {}, skyG), wxBack = el('rect', { class: 'wx-back', rx: 9, height: 19 }, skyG), wxLabel = el('text', { class: 'wx-label', x: 16, y: 15 }, skyG);
  let wxKey = '';
  let sun = null, rays = [], moon = null, stars = [], clouds = [], meteor = null, starKey = '', wolf = null;
  // 2D cartoon clouds: puffs (x, y, r) along the top and a flat bottom at B
  const SHAPES = [
    { c: [[-20, 0, 9], [-7, -7, 12.5], [9, -5, 11], [21, 0, 8]], B: 8 },                                 // classic
    { c: [[-17, 1, 8], [-6, -7, 11], [8, -11, 13], [21, -3, 9.5], [30, 2, 6.5]], B: 8 },                 // tall
    { c: [[-31, 2, 6.5], [-20, -2, 8.5], [-7, -4, 10], [7, -3, 9.5], [20, -1, 8.5], [31, 2, 6.5]], B: 7 }, // long, flat
    { c: [[-10, 1, 6], [0, -3, 8], [10, 1, 6]], B: 6 },                                                    // small
    { c: [[-31, 0, 10], [-17, -9, 13], [0, -14, 15.5], [17, -9, 13], [31, 0, 10]], B: 9 }               // storm
  ];
  // one smooth outline: the upper edge of the puffs, joined where neighbours cross, closed by the flat bottom
  function cloudOutline(c, B) {
    const ang = (cx, cy, x, y) => Math.atan2(y - cy, x - cx);
    const [x0, y0, r0] = c[0];
    let px = x0 - Math.sqrt(Math.max(0, r0 * r0 - (B - y0) ** 2)), py = B, d = `M${f1(px)} ${f1(py)}`;
    c.forEach(([x, y, r], i) => {
      let nx, ny;
      if (i < c.length - 1) {
        const [x2, y2, r2] = c[i + 1], dx = x2 - x, dy = y2 - y, D = Math.hypot(dx, dy);
        const a = (r * r - r2 * r2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, r * r - a * a)), mx = x + a * dx / D, my = y + a * dy / D;
        const p1 = [mx + h * dy / D, my - h * dx / D], p2 = [mx - h * dy / D, my + h * dx / D];
        [nx, ny] = p1[1] < p2[1] ? p1 : p2;
      } else { nx = x + Math.sqrt(Math.max(0, r * r - (B - y) ** 2)); ny = B; }
      let sw = ang(x, y, nx, ny) - ang(x, y, px, py); sw = ((sw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      d += `A${f1(r)} ${f1(r)} 0 ${sw > Math.PI ? 1 : 0} 1 ${f1(nx)} ${f1(ny)}`; px = nx; py = ny;
    });
    return d + 'Z';
  }
  SHAPES.forEach((sh, i) => {
    sh.d = cloudOutline(sh.c, sh.B);
    sh.top = Math.max(...sh.c.map(([, y, r]) => r - y));
    el('path', { d: sh.d }, el('clipPath', { id: 'cloud-clip-' + i }, defs));
  });
  // [shape, size, height, layer (1 = near, 0 = far)]
  const SKY = {
    sunny: ['k-white', [[0, .8, 24, 1], [3, .9, 18, 0], [3, .75, 30, 1]]],
    partly: ['k-white', [[0, 1, 24, 1], [1, .8, 30, 0], [3, 1, 16, 0], [2, .85, 22, 1], [0, .85, 28, 1]]],
    cloudy: ['k-grey', [[2, 1.15, 22, 1], [1, 1.05, 32, 0], [0, 1.25, 24, 1], [2, .95, 18, 0], [1, 1.15, 30, 1], [0, .9, 16, 0]]],
    rain: ['k-dark', [[1, 1.3, 34, 1], [2, 1.1, 18, 0], [0, 1.4, 26, 1], [2, 1.25, 20, 0], [1, 1.3, 34, 1], [0, 1.05, 16, 0]]],
    thunder: ['k-storm', [[4, 1.2, 36, 1], [2, 1.1, 16, 0], [4, 1.3, 38, 1], [1, 1.05, 28, 0], [4, 1.25, 36, 1], [2, 1, 22, 0]]]
  };
  // flat 2D shading: darker underside, lit puffs, a curved highlight on each puff, thin outline
  function cloud(kind, shape, s, far) {
    const sh = SHAPES[shape], g = el('g', { class: 'cloud ' + kind }, skyLayer), clip = `url(#cloud-clip-${shape})`;
    if (far) g.setAttribute('opacity', '.62');
    el('path', { class: 'cl-sh', d: sh.d }, g);
    const lit = el('g', { 'clip-path': clip }, g);
    sh.c.forEach(([x, y, r]) => el('circle', { class: 'cl-mn', cx: x, cy: y - 3, r: f1(r * .97) }, lit));
    sh.c.forEach(([x, y, r]) => el('path', { class: 'cl-rim', 'vector-effect': 'non-scaling-stroke',
      d: `M${f1(x - r * .62)} ${f1(y - 3 - r * .2)} A${f1(r * .7)} ${f1(r * .7)} 0 0 1 ${f1(x + r * .1)} ${f1(y - 3 - r * .68)}` }, lit));
    el('path', { class: 'cl-o', d: sh.d, 'vector-effect': 'non-scaling-stroke' }, g);
    return { g, s };
  }
  /* ---------- Night: glowing stars that come and go over the header video ---------- */
  // Kept off the eyes, the text and the scene strip, so they read as starlight, not specks on the face.
  const heroEl = document.querySelector('header.monitor'), glowCv = document.getElementById('hero-stars'), gx = glowCv && glowCv.getContext('2d');
  const glow = { on: 0, list: [], next: 0, w: 0, h: 0, avoid: [], seen: true, drawn: false };
  function fitGlow() {
    if (!gx) return;
    const r = heroEl.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    glow.w = r.width; glow.h = r.height;
    glowCv.width = Math.round(r.width * dpr); glowCv.height = Math.round(r.height * dpr);
    gx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const box = (e, p) => { const b = e.getBoundingClientRect(); return [b.left - r.left - p, b.top - r.top - p, b.right - r.left + p, b.bottom - r.top + p]; };
    glow.avoid = [...heroEl.querySelectorAll('.monitor-top > *, .hero-id, .hero .lead, .hero .role')].map(e => box(e, 16));
    glow.avoid.push(box(heroEl.querySelector('.stage'), 0));
    // brows, eyes and nose in the video frame (object-fit: cover, positioned 50% 32%)
    const v = document.getElementById('hero-video'), vw = (v && v.videoWidth) || 1280, vh = (v && v.videoHeight) || 720;
    const k = Math.max(r.width / vw, r.height / vh), ox = (r.width - vw * k) * .5, oy = (r.height - vh * k) * .32;
    glow.avoid.push([ox + .14 * vw * k, oy + .16 * vh * k, ox + .89 * vw * k, oy + .62 * vh * k]);
    glow.list = []; glow.drawn = true;
  }
  if (gx) {
    fitGlow();
    if ('ResizeObserver' in window) new ResizeObserver(fitGlow).observe(heroEl); else window.addEventListener('resize', fitGlow);
    window.addEventListener('load', fitGlow);
    const hv = document.getElementById('hero-video'); if (hv) hv.addEventListener('loadedmetadata', fitGlow);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { glow.seen = es[0].isIntersecting; }).observe(heroEl);
  }
  function glowFrame(t) {
    if (!gx) return;
    if (!glow.on || !glow.seen) { if (glow.drawn) { gx.clearRect(0, 0, glow.w, glow.h); glow.drawn = false; glow.list = []; } return; }
    const want = Math.round(clamp(glow.w * glow.h / 42000, 4, 12) * glow.on);
    if (glow.list.length < want && t >= glow.next) {
      glow.next = t + .4;
      for (let n = 0; n < 16; n++) {   // look for a free spot
        const x = 10 + Math.random() * (glow.w - 20), y = 10 + Math.random() * (glow.h - 20);
        if (glow.avoid.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) continue;
        if (glow.list.some(q => Math.hypot(q.x - x, q.y - y) < 80)) continue;
        const tint = Math.random();
        glow.list.push({ x, y, t0: t, life: 2.8 + Math.random() * 2.6, s: 1.5 + Math.random() * 1.7, rot: Math.random() * 90,
          c: tint < .2 ? '255,228,186' : tint < .42 ? '206,226,255' : '255,255,255' });
        break;
      }
    }
    gx.clearRect(0, 0, glow.w, glow.h);
    gx.globalCompositeOperation = 'lighter';   // light adds up, like real glow
    glow.list = glow.list.filter(q => {
      const p = (t - q.t0) / q.life; if (p >= 1 || p < 0) return false;
      const a = Math.pow(Math.sin(Math.PI * p), 1.6) * (glow.on < 1 ? .6 : 1), R = q.s * 7.5;
      const halo = gx.createRadialGradient(q.x, q.y, 0, q.x, q.y, R);
      halo.addColorStop(0, `rgba(${q.c},${f1(.7 * a)})`); halo.addColorStop(.22, `rgba(${q.c},${f1(.22 * a)})`); halo.addColorStop(1, `rgba(${q.c},0)`);
      gx.fillStyle = halo; gx.beginPath(); gx.arc(q.x, q.y, R, 0, 7); gx.fill();
      // four slim rays that stretch out as the star brightens, turning slowly
      const L = q.s * (3 + 6.5 * a), w = q.s * .32, ang = (q.rot + p * 35) * R0;
      gx.fillStyle = `rgba(${q.c},${f1(.85 * a)})`; gx.beginPath();
      for (let i = 0; i < 4; i++) {
        const u = ang + i * Math.PI / 2, cx = Math.cos(u), cy = Math.sin(u);
        gx.moveTo(q.x - cy * w, q.y + cx * w); gx.lineTo(q.x + cx * L, q.y + cy * L); gx.lineTo(q.x + cy * w, q.y - cx * w);
      }
      gx.fill();
      gx.fillStyle = `rgba(255,255,255,${f1(a)})`; gx.beginPath(); gx.arc(q.x, q.y, q.s * .55, 0, 7); gx.fill();
      return true;
    });
    gx.globalCompositeOperation = 'source-over';
    glow.drawn = true;
  }

  // night sky: glittering stars (twinkles, quick glints and spinning sparkles), now and then a shooting star
  const SPARK = 'M0 -5 L.8 -.8 L5 0 L.8 .8 L0 5 L-.8 .8 L-5 0 L-.8 -.8 Z';
  gradH('meteor-grad', [[0, '#FFFFFF', .95], [1, '#BFD8FF', 0]]);
  function starField(faint) {
    for (let i = 0; i < 110; i++) {
      const tint = hash(i, 6.2), fill = tint < .14 ? '#FFE6BF' : tint < .28 ? '#D2E4FF' : '#FFFFFF';
      const kind = i % 7 === 3 ? 'spark' : hash(i, 9.1) < .25 ? 'glint' : '';
      const e = el('g', { fill, 'fill-opacity': f1((.7 + .3 * hash(i, 4.4)) * (faint ? .45 : 1)) }, skyLayer);   // placed each resize
      let s;
      if (kind === 'spark') {
        s = el('g', { class: 'star spark' }, e);
        el('circle', { r: 4.2, 'fill-opacity': faint ? .07 : .16 }, s);
        el('path', { d: SPARK }, s);
        el('circle', { r: 1.1 }, s);
      } else s = el('circle', { class: kind ? 'star ' + kind : 'star', r: f1(.65 + .85 * hash(i, 5.1) ** 2) }, e);
      s.style.animationDuration = f1((kind === 'spark' ? 2.4 : kind === 'glint' ? 3.2 : 2.2) + 3.3 * hash(i, 7.7)) + 's';
      s.style.animationDelay = '-' + f1(hash(i, 8.8) * 7) + 's';   // start out of step with each other
      stars.push({ e, fx: hash(i, 2.2), fy: hash(i, 3.3) ** 1.5 });   // more stars high up, fewer near the horizon
    }
    if (faint) return;   // no shooting stars through cloud cover
    meteor = el('g', { style: 'display:none' }, skyLayer);
    el('path', { d: 'M0 0 L-64 -1.1 L-64 1.1 Z', fill: 'url(#meteor-grad)' }, meteor);
    el('circle', { class: 'meteor-head', r: 1.3 }, meteor);
  }

  // the Moon, drawn in its real phase, with its dark seas showing on the lit part
  const MOON_R = 16, moonClip = el('path', {}, el('clipPath', { id: 'moon-lit' }, defs));
  const MARIA = [[-5, -6, 4.2], [3, -6, 2.8], [5.5, .5, 3.4], [10.5, -2.5, 1.8], [-8.5, 1.5, 4.6], [-2, 7, 2.6], [8, 5, 2]];
  function buildMoon(ph) {
    const lit = (1 - Math.cos(2 * Math.PI * ph)) / 2, d = moonLit(MOON_R, ph);
    moon = el('g', {}, skyLayer);
    el('circle', { class: 'moon-glow', r: f1(MOON_R * 2), 'fill-opacity': f1(.07 * lit) }, moon);
    el('circle', { class: 'moon-glow', r: f1(MOON_R * 1.4), 'fill-opacity': f1(.04 + .12 * lit) }, moon);
    el('circle', { class: 'moon-dark', r: MOON_R }, moon);   // the unlit part still hides the stars behind it
    el('path', { class: 'moon', d }, moon);
    moonClip.setAttribute('d', d);
    const seas = el('g', { 'clip-path': 'url(#moon-lit)' }, moon);
    MARIA.forEach(([cx, cy, r]) => el('circle', { class: 'moon-mare', cx, cy, r }, seas));
    el('circle', { class: 'moon-mare crater', cx: -2.5, cy: 11.5, r: 1.1 }, seas);
  }

  // full-moon nights: a wolf stands on a rocky mound and howls at the Moon, lit from the Moon's side.
  // Wolf outline: "Wolf howling", public domain (CC0), https://freesvg.org/wolf-howling (traced; fur added)
  const WOLF_D = 'M339 107L341 108L401 197L437 211L454 223L462 232L622 484L620 485L593 485L572 483L558 480L534 470L520 461L508 451L505 446L507 403L565 450L506 377L502 372L500 375L500 375Q509 391 508 404L496 388L496 388Q505 405 504 418L491 404L491 404Q499 416 498 426L489 413L489 413Q505 437 504 456L485 426L485 426L485 426Q492 436 493 445L483 439L483 439Q488 447 489 455L481 452L481 452Q494 467 496 480L480 463L480 463Q498 483 500 500L478 473L478 473Q488 485 489 495L477 483L477 483L477 483Q484 493 485 503L476 499L476 499Q489 514 491 528L474 516L474 516Q485 529 486 541L473 534L473 534L473 534Q488 547 491 560L473 545L473 545Q488 559 491 573L473 561L473 561Q485 573 487 585L473 577L473 577L475 602L479 627L483 642L487 654L487 654Q498 658 503 664L491 663L491 663Q506 668 513 677L497 675L497 675L497 675Q514 677 523 685L504 684L504 684Q517 686 523 692L508 691L508 691L508 691Q536 690 551 701L518 702L518 702L518 702Q543 698 558 706L527 710L527 710L527 710Q541 709 551 714L543 721L543 721L543 721Q551 718 558 719L551 724L551 724Q564 722 574 724L572 733L572 733L572 733Q588 722 602 722L588 736L588 736Q600 728 610 728L600 739L600 739Q613 729 625 729L611 741L611 741L611 741Q619 736 627 735L627 742L627 742Q636 734 644 732L637 742L637 742Q645 734 654 733L647 743L647 743L647 743Q656 734 664 732L660 742L660 742Q669 732 678 730L671 742L671 742Q683 727 696 723L685 741L685 741Q696 726 708 722L695 740L695 740Q702 732 711 730L707 740L707 740Q717 729 727 727L722 739L722 739Q738 717 754 712L733 738L733 738L733 738Q751 720 768 717L746 739L746 739Q760 726 773 724L760 740L760 740L760 740Q769 735 778 736L775 743L775 743Q790 733 803 733L790 746L790 746L790 746Q807 736 820 738L802 750L802 750Q814 744 824 745L814 754L814 754L814 754Q828 749 838 752L827 760L827 760Q838 758 847 760L842 767L842 767L842 767Q861 763 874 769L856 776L856 776Q873 773 885 777L867 784L867 784Q882 779 892 783L873 788L873 788L873 788Q890 786 900 792L882 796L882 796Q898 795 908 801L893 806L893 806Q908 803 917 808L899 811L899 811L952 840L952 840Q964 837 973 839L963 846L963 846Q977 842 987 845L977 853L977 853L1004 864L1041 876L1079 884L1116 888L1162 888L1206 883L1253 872L1292 858L1341 833L1369 814L1401 789L1426 763L1438 749L1470 705L1471 705L1482 790L1484 826L1484 826Q1489 830 1491 830L1474 836L1474 836Q1488 840 1494 838L1467 844L1467 844Q1479 849 1484 848L1456 855L1456 855Q1469 860 1474 857L1448 863L1448 863Q1456 868 1460 868L1437 874L1437 874Q1449 880 1454 878L1426 886L1426 886Q1436 891 1440 890L1414 898L1414 898Q1430 902 1437 898L1409 903L1409 903L1481 860L1480 870L1475 894L1475 894Q1483 909 1482 922L1471 906L1471 906Q1475 917 1474 926L1466 920L1466 920Q1474 935 1473 947L1462 932L1462 932L1462 932Q1468 950 1465 962L1456 945L1456 945Q1458 955 1455 962L1449 958L1449 958Q1455 973 1453 984L1445 966L1445 966L1445 966Q1465 969 1473 964L1437 978L1437 978Q1450 981 1455 978L1430 989L1430 989Q1440 990 1444 987L1426 994L1426 994L1426 994Q1432 997 1434 996L1419 1002L1419 1002Q1432 1006 1437 1003L1412 1011L1412 1011L1412 1011Q1437 1017 1449 1012L1404 1019L1404 1019Q1413 1023 1416 1022L1396 1028L1396 1028Q1411 1032 1418 1029L1389 1035L1389 1035L1389 1035Q1408 1043 1418 1040L1382 1041L1382 1041Q1390 1047 1393 1046L1370 1050L1370 1050L1370 1050Q1372 1065 1377 1069L1354 1046L1354 1046Q1355 1059 1359 1063L1339 1042L1339 1042Q1341 1055 1346 1059L1329 1040L1329 1040Q1331 1057 1337 1061L1313 1036L1313 1036Q1319 1061 1330 1068L1301 1033L1301 1033Q1304 1046 1309 1050L1292 1031L1292 1031Q1294 1044 1299 1048L1282 1029L1282 1029Q1282 1040 1285 1042L1266 1025L1266 1025L1338 1069L1337 1071L1337 1071Q1351 1082 1359 1081L1327 1076L1327 1076Q1341 1086 1349 1085L1320 1079L1320 1079L1320 1079Q1333 1090 1342 1090L1310 1083L1310 1083Q1316 1091 1319 1092L1296 1089L1296 1089L1296 1089Q1301 1097 1305 1098L1284 1093L1284 1093Q1294 1103 1301 1103L1277 1095L1277 1095L1277 1095Q1286 1107 1293 1109L1266 1097L1266 1097Q1273 1107 1279 1108L1257 1099L1257 1099Q1263 1112 1268 1114L1236 1103L1236 1103L1236 1103Q1239 1111 1241 1112L1225 1103L1225 1103Q1231 1115 1236 1117L1214 1104L1214 1104Q1219 1116 1223 1118L1199 1105L1199 1105Q1207 1118 1214 1120L1190 1105L1190 1105L1190 1105Q1192 1115 1195 1117L1177 1104L1177 1104Q1179 1115 1182 1117L1160 1102L1160 1102L1160 1102Q1165 1121 1172 1126L1143 1099L1143 1099L1143 1099Q1141 1111 1144 1116L1138 1095L1138 1095L1138 1095Q1128 1111 1129 1119L1129 1081L1129 1081Q1122 1090 1122 1093L1121 1068L1121 1068Q1113 1079 1114 1084L1114 1056L1114 1056Q1107 1064 1106 1067L1105 1042L1105 1042Q1099 1048 1098 1050L1096 1029L1096 1029Q1091 1033 1090 1034L1088 1016L1088 1016Q1081 1024 1081 1028L1080 1003L1080 1003Q1069 1027 1072 1041L1077 998L1077 998L1106 1086L1106 1088L1103 1088L1103 1088Q1102 1100 1104 1103L1086 1081L1086 1081L1086 1081Q1084 1089 1086 1091L1076 1076L1076 1076Q1072 1081 1071 1082L1058 1066L1058 1066L1020 1039L984 1003L984 1003Q977 1013 977 1017L975 990L975 990Q969 1001 970 1006L970 983L970 983Q960 997 962 1005L960 969L960 969Q955 975 956 977L954 961L954 961L953 1028L951 1046L943 1077L924 1119L921 1131L920 1142L923 1163L931 1182L1010 1319L995 1377L988 1401L871 1401L862 1400L853 1395L843 1385L839 1377L837 1365L838 1356L841 1348L847 1340L853 1334L866 1329L884 1326L894 1320L900 1313L904 1303L904 1290L901 1281L885 1255L867 1230L849 1212L802 1178L789 1164L779 1147L768 1112L769 1106L773 1100L783 1093L802 1087L853 1077L870 1071L881 1065L892 1056L902 1042L907 1029L909 1018L887 1037L861 1053L833 1063L773 1079L761 1086L752 1097L751 1104L792 1299L729 1399L724 1401L593 1400L589 1399L583 1381L583 1363L586 1350L596 1335L604 1328L617 1323L626 1322L656 1321L668 1319L679 1315L691 1307L706 1290L709 1270L708 1253L706 1242L702 1229L692 1212L682 1199L666 1183L625 1148L606 1128L593 1107L585 1091L575 1066L570 1047L566 1020L566 994L571 964L578 944L589 923L599 909L599 909Q607 925 605 932L610 896L610 896Q618 916 614 925L618 887L618 887L608 895L608 895Q607 908 601 917L595 908L595 908L595 908Q596 920 592 928L587 919L587 919Q587 932 582 941L576 933L576 933L576 933Q581 948 578 958L570 945L570 945Q573 956 571 964L565 954L565 954Q569 965 567 973L562 960L562 960L553 989L549 1015L548 1037L550 1059L556 1089L568 1123L556 1112L546 1097L538 1079L532 1059L527 1026L527 1005L529 984L534 959L534 959Q534 965 534 966L524 956L524 956L524 956Q528 966 531 968L509 957L509 957L509 957Q514 966 516 967L493 961L493 961L493 961Q489 974 482 979L483 966L483 966L483 966Q482 985 474 994L473 974L473 974L473 974Q474 985 470 993L466 983L466 983L466 983Q470 997 467 1007L460 993L460 993L457 1003L456 1021L467 1083L470 1120L470 1152L468 1190L469 1250L477 1302L490 1355L489 1371L483 1384L478 1390L469 1397L461 1400L399 1400L387 1398L373 1392L364 1383L360 1373L360 1361L361 1355L368 1343L372 1339L381 1334L393 1332L404 1327L410 1318L411 1306L396 1228L385 1186L375 1158L359 1130L376 1064L379 1045L380 1008L377 978L375 973L359 966L337 949L351 1023L354 1047L356 1083L354 1129L342 1208L339 1248L341 1302L348 1353L346 1368L341 1379L335 1388L324 1396L314 1400L254 1400L245 1399L228 1393L224 1390L219 1384L216 1375L216 1367L221 1351L233 1338L241 1334L253 1332L259 1328L263 1323L268 1310L273 1281L272 1250L268 1207L258 1144L244 1076L230 1018L212 954L187 882L187 882Q174 904 176 917L182 874L182 874Q173 887 174 894L177 865L177 865Q169 875 169 880L170 851L170 851Q163 855 162 856L161 835L161 835L161 835Q154 842 154 846L157 826L157 826Q146 837 145 842L150 808L150 808L150 808Q137 818 136 825L145 792L145 792Q134 804 133 812L143 785L143 785L143 785Q133 792 132 797L141 774L141 774Q125 786 123 796L139 763L139 763Q126 771 124 778L136 747L136 747Q121 759 120 769L135 739L135 739L135 739Q122 746 119 751L134 724L134 724L134 724Q121 729 119 735L134 712L134 712Q127 714 125 717L135 701L135 701Q110 714 105 728L135 691L135 691L135 691Q116 697 112 705L137 678L137 678Q117 685 112 694L139 666L139 666Q129 669 127 672L140 657L140 657L140 657Q121 660 115 668L143 645L143 645Q132 647 129 650L147 635L147 635Q136 636 133 639L150 624L150 624Q130 628 124 636L153 614L153 614L153 614Q137 613 131 617L160 599L160 599Q129 601 118 613L166 588L166 588Q154 587 150 590L170 578L170 578L170 578Q161 575 158 576L178 566L178 566Q162 563 156 567L186 554L186 554L186 554Q166 549 157 554L194 545L194 545Q181 541 175 544L201 536L201 536Q186 530 179 533L213 522L213 522L213 522Q197 516 190 519L221 515L221 515Q210 508 205 510L233 504L233 504L233 504Q226 499 222 500L240 499L240 499Q234 494 231 494L250 491L250 491Q238 484 231 486L260 484L260 484L260 484Q253 478 250 479L268 479L268 479Q242 463 226 466L280 473L280 473Q273 467 270 467L289 467L289 467Q280 461 274 462L295 464L295 464L308 454L323 437L333 418L339 393L339 373L337 359L330 340L315 315L308 299L302 275L302 260L306 240L312 226L317 220L346 271L313 184L311 175L311 158L317 136L329 117ZM422 241 L436 257 L448 274 L457 294 L444 276 L431 280 L426 279 L421 274 L421 273 L427 273 L428 267 L433 264 L433 262 L431 258 L425 254Z';
  const WOLF_ROCK = 'M-70 1640 L-48 1600 L-30 1584 L-8 1552 L24 1530 L40 1504 L72 1486 L96 1458 L128 1430 L160 1414 L214 1404 L300 1406 L392 1399 L470 1405 L560 1401 L660 1404 L760 1402 L852 1408 L912 1418 L948 1440 L986 1452 L1012 1478 L1040 1500 L1060 1528 L1092 1548 L1112 1580 L1140 1604 L1160 1640 Z';
  (() => {   // shared defs, in the outline's own units (the wolf is about 1300 tall)
    const f = el('filter', { id: 'wolf-rim', x: '-10%', y: '-10%', width: '120%', height: '120%', 'color-interpolation-filters': 'sRGB' }, defs);
    el('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 24, result: 'h0' }, f);
    el('feFlood', { 'flood-color': '#8FA8D6', 'flood-opacity': .24 }, f);
    el('feComposite', { in2: 'h0', operator: 'in', result: 'halo' }, f);   // faint moonlight around the shape
    el('feOffset', { in: 'SourceAlpha', dx: -8, dy: 8, result: 'sh' }, f);
    el('feComposite', { in: 'SourceAlpha', in2: 'sh', operator: 'out', result: 'edge' }, f);   // the edges facing the Moon (up and right)
    el('feGaussianBlur', { in: 'edge', stdDeviation: 3, result: 'eb' }, f);
    el('feFlood', { 'flood-color': '#E6EEFF', 'flood-opacity': .62 }, f);
    el('feComposite', { in2: 'eb', operator: 'in' }, f);
    el('feComposite', { in2: 'SourceAlpha', operator: 'in', result: 'rim' }, f);
    const m = el('feMerge', {}, f);
    ['halo', 'SourceGraphic', 'rim'].forEach(k => el('feMergeNode', { in: k }, m));
    const sh = el('linearGradient', { id: 'wolf-sheen', gradientUnits: 'userSpaceOnUse', x1: 900, y1: 300, x2: 700, y2: 1100 }, defs);
    [[0, .5], [.45, .14], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#3A4A6A', 'stop-opacity': a }, sh));
    const mist = el('radialGradient', { id: 'wolf-mist' }, defs);
    [[0, .75], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#E8F0FF', 'stop-opacity': a }, mist));
    // head and body pieces overlap at the neck; the head piece also keeps the open lower jaw
    el('path', { d: 'M0 0 H720 V500 H530 V458 H0 Z' }, el('clipPath', { id: 'wolf-head-clip' }, defs));
    el('path', { d: 'M0 440 H530 V494 H700 V440 H1700 V1800 H0 Z' }, el('clipPath', { id: 'wolf-body-clip' }, defs));
  })();
  function buildWolf() {
    const g = el('g', {}, wolfG), lit = el('g', { filter: 'url(#wolf-rim)' }, g);
    const shape = parent => ['wolf-fill', 'wolf-sheen'].forEach(c => el('path', { class: c, d: WOLF_D, 'fill-rule': 'evenodd' }, parent));
    el('path', { class: 'wolf-rock', d: WOLF_ROCK, 'fill-rule': 'evenodd' }, lit);
    el('circle', { class: 'wolf-fill', cx: 415, cy: 446, r: 84 }, lit);   // neck joint, hides the seam when the head moves
    shape(el('g', { 'clip-path': 'url(#wolf-body-clip)' }, lit));
    const head = el('g', {}, lit);
    shape(el('g', { 'clip-path': 'url(#wolf-head-clip)' }, head));
    const air = el('g', {}, g);   // breath and howl, outside the rim light
    wolf = { g, head, air, mist: [0, 1, 2, 3].map(() => el('circle', { class: 'wolf-mist', r: 20 }, air)),
      arcs: [0, 1, 2].map(() => el('path', { class: 'howl', 'vector-effect': 'non-scaling-stroke' }, air)) };
  }
  function buildSky() {
    while (skyLayer.firstChild) skyLayer.removeChild(skyLayer.firstChild);
    while (wolfG.firstChild) wolfG.removeChild(wolfG.firstChild);
    sun = moon = meteor = wolf = null; rays = []; stars = []; clouds = []; starKey = '';
    const k = WX.kind, wet = k === 'rain' || k === 'thunder', ph = moonPhase();
    skyLayer.classList.toggle('night', !WX.day);
    if (!WX.day && !wet) starField(k === 'cloudy');   // stars on every dry night, faint when overcast
    glow.on = still || WX.day || wet ? 0 : k === 'cloudy' ? .5 : 1;   // and starlight over the header video
    if (!WX.day && !wet && k !== 'cloudy' && Math.cos(2 * Math.PI * ph) <= -.96) buildWolf();   // full moon in view (98%+ lit): about 2-3 nights a month
    if (!wet && k !== 'cloudy') {
      if (WX.day) {
        sun = el('g', {}, skyLayer);
        el('circle', { class: 'sun-glow', r: 20 }, sun);
        for (let i = 0; i < 10; i++) rays.push(el('line', { class: 'sun-ray', x1: 0, y1: -15, x2: 0, y2: -21, transform: `rotate(${i * 36})` }, sun));
        el('circle', { class: 'sun', r: 11 }, sun);
      } else buildMoon(ph);
    }
    const phone = W < 640, small = phone ? .9 : 1.4;
    let farKept = 0;
    const [cls, all] = SKY[k], list = phone ? all.filter(c => c[3] || farKept++ < 1) : all;
    const near = list.filter(c => c[3]).length, far = Math.max(1, list.length - near);
    let ni = 0, fi = 0;
    list.map((c, i) => [...c, i]).sort((p, q) => p[3] - q[3]).forEach(([shape, s0, y0, layer, i]) => {
      const sz = s0 * small, c = cloud(cls, shape, sz, !layer);
      c.layer = layer; c.w = sz * 1.18;   // drawn wider than tall
      c.fx = layer ? (ni++ + .5) / near : (fi++ + .15) / far;
      c.y = Math.max(y0 + (OFF - 40) * .5, SHAPES[shape].top * sz + 3);
      c.v = (layer ? 10 : 5.5) * (1 + (i % 3) * .2);
      c.ph = i * 1.7;
      clouds.push(c);
    });
    const where = WX.text ? `Haliyal now: ${WX.text}` : '';
    wxLabel.textContent = where;
  }

  // effects
  const rainBack = el('path', { class: 'rain rain-back' }, fxG), rainFront = el('path', { class: 'rain' }, fxG), splash = el('path', { class: 'splash' }, fxG);
  const bolt = el('path', { class: 'bolt' }, fxG);
  const flash = el('rect', { class: 'flash', x: 0, y: 0, width: '100%', height: '100%', opacity: 0 }, fxG);
  // wind: thin gusts that draw themselves across the air and fade, like streaks of moving air
  const GUSTS = ['M0 0 C40 -3 80 3 120 1 S190 -3 230 0', 'M0 0 C50 2 100 -2 150 0 S220 3 270 -1', 'M0 0 C30 -2 70 2 100 0 S160 -2 190 1'];
  const winds = Array.from({ length: 7 }, (_, i) => ({ e: el('path', { class: 'wind', d: GUSTS[i % 3], pathLength: 100 }, fxG), off: i * 211, v: 340 + (i * 53) % 160, y: 44 + (i * 23) % 120 }));
  const specks = Array.from({ length: 14 }, (_, i) => ({ e: el('circle', { class: 'speck', r: 1 + (i % 3) * .5 }, fxG), off: i * 97, v: 120 + (i * 29) % 70, y: 40 + (i * 37) % 120 }));
  const LEAF = 'M0 -10 L1.4 -7 L3.4 -8 L2.6 -3.4 L6.1 -6.6 L6.7 -4.9 L9.8 -5.4 L8.2 -2.6 L9.4 -1.6 L4.6 1.4 L5.6 3.6 L1.4 2.8 L.5 3.9 L-.5 3.9 L-1.4 2.8 L-5.6 3.6 L-4.6 1.4 L-9.4 -1.6 L-8.2 -2.6 L-9.8 -5.4 L-6.7 -4.9 L-6.1 -6.6 L-2.6 -3.4 L-3.4 -8 L-1.4 -7 Z';
  const LEAF_VEINS = 'M0 3.6 V-8.2 M0 1.6 L7.6 -4 M0 1.6 L-7.6 -4 M0 2.8 L4.2 1.4 M0 2.8 L-4.2 1.4', LEAF_STEM = 'M0 3.8 Q.3 6.5 1.2 8.6';
  const leafCols = [['#D9472B', '#A8321C'], ['#E8902E', '#B5661A'], ['#F2B13D', '#B98322'], ['#B33A1E', '#7E2510']];
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const [c, dk] = leafCols[i % 4], e = el('g', { class: 'leaf' }, fxG);
    el('path', { d: LEAF, fill: c, stroke: c }, e);
    el('path', { class: 'leaf-vein', d: LEAF_VEINS }, e);
    el('path', { class: 'leaf-stem', d: LEAF_STEM, stroke: dk }, e);
    return { e, off: i * 151, v: 70 + (i * 23) % 60, y: 46 + (i * 29) % 110, s: .8 + (i % 3) * .2, ph: i * 1.3 };
  });
  const drops = Array.from({ length: 320 }, (_, i) => ({ x: hash(i, 1.3), y: hash(i, 2.7), v: hash(i, 4.1), far: hash(i, 5.9) < .33, open: hash(i, 7.3) < .25, k: hash(i, 8.6) }));
  // drizzle: fine slow dots; rain: streaks; heavy: long fast gusting streaks
  const RAINS = { drizzle: { per: 9, len: 4.5, v: 150, vr: 50, slant: .05 }, rain: { per: 8, len: 10, v: 300, vr: 90, slant: .14 }, heavy: { per: 4.5, len: 17, v: 470, vr: 110, slant: .2 } };

  function wxFrame(t) {
    glowFrame(t);
    const k = WX.kind, wet = k === 'rain' || k === 'thunder';
    const winter = WX.season === 'winter' && !wet, autumn = WX.season === 'autumn' && !wet;
    const windOn = WX.windy || winter;
    const lx = Math.max(16, (W - 1120) / 2 + 48);
    wxLabel.setAttribute('x', lx);
    if (wxKey !== lx + wxLabel.textContent) {   // backing pill so passing clouds never hide the label
      wxKey = lx + wxLabel.textContent;
      const w = wxLabel.textContent ? wxLabel.getComputedTextLength() : 0;
      wxBack.style.display = w ? '' : 'none';
      wxBack.setAttribute('x', lx - 8); wxBack.setAttribute('y', 1.5); wxBack.setAttribute('width', f1(w + 16));
    }
    if (sun) { place(sun, W - (W < 640 ? 42 : 120), 24); rays.forEach((r, i) => r.setAttribute('transform', `rotate(${(i * 36 + t * 12).toFixed(1)})`)); }
    const sm = W < 640, mx = W - (sm ? 44 : 120), my = sm ? 24 : 30;
    if (moon) place(moon, mx, my, ` scale(${(sm ? .8 : 1) * (wolf ? 1.3 : 1)})`);   // the full Moon the wolf howls at is bigger
    if (stars.length && starKey !== W + ',' + OFF) {   // re-place stars only when the stage changes size
      starKey = W + ',' + OFF;
      const n = Math.round(clamp(W / (sm ? 8 : 12), 40, 110)), skyH = OFF + 50;
      stars.forEach((s, i) => {
        const x = s.fx * W, y = 4 + s.fy * skyH, show = i < n && !(moon && Math.hypot(x - mx, y - my) < (sm ? 26 : 32));
        s.e.style.display = show ? '' : 'none';
        if (show) place(s.e, x, y);
      });
    }
    if (meteor) {   // a 1.1 s streak in most 8 s windows, from a random spot, heading down-left or down-right
      const P = 8, cyc = Math.floor(t / P), p = (t - cyc * P) / 1.1, on = !still && p < 1 && hash(cyc, 9.7) < .7;
      meteor.style.display = on ? '' : 'none';
      if (on) {
        const a = 16 + hash(cyc, 3.9) * 16, ang = hash(cyc, 4.9) < .5 ? a : 180 - a, L = W < 640 ? 110 : 170, e = 1 - (1 - p) * (1 - p);
        const x0 = (.12 + hash(cyc, 1.9) * .76) * W, y0 = 5 + hash(cyc, 2.9) * 18, fade = Math.sin(Math.PI * p);
        meteor.setAttribute('opacity', f1(fade));
        place(meteor, x0 + Math.cos(ang * R0) * L * e, y0 + Math.sin(ang * R0) * L * e, ` rotate(${f1(ang)}) scale(${f1(.35 + .65 * fade)} 1)`);
      }
    }
    if (wolf) {   // 8 s cycle: head lowered, lift it and howl at the Moon, lower it, rest
      const k = clamp((sm ? W * .38 - 82 : W * .28 - 95) / 1564, .04, .08);   // as big as fits beside the blackboard
      place(wolf.g, W - (sm ? 10 : 22) - 1494 * k, FLOOR + OFF, ` scale(${k}) translate(0 -1640)`);
      const c = still ? 2.5 : t % 8, howl = c >= 1 && c < 4.8;
      const up = c < 1 ? ease(c) : howl ? 1 : c < 6 ? 1 - ease((c - 4.8) / 1.2) : 0;
      const rot = `rotate(${f1(-28 * (1 - up) + (howl && !still ? Math.sin(t * 8) * .8 : 0))} 415 446)`;
      wolf.head.setAttribute('transform', rot); wolf.air.setAttribute('transform', rot);
      const h = still ? 1.2 : c - 1;   // seconds into the howl
      wolf.mist.forEach((m, j) => {   // breath clouds in the cold air, rising from the muzzle
        const age = (h + j * .9) % 3.6, on = howl && h > j * .9;
        m.style.display = on ? '' : 'none';
        if (!on) return;
        m.setAttribute('cx', f1(345 + age * 40)); m.setAttribute('cy', f1(95 - age * 80)); m.setAttribute('r', f1(18 + age * 26));
        m.setAttribute('opacity', f1(Math.min(1, age * 3) * (1 - age / 3.6)));
      });
      wolf.arcs.forEach((a, j) => {   // faint sound waves rising from the muzzle
        const u = 30 + (h * 105 + j * 85) % 255, r = 24 + u * .32;
        a.style.display = howl ? '' : 'none';
        if (!howl) return;
        a.setAttribute('d', `M${f1(350 - r)} ${f1(100 - u)}Q350 ${f1(100 - u - r * .75)} ${f1(350 + r)} ${f1(100 - u)}`);
        a.setAttribute('opacity', f1(.55 * (1 - u / 290)));
      });
    }
    const drift = (WX.windy ? 3 : 1) * (k === 'thunder' ? 1.5 : 1) * (winter ? 1.4 : 1), margin = 110, span = W + margin * 2;
    clouds.forEach(c => {
      c.x = ((c.fx * span - t * c.v * drift) % span + span) % span - margin;
      c.yy = c.y + Math.sin(t * .45 + c.ph) * 1.6;
      place(c.g, c.x, c.yy, ` scale(${f1(c.w)} ${f1(c.s)})`);
    });
    // rain falls from under the near clouds, plus some from the open sky
    rainFront.style.display = rainBack.style.display = splash.style.display = wet ? '' : 'none';
    if (wet) {
      const P = RAINS[WX.rain] || RAINS.rain, gr0 = (cur && cur.ground) || { y: FLOOR, type: 'splash' }, gr = { y: gr0.y + OFF, type: gr0.type };
      const src = clouds.filter(c => c.layer), n = Math.min(drops.length, Math.round(W / P.per));
      const slant = P.slant + (WX.windy ? .16 : 0) + (WX.rain === 'heavy' ? Math.sin(t * .6) * .07 : 0);
      let dF = '', dB = '', dS = '';
      for (let i = 0; i < n; i++) {
        const r = drops[i], v = (P.v + r.v * P.vr) * (r.far ? .75 : 1), len = P.len * (r.far ? .7 : 1);
        let x0, y0;
        if (r.open || !src.length) { x0 = r.x * (W + 120) - 20; y0 = OFF + 12; }   // open-sky drops start below the cloud line
        else { const c = src[i % src.length]; x0 = c.x + (r.x - .5) * 50 * c.w; y0 = c.yy + 8 * c.s; }
        const gy = r.far ? gr.y - 6 : gr.y, sp = gy - y0;
        if (sp < 10 || (!r.open && r.k > clamp(sp / 120, .3, 1))) continue;   // short drops under low clouds: fewer of them
        const ph = (r.y * sp + t * v) % sp, y = y0 + ph, x = x0 - ph * slant, l = Math.min(len, gy - y);
        if (l > .4) { const d = `M${f1(x)} ${f1(y)}l${f1(-l * slant)} ${f1(l)}`; if (r.far) dB += d; else dF += d; }
        const age = ph / v;
        if (!r.far && age < .22 && !(gr.type === 'splash' && WX.rain === 'drizzle')) {
          const sx = x0 - sp * slant;
          if (gr.type === 'splash') { const q = .5 + age * 4; dS += `M${f1(sx - 1)} ${gy}q${f1(-2 * q)} ${f1(-4 * q)} ${f1(-4 * q)} ${f1(-q)}M${f1(sx + 1)} ${gy}q${f1(2 * q)} ${f1(-4 * q)} ${f1(4 * q)} ${f1(-q)}`; }
          else { const w = 1.5 + age * 22; dS += `M${f1(sx - w)} ${gy}a${f1(w)} ${f1(w * .28)} 0 0 0 ${f1(2 * w)} 0`; }
        }
      }
      rainFront.setAttribute('d', dF); rainBack.setAttribute('d', dB); splash.setAttribute('d', dS);
      rainFront.classList.toggle('drizzle', WX.rain === 'drizzle'); rainBack.classList.toggle('drizzle', WX.rain === 'drizzle');
    }
    // thunder: the bolt drops from one of the storm clouds and lights the sky
    const ph = t % 4.6, on = k === 'thunder' && (ph < .14 || (ph > .26 && ph < .36));
    bolt.style.display = on ? '' : 'none';
    flash.setAttribute('opacity', on ? (ph < .14 ? .28 : .16) : 0);
    skyLayer.classList.toggle('lit', on);
    if (on) {
      const fr = clouds.filter(c => c.layer), c = fr[Math.floor(t / 4.6) % (fr.length || 1)];
      const bx = c ? c.x : W * .5, by = c ? c.yy + 9 * c.s : 34;
      bolt.setAttribute('d', `M${f1(bx)} ${f1(by)} l-9 26 h8 l-7 24 l20 -32 h-9 l8 -18 Z`);
    }
    // wind
    winds.forEach(w => {
      w.e.style.display = windOn ? '' : 'none';
      w.e.classList.toggle('cold', winter && !WX.windy);
      if (windOn) {
        const sp = WX.windy ? 1 : .6, run = W + 420, q = (t * w.v * sp + w.off) % run, p = q / run;
        place(w.e, q - 300, w.y + OFF - 40 + Math.sin(t * 1.1 + w.off) * 3);
        w.e.style.strokeDashoffset = f1(34 - p * 134);   // a 34% streak runs along the gust, appearing and vanishing
        w.e.style.opacity = f1(Math.sin(Math.PI * p) * (WX.windy ? 1 : .8));
      }
    });
    specks.forEach(s => {
      s.e.style.display = winter ? '' : 'none';
      if (winter) { s.e.setAttribute('cx', (((t * s.v + s.off) % (W + 40)) - 20).toFixed(1)); s.e.setAttribute('cy', (s.y + OFF - 40 + Math.sin(t * 2 + s.off) * 6).toFixed(1)); }
    });
    // maple leaves
    leaves.forEach((l, i) => {
      const show = (autumn || (WX.windy && !wet && WX.season !== 'winter' && i < 5)) && !(cur && cur.noLeaves);
      l.e.style.display = show ? '' : 'none';
      if (show) {
        const sp = WX.windy ? 2.2 : 1, x = ((t * l.v * sp + l.off) % (W + 120)) - 60, y = l.y + OFF - 40 + Math.sin(t * 1.6 + l.ph) * 14;
        const flip = .3 + .7 * Math.abs(Math.cos(t * 2.2 + l.ph));   // tumbling: the leaf turns edge-on and back
        place(l.e, x, y, ` rotate(${f1(((t * 120 + l.off) * (i % 2 ? 1 : -1)) % 360)}) scale(${f1(l.s * flip)} ${l.s})`);
      }
    });
    // umbrella: held with both hands when they're free, one hand otherwise; tipped into the rain
    RAIN = wet;
    MEN.forEach(m => {
      const show = wet && cur && cur.g.contains(m.g);
      m.umb.style.display = show ? '' : 'none';
      if (!show) return;
      const two = !m.busyR, side = two ? m.dir : -m.dir;
      const into = (WX.windy ? 10 : 4) + (WX.rain === 'heavy' ? 3 : 0) + Math.sin(t * 1.7 + m.seed) * 2.5 - (m.tilt || 0) * .6;
      const phi = (two ? -13 : 14) * m.dir + into, sp = Math.sin(phi * R0), cp = Math.cos(phi * R0);
      const gx = side * (two ? 14 : 13), gy = -62;
      place(m.umb, gx + 40 * sp, gy - 40 * cp, ` rotate(${f1(phi)})`);
      m.hand.L = { x: gx, y: gy };
      if (two) m.hand.R = { x: gx - 7 * sp, y: gy + 7 * cp };
    });
  }
  window.__wx = wxFrame;

  function applyWx(c) {
    let o = qs.get('weather');
    if (!['sunny', 'partly', 'cloudy', 'rain', 'drizzle', 'heavy', 'thunder', 'windy', 'night'].includes(o)) o = null;   // ignore anything else in the address bar
    if (o) {
      WX.kind = o === 'night' || o === 'windy' ? 'sunny' : (o === 'drizzle' || o === 'heavy') ? 'rain' : o;
      WX.rain = o === 'drizzle' ? 'drizzle' : (o === 'heavy' || o === 'thunder') ? 'heavy' : 'rain';
      WX.day = o !== 'night' && !qs.has('night'); WX.windy = o === 'windy' || qs.has('windy'); WX.text = `preview (${o})`;
    } else if (c) {
      WX.kind = kindOf(c.weather_code); WX.rain = rainOf(c.weather_code); WX.day = c.is_day === 1;
      WX.windy = c.wind_speed_10m >= 25 || c.wind_gusts_10m >= 40;
      WX.text = `${Math.round(c.temperature_2m)}°C, ${DESC[c.weather_code] || 'weather unavailable'}${WX.windy ? ', windy' : ''}`;
    } else {
      const h = istNow().h; WX.kind = 'sunny'; WX.day = h >= 6 && h < 18; WX.windy = false; WX.text = '';
    }
    WX.season = seasonNow();
    buildSky();
    if (still) render(0);
  }
  const WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=15.3306&longitude=74.7647&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day&timezone=Asia%2FKolkata';
  async function loadWx() {
    if (['sunny', 'partly', 'cloudy', 'rain', 'drizzle', 'heavy', 'thunder', 'windy', 'night'].includes(qs.get('weather'))) return applyWx(null);
    try {
      let c = null;
      try { const s = JSON.parse(localStorage.getItem('wx-haliyal') || 'null'); if (s && Date.now() - s.at < 30 * 60e3) c = s.cur; } catch (e) {}
      if (!c) {
        const r = await fetch(WX_URL); if (!r.ok) throw new Error('weather ' + r.status);
        c = (await r.json()).current;
        try { localStorage.setItem('wx-haliyal', JSON.stringify({ at: Date.now(), cur: c })); } catch (e) {}
      }
      applyWx(c);
    } catch (e) { applyWx(null); }
  }
  applyWx(null);
  loadWx();
  setInterval(loadWx, 60 * 60e3);

  /* ---------- Birthday: party poppers every 14 August (India time) ---------- */
  const today = istNow();
  if ((today.d === 14 && today.m === 8) || qs.has('birthday')) {
    const tag = document.createElement('span');
    tag.className = 'bday'; tag.textContent = '🎉 It’s my birthday today!';
    const top = document.querySelector('.monitor-top'); top.insertBefore(tag, top.children[1] || null);
    if (!still) {
      const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      const g2 = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), RD = Math.PI / 180;
      const cols = ['#F2B13D', '#D9472B', '#7FB2E5', '#25D366', '#FFFFFF', '#E8902E', '#C084FC'];
      let parts = [], last = -1e9, n = 0;
      const fit = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g2.setTransform(dpr, 0, 0, dpr, 0, 0); };
      fit(); window.addEventListener('resize', fit);
      const base = side => [side < 0 ? 34 : innerWidth - 34, innerHeight - (innerWidth < 640 ? 84 : 100)];
      function pop(side) {
        const [x0, y0] = base(side);
        for (let i = 0; i < 90; i++) {
          const a = (side < 0 ? -62 : -118) + (Math.random() - .5) * 44, sp = 8 + Math.random() * 10;
          parts.push({ x: x0, y: y0, vx: Math.cos(a * RD) * sp, vy: Math.sin(a * RD) * sp, w: 4 + Math.random() * 5, h: 7 + Math.random() * 6, r: Math.random() * 6.3, vr: (Math.random() - .5) * .45, c: cols[i % cols.length], life: 0 });
        }
      }
      function popper(side, kick) {
        const [x, y] = base(side);
        g2.save(); g2.translate(x, y); g2.rotate((side < 0 ? 28 : -28) * RD); g2.scale(1 + kick * .15, 1 + kick * .15);
        g2.beginPath(); g2.moveTo(0, -24); g2.lineTo(-10, 12); g2.lineTo(10, 12); g2.closePath();
        g2.fillStyle = '#F2B13D'; g2.fill();
        g2.strokeStyle = '#D9472B'; g2.lineWidth = 2.5; g2.beginPath(); g2.moveTo(-6, 2); g2.lineTo(6, 2); g2.moveTo(-3, -8); g2.lineTo(3, -8); g2.stroke();
        g2.restore();
      }
      const loopC = now => {
        if (now - last > 5000) { last = now; pop(n++ % 2 ? 1 : -1); setTimeout(() => pop(n++ % 2 ? 1 : -1), 600); }
        g2.clearRect(0, 0, innerWidth, innerHeight);
        parts = parts.filter(p => p.y < innerHeight + 30 && p.life < 420);
        parts.forEach(p => {
          p.vy += .22; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
          g2.save(); g2.translate(p.x, p.y); g2.rotate(p.r); g2.globalAlpha = Math.min(1, (420 - p.life) / 60);
          g2.fillStyle = p.c; g2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 1); g2.restore();
        });
        const kick = Math.max(0, 1 - (now - last) / 300);
        popper(-1, kick); popper(1, kick);
        requestAnimationFrame(loopC);
      };
      requestAnimationFrame(loopC);
    }
  }

  if (still) render(0);

  /* ---------- Photo protection (deterrent only) ---------- */
  const guarded = e => e.target.closest && e.target.closest('.gallery, .portrait, dialog.viewer, .wa-head');
  document.addEventListener('contextmenu', e => { if (guarded(e)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (guarded(e)) e.preventDefault(); });

  /* ---------- Music: generated in the browser ---------- */
  const btn = document.getElementById('music'), label = document.getElementById('music-label');
  let ctx = null, master = null, timer = null, next = 0, step = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const scale = [69, 72, 74, 76, 79, 81];
  function voice(freq, at, dur, type, gain, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + Math.min(1.6, dur * 0.3));
    g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + 0.05);
  }
  function pluck(freq, at, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.22, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
    o.connect(g); g.connect(dest); o.start(at); o.stop(at + 1.5);
  }
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const delay = ctx.createDelay(); delay.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.35;
    delay.connect(fb); fb.connect(delay); delay.connect(lp);
    lp.connect(master); master.connect(ctx.destination);
    ctx.pad = lp; ctx.echo = delay;
  }
  function schedule() {
    while (next < ctx.currentTime + 1.2) {
      const beat = 0.5, bar = 16;
      if (step % bar === 0) chords[(step / bar) % chords.length].forEach(n => { voice(hz(n), next, bar * beat + 1.5, 'triangle', 0.05, ctx.pad); voice(hz(n - 12), next, bar * beat + 1.5, 'sine', 0.04, ctx.pad); });
      if (step % 2 === 0 && Math.random() < 0.55) { const f = hz(scale[Math.floor(Math.random() * scale.length)]); pluck(f, next, ctx.echo); pluck(f, next, ctx.pad); }
      next += beat; step++;
    }
  }
  btn.addEventListener('click', async () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    if (on) {
      if (!ctx) build();
      await ctx.resume();
      next = ctx.currentTime + 0.1;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 2);
      schedule(); timer = setInterval(schedule, 250);
      btn.setAttribute('aria-pressed', 'true'); label.textContent = 'Pause music';
    } else {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      clearInterval(timer); setTimeout(() => ctx.suspend(), 900);
      btn.setAttribute('aria-pressed', 'false'); label.textContent = 'Play music';
    }
  });
})();
