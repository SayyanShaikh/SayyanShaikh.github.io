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

  /* ---------- Click the round photo: it falls like a real ball, bounces lower each time on the ground of the ----------
     night strip, then rolls off the right edge of the header. It stays gone until the page is loaded again. */
  const portrait = document.getElementById('portrait');
  if (portrait) {
    portrait.style.cursor = 'pointer';
    portrait.addEventListener('click', function drop() {
      portrait.removeEventListener('click', drop);
      const head = portrait.closest('.monitor'), ground = head && head.querySelector('.stage');
      const p0 = portrait.getBoundingClientRect(), hb = head ? head.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth };
      const r = p0.width / 2, groundY = ground ? ground.getBoundingClientRect().bottom - 4 : p0.bottom;
      const floor = groundY - p0.bottom, gone = hb.right - p0.left + 12;   // how far down the ground is; fully past the right edge
      portrait.style.position = 'relative'; portrait.style.zIndex = 20;   // in front of the night strip on the way down
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {   // no bouncing: just fade away
        portrait.style.transition = 'opacity .5s'; portrait.style.opacity = 0; portrait.style.pointerEvents = 'none';
        return;
      }
      // a soft shadow on the ground: darker and tighter as the ball comes down
      const shadow = document.createElement('div');
      shadow.style.cssText = `position:absolute;z-index:19;left:${(p0.left - hb.left).toFixed(1)}px;top:${(groundY - hb.top - 7).toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:14px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),rgba(0,0,0,0));pointer-events:none;opacity:0`;
      if (head) head.appendChild(shadow);
      const G = 1700, KEEP = .8, GRIP = .99, ROLL = 6;   // gravity px/s^2, a bounce keeps 80% of the speed (a lively ball), a little lost to the ground each bounce, rolling drag px/s^2
      let x = 0, y = 0, vx = Math.max(90, Math.min(240, gone / 5.2)), vy = 0, turn = 0, spin = 0, squash = 0, last = performance.now();   // nudged off to the right from rest, at a pace that keeps it bouncing most of the way across
      const step = now => {
        let left = Math.min(.05, (now - last) / 1000); last = now;
        while (left > 0) {   // small steps so every bounce lands exactly on the ground
          const dt = Math.min(left, 1 / 240); left -= dt;
          if (y < floor || vy < 0) {   // in the air: falls, keeps its spin
            vy += G * dt; y += vy * dt;
            if (y >= floor) {
              y = floor;
              if (vy > 70) {
                squash = Math.min(.1, vy / 11000);   // squashes a little on a hard landing
                vy = -vy * KEEP; vx *= GRIP;
                spin += (vx / r - spin) * .7;   // the ground grips it and sets it spinning
              } else vy = 0;   // too slow to bounce: it rolls
            }
          } else { vx = Math.max(60, vx - ROLL * dt); spin = vx / r; }   // rolling along, slowing only a little
          x += vx * dt; turn += spin * dt;
          squash *= Math.exp(-dt / .045);   // springs back in a few hundredths of a second
        }
        const h = Math.max(0, floor - y), near = 1 - Math.min(1, h / Math.max(60, floor));
        portrait.style.transform = `translate(${x.toFixed(1)}px, ${(y + r * squash).toFixed(1)}px) scale(${(1 + squash).toFixed(3)}, ${(1 - squash).toFixed(3)}) rotate(${turn.toFixed(3)}rad)`;
        shadow.style.transform = `translateX(${x.toFixed(1)}px) scale(${(.45 + .55 * near).toFixed(3)})`;
        shadow.style.opacity = (.15 + .55 * near).toFixed(3);
        if (x < gone) requestAnimationFrame(step); else { portrait.style.visibility = 'hidden'; shadow.remove(); }
      };
      requestAnimationFrame(step);
    });
  }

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
  const skyG = mkG(), wolfG = mkG(), world = mkG('translate(0 40)'), fxG = mkG();   // wolfG: the night hilltop, behind the people and balloons of every scene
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

  let hillOn = false;   // true while the night hilltop stands at the right of the About strip (set by the sky code below)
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
      layout() { const bx = Math.round(W * (W < 640 ? .52 : .72)); place(board, bx, FLOOR - 86); sx = bx - 30; },   // phones: room for the night hilltop
      frame(t) {
        const back = hillOn;   // the night hilltop stands on the right: he turns round and leaves the way he came
        const a = (sx + 30) / speed, b = a + teach, d = b + (back ? sx + 30 : W + 30 - sx) / speed, c = t % (d + pause);
        m.dir = 1;
        if (c < a) { place(m.g, -30 + c * speed, FLOOR + stride(m, t, true)); chalk.style.strokeDashoffset = '1'; }
        else if (c < b) { m.busyR = true; stride(m, t, false); limb(m.armR, -128 + Math.sin(t * 6) * 10); place(m.g, sx, FLOOR); chalk.style.strokeDashoffset = String(clamp(1 - (c - a) / (teach * .8), 0, 1)); }
        else if (c < d) {
          const bob = stride(m, t, true);
          if (back) { m.dir = -1; m.face.setAttribute('transform', 'translate(-1.6 0)'); }   // facing left
          place(m.g, back ? sx - (c - b) * speed : sx + (c - b) * speed, FLOOR + bob); chalk.style.strokeDashoffset = '0';
        }
        else place(m.g, back ? -40 : W + 40, FLOOR);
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

  /* Archer (About tab, 11 am to 2 pm India time, when it is dry): a stickman with a bow hunts balloons of many
     colours drifting up into the sky. He picks one at random, runs left or right to a spot beside it, turns to face
     it, draws, aims ahead of it (allowing for the arrow's drop) and lets go. A hit pops it; now and then he misses. */
  let archerOn = false;   // set by the weather code below
  const BALLOONS = [   // [light, colour, dark]: red, orange, yellow, green, blue, purple, pink
    ['#FFC9C9', '#FF5C5C', '#C92A2A'], ['#FFE3BF', '#FF9F43', '#D9620F'], ['#FFF4C2', '#FFD43B', '#C99A06'],
    ['#D3F9D8', '#51CF66', '#2B8A3E'], ['#D0EBFF', '#4DABF7', '#1864AB'], ['#E5DBFF', '#9775FA', '#5F3DC4'], ['#FFD3E6', '#FF86BF', '#D8307A']
  ];
  BALLOONS.forEach(([a, b, c], i) => {
    const gr = el('radialGradient', { id: 'balloon-' + i, cx: .42, cy: .38, r: .65, fx: .34, fy: .28 }, defs);
    [[0, '#fff'], [.14, a], [.45, b], [1, c]].forEach(([o, col]) => el('stop', { offset: o, 'stop-color': col }, gr));   // a white hot spot, so it looks glossy
  });
  {   // the sheen that sweeps across a balloon now and then, kept inside its outline
    const sh = el('linearGradient', { id: 'balloon-sheen', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    [[0, 0], [.3, .85], [.5, 1], [.7, .85], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, sh));
    el('ellipse', { rx: 9.5, ry: 11.5 }, el('clipPath', { id: 'balloon-clip' }, defs));
  }
  function archerScene() {
    const g = el('g', { class: 'scene' });
    el('line', { class: 'floor', x1: 0, y1: FLOOR, x2: '100%', y2: FLOOR }, g);
    const skyG = el('g', {}, g), shotG = el('g', {}, g);
    const m = stickman(g);
    const arrowShape = parent => {   // tail at 0 0, tip at 29 0
      const a = el('g', {}, parent);
      el('line', { class: 'arrow-shaft', x1: 0, y1: 0, x2: 25, y2: 0 }, a);
      el('path', { class: 'arrow-head', d: 'M29 0 L23.5 -2.6 L23.5 2.6 Z' }, a);
      el('path', { class: 'arrow-fletch', d: 'M4.5 0 L.5 -3.2 M4.5 0 L.5 3.2 M7 0 L3 -3.2 M7 0 L3 3.2' }, a);
      return a;
    };
    const bow = el('g', {}, m.g);
    el('path', { class: 'bow', d: 'M-2 -17 Q13 0 -2 17' }, bow);
    const string = el('path', { class: 'bow-string' }, bow), nocked = arrowShape(bow);
    const balloons = [], arrows = [], bursts = [];
    const V = 520, G = 110, ARM = 21;   // arrow speed and drop (px/s, px/s^2), arm length
    let raise = 0, ax = 0, dir = 1, standX = 0, aim = -.25, aimTo = -.25, draw = 0, state = 'rest', until = 1, target = null, miss = 0, tPrev = 0, nextB = 0;
    const top = () => -OFF;   // the top of the strip
    const run = () => (W < 640 ? 150 : 230);   // running speed, px/s
    function spawn(x, y) {
      const c = Math.floor(Math.random() * BALLOONS.length);
      const b = { g: el('g', {}, skyG), c, x: x != null ? x : W * (.06 + .88 * Math.random()), y: y != null ? y : FLOOR + 16,
        vy: 18 + 12 * Math.random(), drift: (Math.random() - .5) * 10, ph: Math.random() * 6.3, r: 9.5 };
      el('path', { class: 'balloon-string', d: 'M0 13.5 q3.5 7 0 13 q-3.5 6 0 12' }, b.g);
      el('path', { class: 'balloon-knot', d: 'M0 11.5 L-2.4 15 L2.4 15 Z', fill: BALLOONS[c][2] }, b.g);
      el('ellipse', { rx: 9.5, ry: 11.5, fill: `url(#balloon-${c})` }, b.g);
      const sheen = el('rect', { class: 'balloon-sheen', x: -4.5, y: -18, width: 9, height: 36 }, el('g', { transform: 'rotate(22)' }, el('g', { 'clip-path': 'url(#balloon-clip)' }, b.g)));
      el('ellipse', { class: 'balloon-shine', cx: -3.6, cy: -4.6, rx: 1.8, ry: 3, transform: 'rotate(25 -3.6 -4.6)' }, b.g);
      el('circle', { class: 'balloon-dot', cx: -1.2, cy: -8.4, r: .9 }, b.g);
      const glint = el('path', { class: 'balloon-glint', d: 'M-3.6 -10.6 L-2.9 -5.3 L-3.6 0 L-4.3 -5.3 Z M-8.9 -4.6 L-3.6 -5.3 L1.7 -4.6 L-3.6 -3.9 Z' }, b.g);
      const dur = f1(6 + 3 * Math.random()) + 's', delay = '-' + f1(9 * Math.random()) + 's';   // each balloon on its own beat
      sheen.style.animationDuration = glint.style.animationDuration = dur;
      sheen.style.animationDelay = glint.style.animationDelay = delay;
      balloons.push(b);
      return b;
    }
    function pop(b) {
      balloons.splice(balloons.indexOf(b), 1); b.g.remove();
      const col = BALLOONS[b.c][1], k = { g: el('g', {}, skyG), age: 0, bits: [], x: b.x, y: b.y };
      for (let i = 0; i < 8; i++) el('line', { class: 'pop-line', stroke: col, x1: 0, y1: -6, x2: 0, y2: -11, transform: `rotate(${f1(i * 45 + 20 * Math.random())})` }, k.g);
      for (let i = 0; i < 6; i++) k.bits.push({ e: el('path', { d: 'M-2 -1 L2 -1.5 L1 1.5 Z', fill: col }, skyG), x: b.x, y: b.y, vx: (Math.random() - .5) * 90, vy: -30 - 50 * Math.random(), spin: (Math.random() - .5) * 600 });
      bursts.push(k);
    }
    function solve(b) {   // where to point so the arrow meets the balloon (it keeps rising, and the arrow drops a little)
      const sx = ax, sy = FLOOR - 50;
      let px = b.x, py = b.y;
      for (let i = 0; i < 3; i++) {
        const tau = Math.hypot(px - sx, py - sy) / V;
        px = b.x + b.drift * tau; py = b.y - b.vy * tau - .5 * G * tau * tau;
      }
      return Math.atan2(py - sy, px - sx);
    }
    function choose(t) {   // a balloon low enough to reach in time, and a spot beside it to shoot from
      const reach = b => b.y - b.vy * (Math.abs(b.x - ax) / run() + 1.6) > top() + 30;   // still in the sky by the time he gets there and draws
      const ok = balloons.filter(b => b.y < FLOOR - 40 && b.x > 12 && b.x < W - 12 && reach(b));
      if (!ok.length) return false;
      target = ok[Math.floor(Math.random() * ok.length)];   // any balloon he can reach, at random
      const near = W < 640 ? 70 + 60 * Math.random() : 110 + 110 * Math.random();
      let side = Math.random() < .5 ? -1 : 1;   // its left or its right, at random, so he faces and shoots either way
      if (target.x - side * near < 24 || target.x - side * near > W - 24) side = -side;
      standX = clamp(target.x - side * near, 24, W - 24);
      miss = Math.random() < .35 ? (Math.random() < .5 ? -1 : 1) * (target.r + 8 + 14 * Math.random()) : 0;   // about one shot in three goes past, clear of the balloon (px to one side)
      state = Math.abs(standX - ax) > 6 ? 'run' : 'draw'; until = t + .7;
      return true;
    }
    function pose(t, running) {
      if (running) stride(m, t * 1.9, true); else { stride(m, t, false); limb(m.legL, 16); limb(m.legR, -16); }   // running, or feet apart to shoot
      m.dir = dir;
      m.face.setAttribute('transform', `translate(${dir * 1.6} 0)`);
      // Not shooting: the bow hangs upright in the hand at his side, string towards him, no arrow on it.
      // Shooting: the arm comes up and out towards the balloon, then he nocks and draws. 'raise' blends the two.
      const ux = Math.cos(aim), uy = Math.sin(aim), pull = 2 + draw, k = ease(raise);
      const swing = running ? Math.sin(t * 1.9 * Math.PI * 2 * 1.7) : 0;
      const cx = (8 + 2 * swing) * dir, cy = -30;   // at his side
      const gx = lerp(cx, ARM * ux, k), gy = lerp(cy, -50 + ARM * uy, k);
      const carry = (dir > 0 ? 0 : 180) + 6 * swing * dir, aimDeg = aim * 180 / Math.PI;
      const ang = carry + (((aimDeg - carry) % 360 + 540) % 360 - 180) * k;   // turn the short way round
      m.hand.L = { x: gx, y: gy };
      if (k > .6 && (state === 'draw' || state === 'hold')) m.hand.R = { x: gx - pull * ux, y: gy - pull * uy, ex: gx - (pull + 10) * ux, ey: gy - (pull + 10) * uy - 3 };   // drawing hand on the string, elbow back
      place(bow, gx, gy, ` rotate(${f1(ang)})`);
      string.setAttribute('d', `M-2 -17 L${f1(-pull)} 0 L-2 17`);
      nocked.style.display = k > .6 && (state === 'draw' || state === 'hold') ? '' : 'none';
      place(nocked, -pull, 0);
      place(m.g, ax, FLOOR + (running ? -Math.abs(Math.sin(t * 1.9 * Math.PI * 2 * 1.7)) * 3 : 0));
    }
    return {
      g, ground: { y: FLOOR, type: 'splash' },
      layout() { if (!ax) ax = standX = Math.round(W * .25); ax = clamp(ax, 24, W - 24); },
      frame(t) {
        const dt = clamp(t - tPrev, 0, .05); tPrev = t;
        if (t >= nextB && balloons.length < (W < 640 ? 2 : 3)) { spawn(); nextB = t + 2 + 2.5 * Math.random(); }   // only a few in the sky at a time
        for (let i = balloons.length - 1; i >= 0; i--) {   // drift up, sway, fade out at the top of the strip
          const b = balloons[i];
          b.y -= b.vy * dt; b.x += (b.drift + Math.sin(t * .9 + b.ph) * 5) * dt;
          place(b.g, b.x, b.y, ` rotate(${f1(Math.sin(t * 1.3 + b.ph) * 6)})`);
          b.g.setAttribute('opacity', f1(clamp((b.y - top() + 8) / 30, 0, 1)));
          if (b.y < top() - 10) { b.g.remove(); balloons.splice(i, 1); if (b === target) target = null; }
        }
        if (target && !balloons.includes(target)) target = null;
        let running = false;
        if (state === 'rest') {
          aimTo = dir > 0 ? -.2 : Math.PI + .2; draw = Math.max(0, draw - dt * 40);
          if (t >= until && !choose(t)) until = t + .3;
        } else if (state === 'run') {   // run to the spot, then turn to the balloon
          if (!target) { state = 'rest'; until = t + .3; }
          else {
            const d = standX - ax; dir = d > 0 ? 1 : -1;
            ax += dir * Math.min(Math.abs(d), run() * dt); running = true;
            aim = aimTo = dir > 0 ? -.2 : Math.PI + .2;
            if (Math.abs(standX - ax) < .5) { dir = target.x > ax ? 1 : -1; aim = dir > 0 ? -.2 : Math.PI + .2; state = 'draw'; until = t + .7; }
          }
        } else if (state === 'draw' || state === 'hold') {
          if (!target) { state = 'rest'; until = t + .4; }
          else {
            dir = target.x > ax ? 1 : -1;
            aimTo = solve(target) + miss / Math.max(60, Math.hypot(target.x - ax, target.y - FLOOR + 50));
            if (state === 'draw') { if (raise > .9) draw = Math.min(16, draw + dt * 16 / .55); if (t >= until && draw >= 16) { state = 'hold'; until = t + .15 + .5 * Math.random(); } }
            else if (t >= until && raise >= 1 && Math.abs(Math.atan2(Math.sin(aimTo - aim), Math.cos(aimTo - aim))) < .03) {   // let go (angles compared the short way round, so facing left works too)
              const ux = Math.cos(aim), uy = Math.sin(aim);
              arrows.push({ g: arrowShape(shotG), x: ax + (ARM - 18) * ux, y: FLOOR - 50 + (ARM - 18) * uy, vx: V * ux, vy: V * uy });
              state = 'loose'; until = t + .35; draw = 0; target = null;
            }
          }
        } else if (state === 'loose' && t >= until) { state = 'rest'; until = t + .4 + Math.random(); }
        raise = clamp(raise + dt * ((state === 'draw' || state === 'hold' || state === 'loose') ? 3.5 : -2.5), 0, 1);   // bow up to shoot, down to carry
        let da = aimTo - aim; da = Math.atan2(Math.sin(da), Math.cos(da));   // turn the short way round
        aim += da * Math.min(1, dt * 7); aim = Math.atan2(Math.sin(aim), Math.cos(aim));
        pose(t, running);
        for (let i = arrows.length - 1; i >= 0; i--) {   // arrows fly, drop a little, pop what they touch
          const a = arrows[i];
          a.vy += G * dt; a.x += a.vx * dt; a.y += a.vy * dt;
          const ang = Math.atan2(a.vy, a.vx), tx = a.x + 29 * Math.cos(ang), ty = a.y + 29 * Math.sin(ang);
          place(a.g, a.x, a.y, ` rotate(${f1(ang * 180 / Math.PI)})`);
          const hit = balloons.find(b => Math.hypot(tx - b.x, ty - b.y) < b.r + 1.5);
          if (hit) pop(hit);
          if (a.x > W + 40 || a.x < -40 || a.y < top() - 60 || ty > FLOOR + 2) { a.g.remove(); arrows.splice(i, 1); }
        }
        for (let i = bursts.length - 1; i >= 0; i--) {   // the pop: a quick ring of lines, scraps falling
          const k = bursts[i]; k.age += dt;
          k.g.setAttribute('opacity', f1(clamp(1 - k.age / .35, 0, 1)));
          place(k.g, k.x, k.y, ` scale(${f1(1 + k.age * 2.5)})`);
          k.bits.forEach(c => { c.vy += 160 * dt; c.x += c.vx * dt; c.y += c.vy * dt; place(c.e, c.x, c.y, ` rotate(${f1(c.spin * k.age)})`); c.e.setAttribute('opacity', f1(clamp(1.2 - k.age, 0, 1))); });
          if (k.age > 1.2) { k.g.remove(); k.bits.forEach(c => c.e.remove()); bursts.splice(i, 1); }
        }
      },
      still() {   // no motion: he stands drawn, aiming at a balloon, one more in the sky
        while (balloons.length < 2) spawn(W * [.62, .78, .9][balloons.length], FLOOR - [95, 70, 110][balloons.length]);
        balloons.forEach(b => place(b.g, b.x, b.y));
        dir = 1; draw = 16; state = 'hold'; aim = Math.atan2(balloons[0].y - (FLOOR - 50), balloons[0].x - ax); pose(0, false);
      }
    };
  }
  function aboutScene() {   // the teacher, or the archer from 11 to 2
    const tch = teacher('M8 30 L14 30 L17 22 L21 38 L25 16 L29 34 L33 26 L37 30 L44 30 L48 24 L52 34 L56 28 L62 30'), arc = archerScene();
    const g = el('g', {}); g.appendChild(tch.g); g.appendChild(arc.g);
    const pick = () => { tch.g.style.display = archerOn ? 'none' : ''; arc.g.style.display = archerOn ? '' : 'none'; return archerOn ? arc : tch; };
    return {
      g, get ground() { return (archerOn ? arc : tch).ground; },
      layout() { tch.layout(); arc.layout(); },
      frame(t) { pick().frame(t); },
      still() { pick().still(); }
    };
  }

  const scenes = {
    about: aboutScene(),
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
  // where the Moon is in its 29.53-day cycle: 0 new, .25 first quarter, .5 full, .75 last quarter.
  // ?moon=full (or crescent, first, gibbous, waning, last, old, new, or any 0-1) previews a phase and pins the Moon
  // high in the sky so it can be seen at any hour; otherwise the phase and position are the real Moon's (moonSky below)
  const MOON_PIN = (() => {
    const o = qs.get('moon'), named = { new: 0, crescent: .12, first: .25, gibbous: .38, full: .5, waning: .62, last: .75, old: .88 };
    if (Object.prototype.hasOwnProperty.call(named, o)) return named[o];
    if (o !== null && o !== '' && isFinite(o)) return ((+o % 1) + 1) % 1;
    return null;
  })();
  const moonPhase = () => MOON_PIN !== null ? MOON_PIN : moonSky(clockNow()).ph;
  // lit part of a moon of radius R: the lit-side half disc, closed by the elliptical terminator
  // (lit on the right while waxing, on the left while waning, as seen from India)
  function moonLit(R, ph) {
    const k = Math.cos(2 * Math.PI * ph), waxing = ph < .5;
    return `M0 ${-R}A${R} ${R} 0 0 ${waxing ? 1 : 0} 0 ${R}A${f1(R * Math.abs(k))} ${R} 0 0 ${(k > 0) === waxing ? 0 : 1} 0 ${-R}Z`;
  }
  const WX = { kind: 'sunny', rain: 'rain', day: true, windy: false, text: '', season: seasonNow() };
  // Sun times for Haliyal, worked out for each day, so night and day change at the real sunrise and sunset,
  // and the night fades slowly: out from first light to sunrise, in from sunset to full dark.
  const LAT = 15.3306, LON = 74.7647, RAD = Math.PI / 180, J2000 = Date.UTC(2000, 0, 1, 12);
  function sunCross(now, alt) {   // [morning, evening] times (ms) when the Sun is at altitude alt, on the solar day nearest now
    const J = Math.round((now - J2000) / 864e5 + LON / 360) - LON / 360;
    const M = (357.5291 + .98560028 * J) % 360, C = 1.9148 * Math.sin(M * RAD) + .02 * Math.sin(2 * M * RAD) + .0003 * Math.sin(3 * M * RAD);
    const L = (M + C + 282.9372) % 360, T = J + .0053 * Math.sin(M * RAD) - .0069 * Math.sin(2 * L * RAD);
    const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD));
    const w = Math.acos((Math.sin(alt * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) / (Math.cos(LAT * RAD) * Math.cos(dec))) / RAD;
    return [J2000 + (T - w / 360) * 864e5, J2000 + (T + w / 360) * 864e5];
  }
  const AT = (qs.get('at') || '').match(/^(\d{1,2}):(\d{2})$/);   // preview any time of day in India, e.g. ?at=06:20
  const AT0 = Date.now();
  function clockNow() {
    if (!AT) return Date.now();
    const ist = new Date(AT0 + 330 * 6e4);
    return Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), +AT[1], +AT[2]) - 330 * 6e4 + (Date.now() - AT0);
  }
  const isDay = now => { const [rise, set] = sunCross(now, -.833); return now >= rise && now <= set; };
  function nightK(now) {   // 1 = full night, 0 = day; first light (Sun 12 deg below) to sunrise fades the night out, sunset to dark fades it in
    const [rise, set] = sunCross(now, -.833), [first, last] = sunCross(now, -12);
    if (now < first || now > last) return 1;
    if (now < rise) return (rise - now) / (rise - first);
    if (now > set) return (now - set) / (last - set);
    return 0;
  }
  // The real Moon over Haliyal: phase, and height and direction in the sky (low-precision formulas from the
  // Astronomical Almanac; checked against a full ephemeris for 2026: within 0.3 deg of the true position and
  // about an hour of the true phase, and rise and set times within a minute)
  const sinD = a => Math.sin(a * RAD), cosD = a => Math.cos(a * RAD);
  function moonSky(now) {
    const d = (now - J2000) / 864e5, T = d / 36525;
    const lam = 218.32 + 481267.881 * T + 6.29 * sinD(135 + 477198.87 * T) - 1.27 * sinD(259.3 - 413335.36 * T) + .66 * sinD(235.7 + 890534.22 * T)
      + .21 * sinD(269.9 + 954397.74 * T) - .19 * sinD(357.5 + 35999.05 * T) - .11 * sinD(186.5 + 966404.03 * T);   // ecliptic longitude
    const bet = 5.13 * sinD(93.3 + 483202.02 * T) + .28 * sinD(228.2 + 960400.89 * T) - .28 * sinD(318.3 + 6003.15 * T) - .17 * sinD(217.6 - 407332.21 * T);
    const par = .9508 + .0518 * cosD(135 + 477198.87 * T) + .0095 * cosD(259.3 - 413335.36 * T) + .0078 * cosD(235.7 + 890534.22 * T) + .0028 * cosD(269.9 + 954397.74 * T);
    const M = 357.5291 + .98560028 * d, sunL = M + 1.9148 * sinD(M) + .02 * sinD(2 * M) + .0003 * sinD(3 * M) + 282.9372;
    const ph = (((lam - sunL) / 360) % 1 + 1) % 1;   // how far the Moon has moved round from the Sun
    const e = 23.4397, dec = Math.asin(sinD(bet) * cosD(e) + cosD(bet) * sinD(e) * sinD(lam));
    const ra = Math.atan2(sinD(lam) * cosD(e) - Math.tan(bet * RAD) * sinD(e), cosD(lam));
    const H = (280.46061837 + 360.98564736629 * d + LON) * RAD - ra;   // hour angle
    const alt0 = Math.asin(sinD(LAT) * Math.sin(dec) + cosD(LAT) * Math.cos(dec) * Math.cos(H)) / RAD;
    const az = Math.atan2(Math.sin(H), Math.cos(H) * sinD(LAT) - Math.tan(dec) * cosD(LAT)) / RAD + 180;   // degrees from north, through east
    let alt = alt0 - par * cosD(alt0);   // as seen from the ground, not from the Earth's centre
    if (alt > -1.5) alt += 1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * RAD) / 60;   // the air lifts it a little near the horizon
    return { ph, alt, az };
  }
  let MP = null, mpAt = 0;
  const moonNow = () => {   // worked out every 5 s; it crosses the sky at about 2 px a minute
    const n = Date.now();
    if (!MP || n - mpAt > 5000) { mpAt = n; MP = moonSky(clockNow()); moonMask.setAttribute('d', moonLit(MOON_R, MP.ph)); }
    return MP;
  };
  function skyXY(alt, az, r, sm) {   // we face south: east on the left, west on the right; the horizon is drawn above the figures on the ground
    const top = r + 4, sky = FLOOR + OFF - (sm ? 104 : 110), east = cosD(alt) * sinD(az);
    return [W / 2 - east * (W / 2 - r - 6), sky - Math.pow(sinD(clamp(alt, 0, 90)), .6) * (sky - top)];
  }
  const hillScale = sm => clamp((sm ? W * .48 - 76 : W * .28 - 85) / 640, .16, .3);   // the night hilltop: as big as fits beside the blackboard
  // The real Sun over Haliyal: height and direction, the same way as the Moon (within about a third of a degree)
  function sunSky(now) {
    const d = (now - J2000) / 864e5, M = 357.5291 + .98560028 * d;
    const L = M + 1.9148 * sinD(M) + .02 * sinD(2 * M) + .0003 * sinD(3 * M) + 282.9372, e = 23.4397;
    const dec = Math.asin(sinD(e) * sinD(L)), ra = Math.atan2(cosD(e) * sinD(L), cosD(L));
    const H = (280.46061837 + 360.98564736629 * d + LON) * RAD - ra;
    const alt0 = Math.asin(sinD(LAT) * Math.sin(dec) + cosD(LAT) * Math.cos(dec) * Math.cos(H)) / RAD;
    const az = Math.atan2(Math.sin(H), Math.cos(H) * sinD(LAT) - Math.tan(dec) * cosD(LAT)) / RAD + 180;
    return { alt: alt0 > -1.5 ? alt0 + 1.02 / Math.tan((alt0 + 10.3 / (alt0 + 5.11)) * RAD) / 60 : alt0, az };
  }
  let SP = null, spAt = 0;
  const sunNow = () => {   // worked out every 5 s; a ?weather= preview of day at night shows a mid-morning Sun
    const n = Date.now();
    if (!SP || n - spAt > 5000) {
      spAt = n; SP = sunSky(clockNow());
      if (forcedNight()) SP = { alt: -30, az: SP.az };
      else if (WX.day && SP.alt < -.27 && qs.has('weather')) SP = { alt: 35, az: 140 };
    }
    return SP;
  };
  const forcedNight = () => qs.get('weather') === 'night' || qs.has('night');
  let NK = 1, nkAt = 0;
  const nk = () => { const n = Date.now(); if (n - nkAt > 1000) { nkAt = n; NK = forcedNight() ? 1 : nightK(clockNow()); } return NK; };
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
  let wxKey = '', lblX0 = 0, lblX1 = 0;   // where the weather label's pill sits, so the Moon can keep clear of it
  let sun = null, rays = [], moon = null, stars = [], clouds = [], meteor = null, starKey = '', wolf = null, moonFull = false, starG = null;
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
    glow.avoid = [...heroEl.querySelectorAll('.hero-id, .hero .lead, .hero .role, .hero .ayah')].map(e => box(e, 16));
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
      const a = Math.pow(Math.sin(Math.PI * p), 1.6) * (glow.on < 1 ? .6 : 1) * nk(), R = q.s * 7.5;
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
  (() => { const g = el('radialGradient', { id: 'star-halo' }, defs); [[0, .95], [.3, .4], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#FFFFFF', 'stop-opacity': a }, g)); })();

  /* Stars flare up at random: at random moments (about once a second on average) a random star
     swells and glows for a second or two, now and then with a four-pointed sparkle; no star keeps a rhythm. */
  function flare() {
    if (!starG || document.hidden || +(starG.getAttribute('opacity') || 1) < .3) return;
    const lit = stars.filter(o => o.e.style.display !== 'none');
    if (!lit.length) return;
    const o = lit[Math.floor(Math.random() * lit.length)], big = Math.random() < .2;
    const dur = (big ? 1100 : 650) + Math.random() * (big ? 1400 : 800), peak = big ? 2.8 + Math.random() * 1.6 : 1.7 + Math.random() * .9;
    const opts = { duration: dur, easing: 'ease-in-out' };
    o.s.animate([{ opacity: .6, transform: 'scale(1)' }, { opacity: 1, transform: `scale(${peak.toFixed(2)})`, offset: .35 }, { opacity: .6, transform: 'scale(1)' }], opts);
    const halo = el('circle', { r: big ? 10 : 6, fill: 'url(#star-halo)', opacity: 0 }, o.e);
    halo.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: big ? .85 : .55, transform: 'scale(1)', offset: .35 }, { opacity: 0, transform: 'scale(.5)' }], opts).onfinish = () => halo.remove();
    if (big) {
      const x = el('path', { d: SPARK, opacity: 0 }, o.e), turn = Math.random() < .5 ? -1 : 1;
      x.animate([{ opacity: 0, transform: 'scale(.2) rotate(0deg)' }, { opacity: 1, transform: `scale(${(1.1 + Math.random() * .6).toFixed(2)}) rotate(${turn * 30}deg)`, offset: .4 }, { opacity: 0, transform: `scale(.3) rotate(${turn * 70}deg)` }], opts).onfinish = () => x.remove();
    }
  }
  if (!still) (function next() { setTimeout(() => { flare(); next(); }, 120 - Math.log(1 - Math.random()) * 800); })();   // random gaps (about one a second), not a beat
  function starField(faint) {
    starG = el('g', {}, skyLayer);
    for (let i = 0; i < 110; i++) {
      const tint = hash(i, 6.2), fill = tint < .14 ? '#FFE6BF' : tint < .28 ? '#D2E4FF' : '#FFFFFF';
      const kind = i % 7 === 3 ? 'spark' : hash(i, 9.1) < .25 ? 'glint' : '';
      const e = el('g', { fill, 'fill-opacity': f1((.7 + .3 * hash(i, 4.4)) * (faint ? .45 : 1)) }, starG);   // placed each resize
      let s;
      if (kind === 'spark') {
        s = el('g', { class: 'star spark' }, e);
        el('circle', { r: 4.2, 'fill-opacity': faint ? .07 : .16 }, s);
        el('path', { d: SPARK }, s);
        el('circle', { r: 1.1 }, s);
      } else s = el('circle', { class: kind ? 'star ' + kind : 'star', r: f1(.65 + .85 * hash(i, 5.1) ** 2) }, e);
      s.style.animationDuration = f1((kind === 'spark' ? 2.4 : kind === 'glint' ? 3.2 : 2.2) + 3.3 * hash(i, 7.7)) + 's';
      s.style.animationDelay = '-' + f1(hash(i, 8.8) * 7) + 's';   // start out of step with each other
      stars.push({ e, s, fx: hash(i, 2.2), fy: hash(i, 3.3) ** 1.5 });   // more stars high up, fewer near the horizon
    }
    if (faint) return;   // no shooting stars through cloud cover
    meteor = el('g', { style: 'display:none' }, starG);
    el('path', { d: 'M0 0 L-64 -1.1 L-64 1.1 Z', fill: 'url(#meteor-grad)' }, meteor);
    el('circle', { class: 'meteor-head', r: 1.3 }, meteor);
  }

  // the Moon: a real map of its near side (NASA LRO, public domain, from NASA's Scientific Visualization Studio
  // CGI Moon Kit), shown in its real phase with a soft edge between light and shadow, and the dark part faintly
  // lit by sunlight reflected off the Earth, as you see on a thin crescent
  const MOON_R = 16;
  (() => {
    const f = el('filter', { id: 'moon-soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); el('feGaussianBlur', { stdDeviation: .6 }, f);
    const h = el('filter', { id: 'moon-haze', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); el('feGaussianBlur', { stdDeviation: 1.3 }, h);   // seen through cloud
    const sl = el('radialGradient', { id: 'sun-light' }, defs);   // the soft daylight round the Sun
    [[0, .55], [.2, .3], [.5, .1], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#FFF4D6', 'stop-opacity': a }, sl));
    const g = el('radialGradient', { id: 'moon-halo' }, defs);
    [[.36, .9], [.5, .32], [.72, .08], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#E9EDF5', 'stop-opacity': a }, g));
  })();
  const moonMask = el('path', { fill: '#fff', filter: 'url(#moon-soft)' },
    el('mask', { id: 'moon-lit', maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 40, height: 40 }, defs));
  function buildMoon(ph) {
    const lit = (1 - Math.cos(2 * Math.PI * ph)) / 2;
    moon = el('g', WX.kind === 'cloudy' ? { filter: 'url(#moon-haze)' } : {}, skyLayer);
    el('circle', { r: f1(MOON_R * 2.6), fill: 'url(#moon-halo)', opacity: f1(.05 + .3 * lit) }, moon);   // soft glow, brighter as more is lit
    el('circle', { class: 'moon-dark', r: MOON_R }, moon);   // the unlit part still hides the stars behind it
    const face = extra => el('image', Object.assign({ href: 'moon.webp', x: -MOON_R, y: -MOON_R, width: 2 * MOON_R, height: 2 * MOON_R }, extra), moon);
    face({ opacity: .09 });   // earthshine
    face({ mask: 'url(#moon-lit)' });   // sunlit part
    moonMask.setAttribute('d', moonLit(MOON_R, ph));
  }

  // Night hilltop, from Sayyan's own photograph: on a rocky summit, figures take turns under the Moon --
  // a wolf, a second wolf, the man looking up at the sky, then a wolf howling -- each fading in as the last fades out.
  // Silhouettes traced from the photo; units are the photo's pixels (scene 640 x 460, hill foot at y = 460).
  const HILL_D = 'M400.5 265l10.5-0.5l9 1l12-1l10 3.5l8-0.5l7 4l5 0l9.5 3.5l10 6l9 8l19 13l22 23l15.5 5.5l0.5 2.5l-1 7l6 5l-2 8l2 3l6.5 1.5l9-1l2.5 3.5l5 2l3.5 3.5l7 1l12 7l3 10l8 4l12 3l19.5 10.5l1 3l-0.5 55.5l-641 0l-2.5-0.5l0-57l9-6l6-2l9-5l4.5-3.5l2-6l17.5-8.5l9.5-2.5l6 0l6 3l15-1l68 0l8.5-7.5l5.5-7.5l17.5-27.5l11.5-22.5l5 0l17-5l7-5l17-6l4 0l15-7l13 2l15-1l4-3l9-2l18 1l6 2l8-2l9 0l9-2l5 0.5l7-1.5l4-5l3-2l22-1l6-1z';
  const FIGS = [
    { d: 'M199.5 209l4.5 1.5l4-1l1.5 7.5l9 9l9.5 4.5l0.5 1.5l-2.5 6.5l-9 1l-5.5 4.5l-1 19l-4 16l-4.5 9.5l-3 2l-5.5 8.5l-2 16l1 14l-0.5 40.5l-3 1l-107 0l-7 1l2.5-6.5l-5.5-6.5l-1.5-7.5l5-12l0-6l2-3l2-12l8.5-17.5l8.5-9.5l20-15l18.5-9.5l7-1l8-4l9.5-9.5l6-3l6.5-5.5l3-4l1.5-3.5l-0.5-3.5l7.5-7.5l10.5-7.5zM160.5 318l4.5-0.5l2.5 2.5l1 13l2 5l-2 10l-4.5 1.5l-14 0l-6 1l-8.5 3.5l-15.5 13.5l-8 0l-2.5-1.5l-1-6l3.5-6.5l10.5-13.5l2-4l1-8l2.5-3.5l2-1l19-1l4-3z', mouth: [228, 231], howl: false },
    { d: 'M314.5 126l5 0l2.5 6.5l8 8l3 2l7 1l0.5 1.5l-3.5 7.5l-9.5 3.5l-3 4l2 13l0 4l-2 3l1 11l-3 3l0 5l-3 3l-1 10l-11 29l1 6l-1 7l2 22l2 4l5.5 2l-7 0.5l-4 4l-36 0l-1.5 12.5l-1.5 1.5l-25 1l-2 6l-2 1l-30 1l0-2l2-2l10-3l9 3l3 0l4.5-2.5l0-6l-3-12l0-11l1-9l4-9l0-8l7.5-14.5l8.5-11.5l6.5-15.5l11-10l3.5-6.5l1-7l6.5-5.5l6-10l0-9l4-4l11-18l6-4zM295.5 249l3.5 0.5l3.5 5.5l4 20l-0.5 7.5l-3 2l-2-0.5l-4 1.5l-3.5-1.5l-2-3l0-17l-1-3l1-8z', mouth: [340, 144], howl: false },
    { d: 'M382.5 9l3.5-0.5l3.5 1.5l5 6l6.5 2.5l1 4l3.5 3.5l0.5 4l-5.5 5l0 6l3 7l0 8l4 8l1 10l5 10l1 6l0 8l2 9l2 23l5 21l0 23l4 31l-1 2l-4.5 2.5l0 5l-3.5 5.5l-6.5 0.5l-4-1l-3 2l-9.5 25.5l0 4l3 7l3.5 1.5l14 0l3.5 4.5l5.5 2.5l4 6.5l-2 0.5l-17-5.5l-9 11.5l-31 3l-22 0l-1-1l7-3l7 0l7-3l3-2l2.5-3.5l-3-8l0-7l2-6l2-19l-1-9l-3.5-2.5l-6.5-0.5l-5-4l-1-2l0-7l2-14l0-23l2-20l6-33l-3-33l0-15l3-11l6.5-7.5l1.5-3.5l-8-13l0-6l3.5-9.5z', mouth: [406, 30], howl: false, man: true },
    { d: 'M539.5 172l2.5 0.5l1 3.5l-3.5 5l0 2l1.5 1.5l5 0l0.5 2.5l-11 10l-2 3l-1 6l1 5l-2 6l1 5l-6 11l0 4l-6 12l1 5l-3 9l-4 2l-2 3l-2 8l-1 24l-1 3l1.5 8l-1 0.5l-56.5-30.5l-0.5-1l2.5-7l-1-9l16.5-30.5l6.5-8.5l10.5-8.5l13-17l0-6l7.5-7.5l8.5-5.5l8-3l9 0z', mouth: [541, 172], howl: true }
  ];
  (() => {
    const f = el('filter', { id: 'scene-rim', x: '-10%', y: '-10%', width: '120%', height: '120%', 'color-interpolation-filters': 'sRGB' }, defs);
    el('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 7, result: 'h0' }, f);
    el('feFlood', { 'flood-color': '#8FA8D6', 'flood-opacity': .3 }, f);
    el('feComposite', { in2: 'h0', operator: 'in', result: 'halo' }, f);   // faint moonlight around the shapes
    el('feOffset', { in: 'SourceAlpha', dx: 0, dy: 2.4, result: 'sh' }, f);
    el('feComposite', { in: 'SourceAlpha', in2: 'sh', operator: 'out', result: 'edge' }, f);   // edges facing the Moon above
    el('feGaussianBlur', { in: 'edge', stdDeviation: .8, result: 'eb' }, f);
    el('feFlood', { 'flood-color': '#E6EEFF', 'flood-opacity': .7 }, f);
    el('feComposite', { in2: 'eb', operator: 'in' }, f);
    el('feComposite', { in2: 'SourceAlpha', operator: 'in', result: 'rim' }, f);
    const m = el('feMerge', {}, f);
    ['halo', 'SourceGraphic', 'rim'].forEach(k => el('feMergeNode', { in: k }, m));
    const mist = el('radialGradient', { id: 'wolf-mist' }, defs);
    [[0, .75], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#E8F0FF', 'stop-opacity': a }, mist));
    const fade = el('linearGradient', { id: 'hill-fade-g', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 640, y2: 0 }, defs);
    [[0, 0], [.14, 1], [.86, 1], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, fade));
    el('rect', { width: 640, height: 470, fill: 'url(#hill-fade-g)' }, el('mask', { id: 'hill-fade', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 640, height: 470 }, defs));
  })();
  function buildWolf() {
    const g = el('g', {}, wolfG), lit = el('g', { mask: 'url(#hill-fade)' }, g);   // the hill fades out at its sides, glow included
    el('path', { class: 'wolf-rock', d: HILL_D, 'fill-rule': 'evenodd' }, el('g', { filter: 'url(#scene-rim)' }, lit));
    // each figure is lit on its own, so it fades out as a whole instead of turning into a pale ghost
    const figs = FIGS.map(F => { const fg = el('g', { filter: 'url(#scene-rim)' }, lit); el('path', { class: 'wolf-fill', d: F.d, 'fill-rule': 'evenodd' }, fg); return fg; });
    const air = el('g', {}, g);   // breath and howl, outside the rim light
    wolf = { g, figs, mist: [0, 1, 2, 3].map(() => el('circle', { class: 'wolf-mist', r: 5 }, air)),
      arcs: [0, 1, 2].map(() => el('path', { class: 'howl', 'vector-effect': 'non-scaling-stroke' }, air)) };
  }
  function buildSky() {
    while (skyLayer.firstChild) skyLayer.removeChild(skyLayer.firstChild);
    while (wolfG.firstChild) wolfG.removeChild(wolfG.firstChild);
    sun = moon = meteor = wolf = starG = null; rays = []; stars = []; clouds = []; starKey = '';
    const k = WX.kind, wet = k === 'rain' || k === 'thunder', ph = moonPhase();
    skyLayer.classList.toggle('night', !WX.day);
    if (!WX.day && !wet) starField(k === 'cloudy');   // stars on every dry night, faint when overcast
    glow.on = still || WX.day || wet ? 0 : k === 'cloudy' ? .5 : 1;   // and starlight over the header video
    moonFull = Math.cos(2 * Math.PI * ph) <= -.96;   // 98%+ lit: about 2-3 nights a month
    if (!WX.day && !wet) buildWolf();   // the hilltop scene, every dry night
    if (!wet) {   // overcast skies still get the Sun or the Moon, pale behind the cloud
      if (WX.day) {
        const veiled = k === 'cloudy';
        sun = el('g', veiled ? { class: 'sun-veiled' } : {}, skyLayer);
        el('circle', { class: 'sun-light', r: veiled ? 120 : 95, fill: 'url(#sun-light)' }, sun);
        const disc = el('g', veiled ? { filter: 'url(#moon-haze)' } : {}, sun);
        el('circle', { class: 'sun-glow', r: 20 }, disc);
        if (!veiled) for (let i = 0; i < 10; i++) rays.push(el('line', { class: 'sun-ray', x1: 0, y1: -15, x2: 0, y2: -21, transform: `rotate(${i * 36})` }, disc));
        el('circle', { class: 'sun', r: 11 }, disc);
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
  // wind is shown by what it carries: dry leaves tumbling along on the breeze (and the fine dust above)
  const dryCols = [['#9C7442', '#6E4F2A'], ['#86663B', '#5A4224'], ['#B08A52', '#7A5E35'], ['#7A5A34', '#4F3A20']];
  const dryLeaves = Array.from({ length: 7 }, (_, i) => {
    const [c, dk] = dryCols[i % 4], e = el('g', { class: 'leaf' }, fxG);
    el('path', { d: LEAF, fill: c, stroke: c }, e);
    el('path', { class: 'leaf-vein', d: LEAF_VEINS }, e);
    el('path', { class: 'leaf-stem', d: LEAF_STEM, stroke: dk }, e);
    return { e, off: i * 173 + 40, v: 90 + (i * 37) % 70, y: 50 + (i * 31) % 110, s: .5 + (i % 3) * .14, ph: i * 1.7 };
  });
  const drops = Array.from({ length: 320 }, (_, i) => ({ x: hash(i, 1.3), y: hash(i, 2.7), v: hash(i, 4.1), far: hash(i, 5.9) < .33, open: hash(i, 7.3) < .25, k: hash(i, 8.6) }));
  // drizzle: fine slow dots; rain: streaks; heavy: long fast gusting streaks
  const RAINS = { drizzle: { per: 9, len: 4.5, v: 150, vr: 50, slant: .05 }, rain: { per: 8, len: 10, v: 300, vr: 90, slant: .14 }, heavy: { per: 4.5, len: 17, v: 470, vr: 110, slant: .2 } };

  function wxFrame(t) {
    glowFrame(t);
    const k = WX.kind, wet = k === 'rain' || k === 'thunder';
    const ist = new Date(clockNow() + 330 * 6e4), hr = ist.getUTCHours() + ist.getUTCMinutes() / 60;
    archerOn = !wet && (qs.get('scene') === 'archer' || (qs.get('scene') !== 'teacher' && hr >= 11 && hr < 14));   // About tab: the archer from 11 to 2 (?scene=archer to preview)
    const winter = WX.season === 'winter' && !wet, autumn = WX.season === 'autumn' && !wet;
    const windOn = WX.windy || winter;
    const lx = Math.max(16, (W - 1120) / 2 + 48);
    wxLabel.setAttribute('x', lx);
    if (wxKey !== lx + wxLabel.textContent) {   // backing pill so passing clouds never hide the label
      wxKey = lx + wxLabel.textContent;
      const w = wxLabel.textContent ? wxLabel.getComputedTextLength() : 0;
      wxBack.style.display = w ? '' : 'none';
      wxBack.setAttribute('x', lx - 8); wxBack.setAttribute('y', 1.5); wxBack.setAttribute('width', f1(w + 16));
      lblX0 = lx - 8; lblX1 = w ? lx + w + 8 : lblX0;
    }
    const sm = W < 640, sp = sunNow();
    if (sun) {   // the real Sun: rises on the left, highest in the middle around noon, sets on the right
      const s = (sm ? .85 : 1) * (1.2 - .2 * clamp(sp.alt / 12, 0, 1)), r = 21 * s;   // a little bigger near the horizon
      let [sx, sy] = skyXY(sp.alt, sp.az, r, sm);
      if (sy - r < 22 && sx + r > lblX0 && sx - r < lblX1) sy = 22 + r;   // never over the weather label
      const on = sp.alt > -.27;
      sun.style.display = on ? '' : 'none';
      if (on) {
        place(sun, sx, sy, ` scale(${s.toFixed(3)})`);
        rays.forEach((ray, i) => ray.setAttribute('transform', `rotate(${(i * 36 + t * 12).toFixed(1)})`));
        sun.setAttribute('opacity', f1((WX.kind === 'cloudy' ? .6 : 1) * clamp((sp.alt + .27) / 3, .2, 1)));
        const c = sp.alt < 2 ? '#FF8A3D' : sp.alt < 6 ? '#FFA94A' : sp.alt < 14 ? '#FFC64F' : '#FFE07E';   // orange near the horizon, pale yellow high up
        if (sun.dataset.c !== c) { sun.dataset.c = c; sun.style.setProperty('--sun', c); }
      }
    }
    if (heroEl) {   // daylight: 0 at night, rising from just before sunrise to full when the Sun is 8 degrees up (brighter video, lighter strip, haze)
      const dk = (WX.day || sp.alt > -2 ? clamp((sp.alt + 2) / 10, 0, 1) : 0).toFixed(2);
      if (heroEl.dataset.dk !== dk) { heroEl.dataset.dk = dk; heroEl.style.setProperty('--dayk', dk); }
    }
    let mx = 0, my = 0, mOn = false;
    if (moon) {   // the real Moon: we face south, so it rises on the left, climbs, and sets on the right.
      // Its horizon is drawn above the figures standing on the ground, so it never sits at anyone's feet.
      const s = (sm ? .8 : 1) * (moonFull ? 1.3 : 1), r = MOON_R * s;   // the full Moon is drawn bigger
      let low = 1;
      if (MOON_PIN !== null) { mx = W - (sm ? 44 : 120); my = sm ? 24 : 30; mOn = true; }
      else {
        const p = moonNow(), top = r + 4, sky = FLOOR + OFF - (sm ? 104 : 110);   // its horizon: clear of the heads, boards and masts below
        const east = cosD(p.alt) * sinD(p.az);   // +1 due east, -1 due west
        mx = W / 2 - east * (W / 2 - r - 6);
        my = sky - Math.pow(sinD(clamp(p.alt, 0, 90)), .6) * (sky - top);   // low in the sky near the horizon, at the top when overhead
        if (wolf && cur === scenes.about && wolf.g.style.display !== 'none') {   // over the night hilltop: above the man and the wolves
          if (!wolf.box || !wolf.box.width) { try { wolf.box = wolf.g.getBBox(); } catch (e) { wolf.box = null; } }
          if (wolf.box && wolf.box.width) {
            const sc = hillScale(sm), x0 = W - 8 - (wolf.box.x + wolf.box.width) * sc, peak = FLOOR + OFF + (wolf.box.y - 460) * sc;
            if (mx + r > x0) my = Math.max(top, Math.min(my, peak - r - 4));
          }
        }
        if (my - r < 22 && mx + r > lblX0 && mx - r < lblX1) my = 22 + r;   // never over the weather label
        mOn = p.alt > -.27;
        low = clamp((p.alt + .27) / 3, 0, 1) * (.6 + .4 * clamp(p.alt / 8, 0, 1));   // dimmer in the thick air low down, fading out as it sets
      }
      moon.style.display = mOn ? '' : 'none';
      if (mOn) {
        place(moon, mx, my, ` scale(${s})`);
        moon.setAttribute('opacity', f1((WX.kind === 'cloudy' ? .4 : 1) * low * (.5 + .5 * nk())));
      }
    }
    const mKey = W + ',' + OFF + (mOn ? ',' + Math.round(mx / 6) + ',' + Math.round(my / 6) : '');
    if (stars.length && starKey !== mKey) {   // re-place stars when the stage changes size or the Moon has moved
      starKey = mKey;
      const n = Math.round(clamp(W / (sm ? 8 : 12), 40, 110)), skyH = OFF + 50;
      stars.forEach((s, i) => {
        const x = s.fx * W, y = 4 + s.fy * skyH, show = i < n && !(mOn && Math.hypot(x - mx, y - my) < (sm ? 26 : 32));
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
    if (starG) starG.setAttribute('opacity', f1(nk()));   // stars fade at first light and come out after sunset
    if (wolf) wolf.g.style.display = cur === scenes.about ? '' : 'none';   // the hilltop belongs to the About tab
    hillOn = !!wolf && cur === scenes.about;
    if (wolf && cur === scenes.about) {   // 48 s cycle: each figure holds the summit for 9 s, with slow 3 s crossfades
      wolf.g.setAttribute('opacity', f1(nk()));   // and the whole hilltop fades with the night at dawn and dusk
      const sc = hillScale(sm);
      place(wolf.g, W - 8, FLOOR + OFF, ` scale(${-sc} ${sc}) translate(0 -460)`);   // flipped so they face the Moon
      const T = still ? 4 : t % 48;
      let cur = -1, cu = 0;
      wolf.figs.forEach((fg, i) => {
        const u = ((T - 12 * i + 1.5) % 48 + 48) % 48, a = still ? (i ? 0 : 1) : clamp(u / 2.5, 0, 1) * clamp((11.5 - u) / 2.5, 0, 1);   // one at a time: fade in, stay, fade out, then the next
        fg.style.display = a > 0 ? '' : 'none';
        if (a <= 0) return;
        fg.setAttribute('opacity', f1(a));
        if (a === 1 && (cur < 0 || u < cu)) { cur = i; cu = u; }
      });
      const F = cur >= 0 ? FIGS[cur] : null, h = still ? 1.2 : cu - 4, on = F && h >= 0 && h < 5;   // breath and howl only while fully there
      wolf.mist.forEach((m, j) => {   // breath in the cold air
        const age = (h + j * .9) % 3.6, vis = on && h > j * .9;
        m.style.display = vis ? '' : 'none';
        if (!vis) return;
        m.setAttribute('cx', f1(F.mouth[0] + 4 + age * 5)); m.setAttribute('cy', f1(F.mouth[1] - 3 - age * 15)); m.setAttribute('r', f1(4 + age * 5));
        m.setAttribute('opacity', f1(Math.min(1, age * 3) * (1 - age / 3.6) * (F.howl ? 1 : .55)));
      });
      wolf.arcs.forEach((a, j) => {   // faint sound waves while the wolf howls
        const vis = on && F.howl;
        a.style.display = vis ? '' : 'none';
        if (!vis) return;
        const u = 8 + (h * 20 + j * 17) % 50, r = 6 + u * .32, x = F.mouth[0] + u * .35, y = F.mouth[1] - u;
        a.setAttribute('d', `M${f1(x - r)} ${f1(y + r * .2)}Q${f1(x)} ${f1(y - r * .75)} ${f1(x + r)} ${f1(y - r * .2)}`);
        a.setAttribute('opacity', f1(.55 * (1 - u / 60)));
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
    // wind: dry leaves tumbling along (more and faster when it is really windy); dimmer at night
    dryLeaves.forEach((l, i) => {
      const show = windOn && !(cur && cur.noLeaves) && (WX.windy || i < 4);
      l.e.style.display = show ? '' : 'none';
      if (!show) return;
      const sp = WX.windy ? 2.4 : 1.2, x = ((t * l.v * sp + l.off) % (W + 140)) - 70;
      const y = l.y + OFF - 40 + Math.sin(t * 1.9 + l.ph) * 10 + Math.sin(t * .7 + l.ph * 2) * 6;
      const flip = .25 + .75 * Math.abs(Math.cos(t * 2.6 + l.ph));   // tumbling: the leaf turns edge-on and back
      place(l.e, x, y, ` rotate(${f1(((t * 160 + l.off) * (i % 2 ? 1 : -1)) % 360)}) scale(${f1(l.s * flip)} ${l.s})`);
      l.e.setAttribute('opacity', WX.day ? 1 : .5);
    });
    specks.forEach(s => {
      s.e.style.display = winter && !WX.day ? '' : 'none';   // night only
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
      WX.day = forcedNight() ? false : AT ? isDay(clockNow()) : true; WX.windy = o === 'windy' || qs.has('windy'); WX.text = `preview (${o})`;
    } else if (c) {
      WX.kind = kindOf(c.weather_code); WX.rain = rainOf(c.weather_code); WX.day = isDay(clockNow());
      WX.windy = c.wind_speed_10m >= 25 || c.wind_gusts_10m >= 40;
      WX.text = `${Math.round(c.temperature_2m)}°C, ${DESC[c.weather_code] || 'weather unavailable'}${WX.windy ? ', windy' : ''}`;
    } else {
      WX.kind = 'sunny'; WX.day = isDay(clockNow()); WX.windy = false; WX.text = '';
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
  setInterval(() => { if (still) render(0); if (forcedNight()) return; const d = isDay(clockNow()); if (d !== WX.day) { WX.day = d; buildSky(); } }, 30e3);   // switch at sunrise and sunset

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
