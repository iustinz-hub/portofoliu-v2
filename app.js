(() => {
  const root = document.documentElement;
  const NS = 'http://www.w3.org/2000/svg';

  // wordmark letters as separate paths, so each one can animate
  const letters = [...document.querySelectorAll('#wordmark path')];
  document.querySelectorAll('svg[data-letters]').forEach(svg => {
    letters.forEach((p, i) => {
      const c = document.createElementNS(NS, 'path');
      c.setAttribute('d', p.getAttribute('d'));
      c.setAttribute('class', 'L');
      c.style.setProperty('--i', i);
      svg.appendChild(c);
    });
  });

  // about: split into words, light them up with scroll progress through the section
  const about = document.querySelector('.about');
  const textEl = document.querySelector('[data-words]');
  if (about && textEl) {
    const words = textEl.textContent.trim().split(/\s+/);
    textEl.textContent = '';
    const spans = words.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'w' + (w === 'offpixel' ? ' brandw' : '');
      s.textContent = w;
      textEl.appendChild(s);
      if (i < words.length - 1) textEl.appendChild(document.createTextNode(' '));
      return s;
    });
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = about.getBoundingClientRect();
      const total = about.offsetHeight - innerHeight;          // sticky travel
      const p = Math.min(1, Math.max(0, (-r.top + innerHeight * 0.35) / (total + innerHeight * 0.1)));
      const n = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < n));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  // projects: the item crossing the middle of the screen is the active one (number rolls, list lights up)
  const items = [...document.querySelectorAll('.work-item')];
  const roll = document.querySelector('.wi-roll');
  const lis = [...document.querySelectorAll('.wi-list li')];
  if (items.length && 'IntersectionObserver' in window) {
    const setActive = n => {
      items.forEach((it, i) => it.classList.toggle('on', i === n));
      lis.forEach((li, i) => li.classList.toggle('on', i === n));
      if (roll) roll.style.setProperty('--n', n);
    };
    const mid = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(+e.target.dataset.n); }),
      { rootMargin: '-50% 0px -50% 0px' });
    items.forEach(it => mid.observe(it));
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }),
      { rootMargin: '0px 0px -12% 0px' });
    items.forEach(it => seen.observe(it));
  } else items.forEach(it => it.classList.add('on', 'seen'));

  // hero directions (?d=1|2|3): the page measures where he stands and places the type around him
  const hero = document.querySelector('.hero');
  const dir = root.getAttribute('data-dir') || '1';
  document.querySelectorAll('.hero-pick a[data-d]').forEach(a => { const q = new URLSearchParams(location.search); q.set('d', a.dataset.d); a.href = '?' + q; });
  if (hero) {
    const svg = hero.querySelector('.word');
    const tAll = svg.querySelector('.w-all'), tOff = svg.querySelector('.w-off'), tPix = svg.querySelector('.w-pix'), dot = svg.querySelector('.w-dot');
    const tiles = hero.querySelector('.tiles'), tight = hero.querySelector('.tight');
    const mq = matchMedia('(max-width: 600px)');
    // image canvases and where he is in them: [canvas w, h, head top, neck, head x0, head x1, body x0, body x1]
    const FR = {
      1: { d: [2800, 1337, 387, 622, 1300, 1497, 1189, 1691], m: [1300, 2320, 424, 852, 470, 826, 270, 1175] },
      2: { d: [2800, 1337, 91, 391, 1945, 2196, 1803, 2444], m: [1300, 2320, 147, 636, 444, 852, 214, 1252] }
    };
    const map = (W, H) => {
      const f = FR[dir][mq.matches ? 'm' : 'd']; const [cw, ch] = f;
      const k = Math.max(W / cw, H / ch), ox = (W - cw * k) / 2, oy = (H - ch * k) / 2;
      return { k, ox, oy, X: v => ox + v * k, Y: v => oy + v * k, f };
    };
    const size = (t, px) => { t.setAttribute('font-size', px); t.setAttribute('x', 0); t.setAttribute('y', 0); return t.getBBox(); };
    const pad = () => (mq.matches ? 18 : Math.max(24, Math.min(48, innerWidth * .03)));
    // a small seeded random, so the knocked-off pixels are always the same
    const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);

    const layout = () => {
      const W = hero.clientWidth, H = hero.clientHeight, P = pad();
      const meta = hero.querySelector('.hero-meta'); meta.style.top = '';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      if (dir === '1') {
        // the word fills the width; its foot sits across his face, so his head stands in front of it
        const m = map(W, H), [, , ht, nk, hx0, hx1] = m.f;
        const base = m.Y(ht + (nk - ht) * (mq.matches ? .2 : .8));
        // his head sits over the "i" (index 4): the "p" stays whole beside him, so its tail reads as a letter
        let b = size(tAll, 100); const asc = -b.y / 100, wpe = b.width / 100;
        const ie = tAll.getExtentOfChar(4), iMid = (ie.x + ie.width / 2) / 100;   // per em, from the word's start
        const hc = m.X((hx0 + hx1) / 2);
        const F = Math.min((W - 2 * P) / wpe, (base - P * .6) / asc, (hc - P) / iMid, (W - P - hc) / (wpe - iMid));
        size(tAll, F);
        tAll.setAttribute('x', hc - iMid * F); tAll.setAttribute('y', base);
      } else if (dir === '2') {
        // the word bottom left, with the orange pixel of the logo; squares of the photo drift off him toward it
        const m = map(W, H), [, , ht, nk, hx0, hx1, bx0, bx1] = m.f;
        const metaH = hero.querySelector('.hero-meta').offsetHeight;
        let b = size(tAll, 100); const wpe = b.width / 100, desc = (b.y + b.height) / 100;
        const F = Math.min(mq.matches ? (W - 2 * P) / (wpe + .2) : W * .56 / wpe, H * .32);
        const base = H - P - metaH - (mq.matches ? 10 : 16) - desc * F;
        b = size(tAll, F);
        tAll.setAttribute('x', P); tAll.setAttribute('y', base);
        const s = F * .16; dot.setAttribute('width', s); dot.setAttribute('height', s);
        dot.setAttribute('x', P + b.width + F * .05); dot.setAttribute('y', base - s);
        // grid
        tiles.textContent = '';
        const T = Math.round(mq.matches ? W / 8 : W / 22), cols = Math.ceil(W / T), rows = Math.ceil(H / T);
        const face = { x0: m.X(hx0) - T * .6, x1: m.X(hx1) + T * .6, y0: m.Y(ht) - T, y1: m.Y(nk) + T * 1.2 };
        const body = { x0: m.X(bx0) - T, x1: Math.min(W, m.X(bx1) + T), y0: m.Y(ht) - T * 1.5, y1: m.Y(nk) + T * .8 };
        const textTop = base - F * .8;
        const url = (getComputedStyle(hero.querySelector('.lit-layer')).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
        const free = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = c * T, y = r * T, cx = x + T / 2, cy = y + T / 2;
          const inBody = cx > body.x0 && cx < body.x1 && cy > body.y0 && cy < body.y1;
          const inFace = cx > face.x0 && cx < face.x1 && cy > face.y0 && cy < face.y1;
          if (inBody && !inFace && cy < textTop) free.push([x, y]);
        }
        const n = Math.min(free.length, mq.matches ? 6 : 10), used = new Set();
        const add = (cls, x, y, extra) => { const d = document.createElement('div'); d.className = 'tile ' + cls; Object.assign(d.style, { left: x + 'px', top: y + 'px', width: T + 'px', height: T + 'px' }, extra || {}); tiles.appendChild(d); return d; };
        for (let i = 0; i < n; i++) {
          // no two knocked-off squares side by side
          let j, tries = 0;
          do { j = Math.floor(rnd() * free.length); tries++; }
          while (tries < 60 && (used.has(j) || [...used].some(u => Math.abs(free[u][0] - free[j][0]) <= T && Math.abs(free[u][1] - free[j][1]) <= T)));
          if (tries >= 60) break;
          used.add(j);
          const [x, y] = free[j];
          let dx, dy, k2 = 0;
          do { dx = -(1 + Math.floor(rnd() * (mq.matches ? 2 : 4))); dy = Math.floor(rnd() * 3) - 1; k2++; }
          while (k2 < 20 && (x + dx * T + T > face.x0 && x + dx * T < face.x1 && y + dy * T + T > face.y0 && y + dy * T < face.y1));
          if (k2 >= 20) continue;
          add('hole', x, y);
          add('frag', x, y, { backgroundImage: `url(${url})`, backgroundSize: `${m.f[0] * m.k}px ${m.f[1] * m.k}px`, backgroundPosition: `${m.ox - x}px ${m.oy - y}px`, transform: `translate(${dx * T}px, ${dy * T}px)` });
        }
        // a few orange pixels on the way from him to the word
        for (let i = 0; i < (mq.matches ? 3 : 5); i++) {
          const c = Math.floor(m.X(bx0) / T) - 1 - Math.floor(rnd() * (mq.matches ? 2 : 6));
          const rMax = Math.floor((textTop - T * 1.2) / T), rMin = Math.floor(rows * .18);
          const r = rMin + Math.floor(rnd() * Math.max(1, rMax - rMin));
          if (c >= 0) add('px', c * T + T * .25, r * T + T * .25, { width: T * .5 + 'px', height: T * .5 + 'px' });
        }
      } else {
        // poster: "off" at the left edge, "pixel" at the right edge, him standing in the gap
        const ih = tight.getBoundingClientRect().height || H * .94, iw = ih * 1100 / 2198;
        const sh = iw * (983 / 1100) * 1.1;        // shoulder width, with room for the sleeves
        if (mq.matches) {
          let b = size(tOff, 100); const wO = b.width / 100, asc = -b.y / 100; const wP = size(tPix, 100).width / 100;
          const F = (W - 2 * P) / (wO + wP + .06);
          size(tOff, F); size(tPix, F);
          const base = P + asc * F;
          tOff.setAttribute('x', P); tOff.setAttribute('y', base);
          tPix.setAttribute('x', P + (wO + .06) * F); tPix.setAttribute('y', base);
          tight.style.left = (W - iw) / 2 + 'px';
          meta.style.top = base + .26 * F + 'px';
        } else {
          const wO = size(tOff, 100).width / 100, wP = size(tPix, 100).width / 100;
          const F = Math.min((W - 2 * P - sh * 1.02) / (wO + wP), H * .4);
          const bO = size(tOff, F), bP = size(tPix, F);
          const gapL = P + bO.width, gapR = W - P - bP.width;
          const base = H * .6;
          tOff.setAttribute('x', P); tOff.setAttribute('y', base);
          tPix.setAttribute('x', gapR); tPix.setAttribute('y', base);
          tight.style.left = (gapL + gapR) / 2 - iw / 2 + 'px';
        }
      }
    };
    const run = () => { try { layout(); } catch (e) { console.error(e); } };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(run);
    if (tight.complete) run(); else tight.addEventListener('load', run);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(run, 120); });
    mq.addEventListener('change', run);
    if (dir === '2') {
      const fine = matchMedia('(hover: hover) and (pointer: fine)');
      hero.addEventListener('pointerenter', () => { if (fine.matches) hero.classList.add('fix'); });
      hero.addEventListener('pointerleave', () => { if (fine.matches) hero.classList.remove('fix'); });
      hero.addEventListener('click', () => { if (!fine.matches) hero.classList.toggle('fix'); });
    }
  }

  // intro: wordmark rises (to 1.3 s), orange sweeps up (1.35-2.2 s), short hold, then it lifts
  const intro = document.getElementById('intro');
  const start = () => document.body.classList.add('go');
  if (root.classList.contains('no-intro')) {
    start();
  } else {
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      intro.classList.add('lift');
      setTimeout(start, 300);
      setTimeout(() => intro.classList.add('gone'), 1000);
    };
    // the hero photos are CSS backgrounds or an img: wait for the visible ones before the intro lifts
    const urls = [...document.querySelectorAll('.lit-layer, .person-layer, .tight')]
      .filter(el => getComputedStyle(el).display !== 'none')
      .map(el => el.tagName === 'IMG' ? el.currentSrc || el.src : (getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1])
      .filter(Boolean);
    const ready = Promise.all(urls.map(u => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = u; })));
    Promise.all([ready, new Promise(r => setTimeout(r, 2550))]).then(finish);
    setTimeout(finish, 4500);
    intro.addEventListener('click', finish);
  }

  // contact card
  const cbtn = document.getElementById('contact-btn');
  const pop = document.getElementById('contact-pop');
  const setPop = open => { pop.hidden = !open; cbtn.setAttribute('aria-expanded', String(open)); };
  cbtn.addEventListener('click', e => { e.stopPropagation(); setPop(pop.hidden); });
  document.addEventListener('click', e => { if (!pop.hidden && !e.target.closest('.contact-wrap')) setPop(false); });

  // copy e-mail
  document.querySelectorAll('.copy').forEach(btn => {
    const label = btn.querySelector('.copy-label');
    const idle = label.textContent;
    const email = btn.dataset.email;
    btn.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(email); ok = true; } catch (e) {
        const ta = document.createElement('textarea'); ta.value = email; document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) {}
        ta.remove();
      }
      if (!ok) { location.href = 'mailto:' + email; return; }
      btn.classList.add('done'); label.textContent = 'Copiat';
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove('done'); label.textContent = idle; }, 2000);
    });
  });

  // mobile menu
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  const set = open => {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Închide meniul' : 'Deschide meniul');
  };
  burger.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { set(false); setPop(false); } });
  addEventListener('resize', () => { if (innerWidth > 760) set(false); });
})();
