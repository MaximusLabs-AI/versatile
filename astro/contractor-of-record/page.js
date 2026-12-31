/* Contractor of record: the file that fills, the fee picker, the invoice columns and the review row. Arrivals come from shared/js/motion.js. */
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 901px)');
  const arrows = (e, n, now) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); return (now + d + n) % n; } if (e.key === 'Home') { e.preventDefault(); return 0; } if (e.key === 'End') { e.preventDefault(); return n - 1; } return -1; };

  /* The contractor's file. On a computer one file fills; on the phone each step holds its own copy of it. */
  const run = $('.cr-run'), list = $('.cr-steps', run), steps = $$('.cr-step', run), heads = steps.map(s => $('.cr-h', s)), stack = $('.cr-stack', run);
  $$('.cr-date, .cr-title', run).forEach(x => x.setAttribute('aria-hidden', 'true')); /* the step button already says both */
  let now = 0, timer = 0, played = false;
  const fill = (box, n) => $$('.cr-sheet', box).forEach((s, i) => { s.classList.toggle('is-in', i <= n); s.classList.toggle('is-front', i === n); s.style.setProperty('--d', Math.max(0, n - i)); });
  steps.forEach((s, i) => {
    const copy = stack.cloneNode(true); fill(copy, i);
    $$('.cr-sheet:not(.is-in)', copy).forEach(x => x.remove()); $('.cr-slot', s).append(copy);
  });
  const show = n => {
    now = n; fill(stack, Math.max(0, n));
    steps.forEach((s, i) => {
      const on = i === n; s.classList.toggle('is-on', on);
      if (wide.matches) { heads[i].setAttribute('aria-checked', on); heads[i].tabIndex = on ? 0 : -1; } else heads[i].setAttribute('aria-expanded', on);
    });
  };
  const roles = () => {
    const w = wide.matches; run.classList.toggle('is-wide', w);
    if (w) { list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', 'Steps'); } else { list.removeAttribute('role'); list.removeAttribute('aria-label'); }
    steps.forEach((s, i) => {
      w ? s.setAttribute('role', 'none') : s.removeAttribute('role');
      const h = heads[i]; if (w) { h.setAttribute('role', 'radio'); h.removeAttribute('aria-expanded'); } else { h.removeAttribute('role'); h.removeAttribute('aria-checked'); h.removeAttribute('tabindex'); }
    });
    show(w && calm.matches ? 4 : now < 0 ? 0 : now);
  };
  const stop = () => { played = true; clearTimeout(timer); timer = 0; };
  /* Keeps the step you tapped where it was while the one above it closes */
  const steady = el => {
    const from = el.getBoundingClientRect().top, end = performance.now() + (calm.matches ? 50 : 340);
    let on = true; ['wheel', 'touchmove'].forEach(t => addEventListener(t, () => { on = false; }, { once: true, passive: true }));
    const hold = () => { if (!on) return; const d = el.getBoundingClientRect().top - from; if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' }); if (performance.now() < end) requestAnimationFrame(hold); };
    requestAnimationFrame(hold);
  };
  heads.forEach((h, i) => h.addEventListener('click', () => {
    stop(); if (wide.matches) return show(i);
    run.classList.add('did-tap'); steady(h); show(i === now ? -1 : i);
  }));
  list.addEventListener('keydown', e => { if (!wide.matches) return; const n = arrows(e, steps.length, now); if (n >= 0) { stop(); show(n); heads[n].focus(); } });
  ['pointerdown', 'keydown', 'focusin'].forEach(t => run.addEventListener(t, stop));
  roles(); wide.addEventListener('change', () => { stop(); roles(); }); calm.addEventListener('change', () => { stop(); roles(); });
  if ('IntersectionObserver' in window) {
    const need = Math.min(.75, innerHeight * .8 / 720), io = new IntersectionObserver(([e]) => {
      if (played || !wide.matches || calm.matches) return;
      if (e.intersectionRatio >= need - .01) { io.disconnect(); const next = () => { show(now + 1); timer = now < 4 ? setTimeout(next, 1200) : 0; }; timer = setTimeout(next, 700); }
      else if (e.boundingClientRect.bottom < 0) { io.disconnect(); show(4); }
    }, { threshold: [0, need] });
    io.observe(run);
  }

  /* Pick a fee: both bars change on one scale, the totals swap */
  const pick = $('.cr-pick'), fees = $$('.cr-pick__b', pick), row = $('.cr-pick__r', pick);
  row.setAttribute('role', 'radiogroup');
  const choose = (n, moved) => {
    const d = fees[n].dataset, v = { fee: d.fee, a: d.a, ad: d.ad, b: d.b, bd: d.bd };
    fees.forEach((b, i) => { b.setAttribute('role', 'radio'); b.removeAttribute('aria-pressed'); b.setAttribute('aria-checked', i === n); b.tabIndex = i === n ? 0 : -1; });
    if (!moved) return;
    pick.style.setProperty('--f', Number(d.fee.replace(/\D/g, '')) / 200000);
    $$('[data-v]', pick).forEach((el, i) => { el.textContent = v[el.dataset.v]; el.style.animation = 'none'; el.offsetWidth; el.style.animation = calm.matches ? '' : `m-step .24s var(--ease) ${Math.ceil(i / 2) * 30}ms backwards`; });
    $('[data-say]', pick).textContent = `${d.a} ${d.ad}, total if no GST is billed to you. ${d.b} ${d.bd}, total if 18% GST is billed to you.`;
  };
  const chosen = () => fees.findIndex(b => b.getAttribute('aria-checked') === 'true');
  choose(1);
  fees.forEach((b, i) => b.addEventListener('click', () => { if (i !== chosen()) choose(i, true); }));
  row.addEventListener('keydown', e => { const n = arrows(e, fees.length, chosen()); if (n >= 0) { choose(n, true); fees[n].focus(); } });

  /* The same invoice, two ways: grows once, from the ground */
  const cols = $('.cr-cols');
  if (!calm.matches && 'IntersectionObserver' in window && cols.getBoundingClientRect().top > innerHeight) {
    cols.classList.add('is-held');
    const need = Math.min(.85, innerHeight * .6 / cols.offsetHeight);
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= need - .01 || e.boundingClientRect.top < 0) { io.disconnect(); cols.classList.add('is-grown'); cols.classList.remove('is-held'); } }, { threshold: [0, need] });
    io.observe(cols);
    addEventListener('beforeprint', () => cols.classList.remove('is-held'));
  }

  /* Drag the review row with a mouse; touch and keys use the browser's own scrolling */
  $$('[data-drag]').forEach(rail => {
    let x = null, from = 0, moved = false;
    rail.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { x = e.clientX; from = rail.scrollLeft; moved = false; } });
    addEventListener('pointermove', e => { if (x === null) return; if (Math.abs(e.clientX - x) > 4) { moved = true; rail.classList.add('is-drag'); } if (moved) rail.scrollLeft = from - (e.clientX - x); });
    addEventListener('pointerup', () => { x = null; rail.classList.remove('is-drag'); });
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    rail.addEventListener('dragstart', e => e.preventDefault());
  });
})();
