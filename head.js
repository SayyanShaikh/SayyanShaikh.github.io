/* Runs first on every page. */
document.documentElement.classList.add('js');
// Refuse to be shown inside another site's frame (stops click-tricks such as clickjacking).
if (window.top !== window.self) {
  document.documentElement.classList.add('framed');
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* blocked by the browser: the page stays hidden */ }
}
