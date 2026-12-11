/* A verse of the Quran on the top line of the page: a different one every day (India time), and none
   repeats within a year. 394 short verses that stand on their own; each year they come in a new order.
   Arabic: Tanzil Quran Text (Simple), (C) Tanzil Project, tanzil.net, used verbatim.
   English: Marmaduke Pickthall, The Meaning of the Glorious Koran (1930), public domain.
   The words play in one by one, Arabic first (right to left), then the English; click to play again.
   Preview any day with ?date=2027-03-14. */
(() => {
  const box = document.getElementById('ayah');
  if (!box || !window.fetch) { if (box) box.classList.add('ready'); return; }
  const DATA = '/ayat.json?v=5777026ee3';
  const ar = box.querySelector('.ayah-ar'), tx = box.querySelector('.ayah-tx'), ref = box.querySelector('.ayah-ref');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DAY = 864e5, IST = 330 * 6e4;
  const pick = (new URLSearchParams(location.search).get('date') || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);

  function today() {   // year, and day of the year counted from 0, in India
    const d = new Date(pick ? Date.UTC(+pick[1], +pick[2] - 1, +pick[3]) : Date.now() + IST), y = d.getUTCFullYear();
    return { y, n: Math.round((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, 0, 1)) / DAY) };
  }
  function order(n, year) {   // the same shuffle for every visitor, a different one each year
    let s = Math.imul(year, 0x9E3779B1) >>> 0;
    const rnd = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p;
  }
  function words(el, text, isArabic) {   // one span per word, so the words can come in one after another
    const list = [];
    text.split(' ').forEach(w => {   // a pause mark on its own stays with the word before it
      if (isArabic && list.length && /^[ۖ-ۭ]+$/.test(w)) list[list.length - 1] += ' ' + w; else list.push(w);
    });
    el.textContent = '';
    return list.map((w, i) => {
      if (i) el.appendChild(document.createTextNode(' '));
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w;
      el.appendChild(s);
      return s;
    });
  }
  function play() {
    if (still) return;
    box.classList.remove('play');
    void box.offsetWidth;   // restart the animation from the first word
    let t = .15;
    [...ar.querySelectorAll('.w')].forEach(s => { s.style.setProperty('--d', t.toFixed(2) + 's'); t += .17; });
    t += .25;
    [...tx.querySelectorAll('.w')].forEach(s => { s.style.setProperty('--d', t.toFixed(2) + 's'); t += .05; });
    ref.style.setProperty('--d', (t + .2).toFixed(2) + 's');
    box.classList.add('play');
  }

  let data = null;
  async function show() {
    if (!data) data = await fetch(DATA).then(r => { if (!r.ok) throw new Error('ayat ' + r.status); return r.json(); });
    const { y, n } = today(), list = data.ayat;
    const [s, v, arabic, english] = list[order(list.length, y)[n % list.length]];
    words(ar, arabic, true);
    words(tx, english, false);
    ref.textContent = `${data.names[s - 1]} ${s}:${v}`;
    ref.href = `https://tanzil.net/#${s}:${v}`;
    try {   // wait (briefly) for the Arabic font, so the words don't jump when it arrives
      await Promise.race([document.fonts.load('1em "Amiri Quran"', arabic), new Promise(r => setTimeout(r, 2500))]);
    } catch (e) { /* show it in the fallback font */ }
    box.classList.add('ready');
    play();
  }
  function atMidnight() {   // a new verse when the day changes in India
    const next = (Math.floor((Date.now() + IST) / DAY) + 1) * DAY - IST;
    setTimeout(() => { show().catch(() => {}); atMidnight(); }, next - Date.now() + 1000);
  }

  box.addEventListener('click', e => { if (!e.target.closest('a')) play(); });
  show().catch(() => box.classList.add('ready'));   // no data: keep the verse already in the page
  if (!pick) atMidnight();
})();
