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

  // hero: he is black and white; a click on him brings the original photo (colour, orange light) and back
  const hero = document.querySelector('.hero');
  const zone = document.querySelector('.pzone');
  if (hero && zone) {
    // where he stands inside each image (px of the 2800x1337 / 1300x2320 canvas, background-size: cover)
    const box = { d: [2800, 1337, 1803, 2444, 91], m: [1300, 2320, 214, 1252, 147] };
    const mq = matchMedia('(max-width: 600px)');
    const place = () => {
      const [cw, ch, x0, x1, y0] = box[mq.matches ? 'm' : 'd'];
      const W = hero.clientWidth, H = hero.clientHeight, k = Math.max(W / cw, H / ch);
      const ox = (W - cw * k) / 2, oy = (H - ch * k) / 2;
      Object.assign(zone.style, { left: ox + x0 * k + 'px', width: (x1 - x0) * k + 'px', top: Math.max(0, oy + y0 * k) + 'px' });
    };
    place(); addEventListener('resize', place);
    zone.addEventListener('click', () => {
      const on = hero.classList.toggle('lit');
      zone.setAttribute('aria-pressed', String(on));
    });
    // fetch the lit photo early so the first click is instant
    const litUrl = (getComputedStyle(document.querySelector('.lit-layer')).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
    if (litUrl) addEventListener('load', () => { new Image().src = litUrl; });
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
    // the hero photo is a CSS background: wait for that file before the intro lifts
    const bgEl = document.querySelector('.person-layer');
    const url = bgEl && (getComputedStyle(bgEl).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
    const ready = new Promise(r => { if (!url) return r(); const im = new Image(); im.onload = im.onerror = r; im.src = url; });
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
