/* Runs first on every page. */
document.documentElement.classList.add('js');
// Refuse to be shown inside another site's frame (stops click-tricks such as clickjacking).
if (window.top !== window.self) {
  document.documentElement.classList.add('framed');
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* blocked by the browser: the page stays hidden */ }
}

// Theme, chosen with the ghost button at the top right: Night -> Wolf -> Tiger fire -> Tiger gold.
// Remembered on this device, and set here, before the page paints, so it never flashes the wrong colours.
(() => {
  const ORDER = ['night', 'wolf', 'fire', 'gold'];
  const NAME = { night: 'Night', wolf: 'Wolf', fire: 'Tiger fire', gold: 'Tiger gold' };
  const BAR = { night: '#0B1426', wolf: '#141414', fire: '#0E0806', gold: '#16100A' };   // browser bar colour on phones
  const WALL = { wolf: '/themes/wolf.webp', fire: '/themes/tiger-fire.webp', gold: '/themes/tiger-gold.webp' };
  const root = document.documentElement;
  let now = 'night';
  try { now = localStorage.getItem('theme') || 'night'; } catch (e) { /* storage blocked: Night */ }
  if (!ORDER.includes(now)) now = 'night';
  const apply = t => {
    if (t === 'night') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute('content', BAR[t]);
  };
  apply(now);

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('ghost'), tag = document.getElementById('ghost-name');
    if (!btn) return;
    const say = () => btn.setAttribute('aria-label', `Change theme (now ${NAME[now]})`);
    say();
    let warmed = false;   // fetch the wallpapers only once someone reaches for the ghost
    const warm = () => { if (warmed) return; warmed = true; Object.values(WALL).forEach(u => { new Image().src = u; }); };
    ['pointerenter', 'focus', 'touchstart'].forEach(ev => btn.addEventListener(ev, warm, { passive: true }));
    let hide = 0;
    btn.addEventListener('click', () => {
      warm();
      now = ORDER[(ORDER.indexOf(now) + 1) % ORDER.length];
      try { localStorage.setItem('theme', now); } catch (e) { /* not remembered, still changes */ }
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !calm) document.startViewTransition(() => apply(now)); else apply(now);   // cross-fade where the browser can
      say();
      btn.classList.remove('boo'); void btn.offsetWidth; btn.classList.add('boo');
      if (tag) { tag.textContent = NAME[now]; tag.classList.add('show'); clearTimeout(hide); hide = setTimeout(() => tag.classList.remove('show'), 1600); }
    });
  });
})();
