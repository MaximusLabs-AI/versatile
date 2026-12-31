/* Recruitment: the package picker, the review row and the page's three scenes. Everything else arrives through shared/js/motion.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 901px)');

  // Pick a package: click, tap or arrow keys
  const box = $('[data-pick]'), tabs = $$('[role="radio"]', box), fees = $$('[data-fee]', box);
  const pick = (n, focus) => {
    box.style.setProperty('--n', n);
    tabs.forEach((b, i) => { b.setAttribute('aria-checked', i === n); b.tabIndex = i === n ? 0 : -1; });
    fees.forEach((f, i) => f.classList.toggle('is-on', i === n));
    if (focus) tabs[n].focus();
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pick((i + d + 3) % 3, true); }
    });
  });
  pick(1);

  // Drag the review row with a mouse, move it with the arrow keys; touch uses the browser's own scrolling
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

  // Scenes, once each. rc-hold is the start; taking it off lets the CSS move to the finished picture.
  // A scene waits until its block has faded in (motion.js), and is simply finished when a jump went past it.
  if (calm.matches) return;
  let scenes = [], asked = false;
  const seen = el => !el || (!el.classList.contains('m-wait') && +getComputedStyle(el).opacity > .6);
  const scene = (el, ready, faded) => { if (el.getBoundingClientRect().top >= innerHeight) { el.classList.add('rc-hold'); scenes.push({ el, ready, faded }); } };
  const check = () => {
    asked = false; let again = false;
    scenes = scenes.filter(({ el, ready, faded }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0) { el.classList.remove('rc-hold'); return false; }
      if (!ready(r, innerHeight)) return true;
      if (!seen(faded)) return again = true;
      el.classList.add('rc-go'); el.classList.remove('rc-hold'); return false;
    });
    if (again) look();
  };
  const look = () => { if (!asked && scenes.length) { asked = true; requestAnimationFrame(check); } };
  const gap = $('.rc-gap'), body = $('.rc-cal tbody'), ours = $('.rc-offer--vc'), half = (r, h) => r.top + r.height / 2 < h;
  if (wide.matches) {
    scene(gap, (r, h) => r.top < h * .7);
    scene(body, half, body.rows[3]);
    scene(ours, half, ours);
  } else {
    scene(gap, (r, h) => r.top < h * .96);
    $$('tr', body).slice(1).forEach(row => scene(row, (r, h) => r.top + r.height * .6 < h * .9, row));
  }
  const showAll = () => { scenes = []; $$('.rc-hold').forEach(el => el.classList.remove('rc-hold')); };
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
  addEventListener('beforeprint', showAll); wide.addEventListener('change', showAll); calm.addEventListener('change', showAll);
})();
