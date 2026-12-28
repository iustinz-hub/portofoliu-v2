// direction 4: the hero is pinned while you scroll through it.
// e1 (0-55 %): the photo zooms to his shoulder, the big line leaves, the small line and the orange pixel come in.
// e2 (35-90 %): the cards slide in from the right; if they do not fit, the row keeps moving left at the end.
(() => {
  const sec = document.querySelector('.h4');
  if (!sec || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stick = sec.querySelector('.h4-stick');
  const cards = [...sec.querySelectorAll('.h4-card')];
  const row = sec.querySelector('.h4-cards');
  const clamp = v => Math.min(1, Math.max(0, v));
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const out = t => 1 - Math.pow(1 - t, 3);
  let ticking = false;
  const frame = () => {
    ticking = false;
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const e1 = inOut(clamp(p / .55)), e2 = out(clamp((p - .35) / .55)), e3 = inOut(clamp((p - .8) / .2));
    stick.style.setProperty('--e1', e1.toFixed(4));
    const left = row.offsetLeft, w = row.scrollWidth;
    const shift = Math.max(0, w - (innerWidth - left * 2));
    cards.forEach((c, i) => {
      const x = (1 - e2) * (innerWidth * 1.02 - left + i * innerWidth * .14) - shift * e3;
      c.style.transform = `translateX(${x.toFixed(1)}px)`;
    });
  };
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();
})();
