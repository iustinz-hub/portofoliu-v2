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

  // "by Iustin Cioban" written letter by letter
  document.querySelectorAll('[data-type]').forEach(el => {
    const t = el.textContent; el.textContent = '';
    [...t].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'c'; s.textContent = ch; s.style.setProperty('--i', i);
      el.appendChild(s);
    });
    const caret = document.createElement('span'); caret.className = 'caret'; el.appendChild(caret);
  });

  // stagger index for the project rows
  document.querySelectorAll('.projects li').forEach((li, i) => li.style.setProperty('--i', i));

  // intro -> page
  const intro = document.getElementById('intro');
  const start = () => document.body.classList.add('go');
  if (root.classList.contains('no-intro')) {
    start();
  } else {
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      intro.classList.add('lift');
      setTimeout(start, 250);
      setTimeout(() => intro.classList.add('gone'), 900);
    };
    // wait for the hero photo too, but never longer than ~4 s
    const img = document.querySelector('.ph-base');
    const ready = new Promise(r => (img.complete ? r() : (img.onload = img.onerror = r)));
    const minTime = new Promise(r => setTimeout(r, 2600));
    Promise.all([ready, minTime]).then(finish);
    setTimeout(finish, 4200);
    intro.addEventListener('click', finish);
  }

  // copy e-mail button
  document.querySelectorAll('.copy').forEach(btn => {
    const label = btn.querySelector('.copy-label');
    const email = btn.dataset.email;
    btn.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(email); ok = true; } catch (e) {
        const ta = document.createElement('textarea'); ta.value = email; document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) {}
        ta.remove();
      }
      if (!ok) { location.href = 'mailto:' + email; return; }
      btn.classList.add('done'); label.textContent = 'Email copiat';
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove('done'); label.textContent = email; }, 2200);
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  addEventListener('resize', () => { if (innerWidth > 760) set(false); });
})();
