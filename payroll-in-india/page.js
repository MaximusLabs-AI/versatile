/* Payroll in India: the month's steps, the monthly pack, the review row and things that arrive. */
(() => {
  const root = document.documentElement; root.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 901px)');

  // One open at a time. Returns a function that opens item n.
  const single = (items, head, after) => {
    const open = n => {
      items.forEach((el, i) => { el.classList.toggle('is-on', i === n); $(head, el).setAttribute('aria-expanded', i === n); });
      if (after) after(n);
    };
    return open;
  };
  // Keeps the head you tapped where it was while the one above it closes
  const steady = (el, ms) => {
    const from = el.getBoundingClientRect().top, end = performance.now() + ms;
    const hold = () => {
      const d = el.getBoundingClientRect().top - from;
      if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' });
      if (performance.now() < end) requestAnimationFrame(hold);
    };
    requestAnimationFrame(hold);
  };

  // The month's steps
  const run = $('[data-run]'), list = $('.steps', run), steps = $$('.step', list);
  let now = 0, held = false, start = 0;
  const showStep = single(steps, '.step__h', n => { now = n; list.classList.toggle('at-3', n === 2); });
  const measure = () => {
    const h = innerHeight, bar = $('.nav')?.offsetHeight || 78;
    held = wide.matches && h >= 830 && !calm.matches;
    run.classList.toggle('is-tight', held && h < 890);
    run.classList.toggle('is-held', held);
    if (!held) return;
    const g = list.offsetHeight, stick = Math.max(bar + 8, bar + (h - bar - g) / 2);
    run.style.setProperty('--group', g + 'px'); run.style.setProperty('--stick', stick + 'px');
    start = run.getBoundingClientRect().top + scrollY - stick;
    follow();
  };
  const follow = () => {
    if (!held) return;
    start = run.getBoundingClientRect().top + scrollY - parseFloat(run.style.getPropertyValue('--stick'));
    const n = Math.min(4, Math.max(0, Math.floor((scrollY - start) / 200)));
    if (n !== now) showStep(n);
  };
  steps.forEach((el, i) => $('.step__h', el).addEventListener('click', e => {
    if (held) { scrollTo({ top: start + i * 200 + 100, behavior: 'instant' }); showStep(i); return; }
    if (i === now) return;
    if (!wide.matches) steady(e.currentTarget, calm.matches ? 50 : 340);
    showStep(i);
  }));
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', measure); wide.addEventListener('change', measure); calm.addEventListener('change', measure);
  measure(); addEventListener('load', measure); document.fonts?.ready.then(measure);

  // The monthly pack
  const sheets = $$('[data-pack] > li'), openSheet = single(sheets, '.leaf__h');
  sheets.forEach((el, i) => $('.leaf__h', el).addEventListener('click', e => {
    if (el.classList.contains('is-on')) return;
    if (!wide.matches) steady(e.currentTarget, calm.matches ? 50 : 440);
    openSheet(i);
  }));

  // Drag the review row with a mouse; touch and keys use the browser's own scrolling
  $$('[data-drag]').forEach(row => {
    let x = null, from = 0, moved = false;
    row.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { x = e.clientX; from = row.scrollLeft; moved = false; } });
    addEventListener('pointermove', e => {
      if (x === null) return;
      if (Math.abs(e.clientX - x) > 4) { moved = true; row.classList.add('is-drag'); }
      if (moved) row.scrollLeft = from - (e.clientX - x);
    });
    addEventListener('pointerup', () => { x = null; row.classList.remove('is-drag'); });
    row.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    row.addEventListener('dragstart', e => e.preventDefault());
  });

  // Guide tables: one column is highlighted, and on the phone it comes second so it is seen without a swipe
  const pick = { 'three ways': 1, 'five example payslips': 5, 'example monthly invoice': 4, 'what each option': 1, 'pf for one employee': 3 };
  const marked = $$('.gs figure').map(f => {
    const name = $('figcaption', f).textContent.toLowerCase(), key = Object.keys(pick).find(k => name.startsWith(k));
    return key && [$('table', f), pick[key]];
  }).filter(Boolean);
  marked.forEach(([t, n]) => [...t.rows].forEach(r => r.cells[n].classList.add('hl')));
  const second = () => marked.forEach(([t, n]) => {
    if (n < 2 || t.dataset.second === String(!wide.matches)) return;
    t.dataset.second = !wide.matches;
    [...t.rows].forEach(r => { const c = $('.hl', r); c.remove(); r.insertBefore(c, r.cells[wide.matches ? n : 1] || null); });
  });
  second(); wide.addEventListener('change', second);

  // Arrivals, once
  if (!calm.matches && 'IntersectionObserver' in window) {
    const below = el => el.getBoundingClientRect().top > innerHeight;
    const once = (els, margin, go) => {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { io.unobserve(e.target); go(e.target); } }), { rootMargin: margin });
      els.forEach(el => io.observe(el));
    };
    const blocks = $$('.month-sec > *, .scope-sec > *, .cost-sec > *, .rules-sec > *, .fit-sec > *, .askwho > *, .say-sec > *, .reg-sec > *, .gopen, .faq-sec .head, .longer, .faq__cta').filter(below);
    blocks.forEach(el => el.classList.add('p-wait'));
    once(blocks, '0px 0px -8% 0px', el => {
      el.classList.add('p-in'); el.classList.remove('p-wait');
      setTimeout(() => el.classList.remove('p-in'), 1000);
    });
    const grow = $$('[data-grow]').filter(el => below(el) && !el.closest('.guide'));
    grow.forEach(el => el.classList.add('p-hold'));
    once(grow, '0px 0px -30% 0px', el => { el.classList.add('p-grow'); el.classList.remove('p-hold'); });
    // The guide's bars wait until the guide is open and they are on screen
    const chart = $('.guide [data-grow]');
    if (chart) { chart.classList.add('p-hold'); const io = new IntersectionObserver(es => { if (es[0].isIntersecting && chart.closest('.guide.is-open')) { io.disconnect(); chart.classList.add('p-grow'); chart.classList.remove('p-hold'); } }, { rootMargin: '0px 0px -30% 0px' }); io.observe(chart); }
  }
})();
