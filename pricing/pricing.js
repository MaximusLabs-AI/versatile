/* Pricing page: salary picker, deposit scene, tables and questions. Without this file everything shows. */
(() => {
  const root = document.documentElement; root.classList.add('js');
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 900px)');
  const EASE = 'cubic-bezier(.2,0,0,1)';

  /* Lists where one item is open at a time. data-acc="phone" folds on phones only. */
  $$('[data-acc]').forEach((group, g) => {
    const items = $$('[data-acc-item]', group), only = group.dataset.acc === 'phone';
    const mark = () => items.forEach(it => { const b = $('.ab', it); if (b) b.setAttribute('aria-expanded', it.classList.contains('is-open')); });
    const toggle = item => {
      const was = item.classList.contains('is-open'), before = items.map(i => i.offsetHeight);
      items.forEach(i => { i.getAnimations().forEach(a => a.cancel()); i.classList.toggle('is-open', i === item && !was); });
      mark();
      if (still.matches) return;
      const after = items.map(i => i.offsetHeight);
      items.forEach((i, n) => { if (before[n] !== after[n]) i.animate([{ height: before[n] + 'px', overflow: 'clip' }, { height: after[n] + 'px', overflow: 'clip' }], { duration: 300, easing: EASE }); });
      if (!was) $$('[data-acc-body]', item).forEach(b => b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: EASE }));
    };
    const build = () => {
      const on = !only || phone.matches;
      items.forEach((it, n) => {
        const h = $('[data-acc-head]', it); let b = $('.ab', h);
        if (on && !b) {
          const bodies = $$('[data-acc-body]', it); bodies.forEach((x, k) => { x.id ||= `acc-${g}-${n}-${k}`; });
          b = document.createElement('button'); b.type = 'button'; b.className = 'ab'; b.setAttribute('aria-controls', bodies.map(x => x.id).join(' '));
          const s = document.createElement('span'); s.append(...h.childNodes); b.append(s, document.createElement('i')); h.append(b);
          b.addEventListener('click', () => toggle(it));
        } else if (!on && b) { h.append(...$('span', b).childNodes); b.remove(); }
      });
      mark();
    };
    build(); if (only) phone.addEventListener('change', build);
  });

  /* 04: three buttons on a phone choose which amount shows */
  const cost = $('[data-cost]');
  if (cost) {
    const bar = $('[data-cost-tabs]', cost), names = $$('thead th', cost).slice(1).map(t => t.textContent);
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Amount to show'); cost.dataset.col = 0;
    names.forEach((n, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === 0);
      b.addEventListener('click', () => { cost.dataset.col = i; bar.style.setProperty('--i', i); $$('button', bar).forEach((x, k) => x.setAttribute('aria-pressed', k === i)); cost.classList.remove('sw'); void cost.offsetWidth; cost.classList.add('sw'); });
      bar.append(b);
    });
    bar.hidden = false;
  }

  /* 06: pick a salary; the invoice and the payslip change together */
  const pick = $('[data-pick]');
  if (pick) {
    const bar = $('[data-pick-btns]', pick), panels = $$('[data-pick-panel]', pick); let at = panels.findIndex(p => p.classList.contains('is-on'));
    const btns = panels.map((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'pick-' + i; b.textContent = p.dataset.pickPanel; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'slip-' + i);
      p.id = 'slip-' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.addEventListener('click', () => go(i)); bar.append(b); return b;
    });
    const mark = () => { bar.style.setProperty('--i', at); btns.forEach((b, i) => { b.setAttribute('aria-selected', i === at); b.tabIndex = i === at ? 0 : -1; }); };
    const go = i => {
      if (i === at) return;
      const from = panels[at], to = panels[i];
      $$('.sbar', to).forEach((sb, k) => {
        const segs = [...sb.children], old = [...$$('.sbar', from)[k].children].map(e => e.getBoundingClientRect().width);
        segs.forEach(s => { s.dataset.w ||= s.style.width; });
        sb.classList.remove('sliding'); if (!still.matches) { segs.forEach((s, n) => { s.style.width = old[n] + 'px'; }); void sb.offsetWidth; sb.classList.add('sliding'); }
        segs.forEach(s => { s.style.width = s.dataset.w; });
      });
      from.classList.remove('is-on'); to.classList.add('is-on'); at = i; mark();
      $$('.tot', to).forEach(t => { t.classList.remove('fade'); void t.offsetWidth; t.classList.add('fade'); });
    };
    bar.addEventListener('keydown', e => {
      const n = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: btns.length - 1 }[e.key]; if (n === undefined) return;
      e.preventDefault(); const t = (n + btns.length) % btns.length; go(t); btns[t].focus();
    });
    mark(); bar.hidden = false;
  }

  /* 07: the card holds for 900px of scrolling while the deposit goes in, waits and comes back */
  const hold = $('[data-hold]');
  if (hold) {
    const card = $('.dates', hold), flow = $('.flow', hold), mids = $$('.flow__mid', hold), fits = matchMedia('(min-width: 901px) and (min-height: 830px)');
    const clamp = v => Math.min(1, Math.max(0, v)), out = v => 1 - (1 - v) ** 3; let on = false, top = 0, busy = false;
    const draw = () => {
      busy = false; if (!on) return;
      const p = clamp((top - hold.getBoundingClientRect().top) / 900), run = clamp((p - .2) / .5), set = (k, v) => flow.style.setProperty(k, v);
      set('--in-y', out(clamp(p / .2))); set('--run', run); set('--rb', run > .02 ? '0px' : '24px'); set('--re', p > .7 ? '24px' : '0px'); set('--out-y', out(clamp((p - .7) / .2)));
      mids.forEach((m, i) => m.style.setProperty('--o', out(clamp((run - (.27 + i * .22)) / .16)))); flow.classList.toggle('late', run < .42);
    };
    const size = () => {
      on = fits.matches && !still.matches; hold.classList.toggle('is-held', on);
      if (!on) { flow.removeAttribute('style'); flow.classList.remove('late'); mids.forEach(m => m.removeAttribute('style')); return; }
      const head = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 78, h = card.offsetHeight; top = Math.max(head + 8, head + (innerHeight - head - h) / 2);
      hold.style.setProperty('--ch', h + 'px'); hold.style.setProperty('--ct', top + 'px'); draw();
    };
    addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener('resize', size); still.addEventListener('change', size); document.fonts?.ready.then(size); size();
  }

  /* Arrivals: once, only for things still below the screen */
  if (!still.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    const wait = (el, c) => { if (el && el.getBoundingClientRect().top > innerHeight) { el.classList.add(c); io.observe(el); } };
    $$('.px.sec > *').forEach(el => { if (!el.matches('.hold, .ten') && !el.querySelector('.hold')) wait(el, 'rise-in'); });
    $$('.ten > *').forEach(el => wait(el, 'rise-in')); if (hold && !hold.classList.contains('is-held') && phone.matches) $$('.flow > li', hold).forEach(el => wait(el, 'rise-in')); 
    $$('[data-bars] tbody').forEach(t => { [...t.rows].forEach((r, i) => r.style.setProperty('--d', i * .7 + 's')); wait(t, 'grow-in'); });
    wait($('.vs__us'), 'lift-in');
  }

  /* 13: mark the first section in the contents list as soon as the guide opens */
  $('.gmore .btn')?.addEventListener('click', () => setTimeout(() => dispatchEvent(new Event('scroll')), 200));

  /* Phone bar: this page links to the calculator, not to itself. The bar only shows when scripts run. */
  const calc = $('.bar .btn--pale');
  if (calc) { calc.textContent = 'Run the calculator'; calc.href = 'https://versatile.club/tools/employee-cost-calculator/'; }

  /* 11: drag the review row with a mouse */
  $$('[data-slide]').forEach(r => {
    let x = 0, s = 0, down = false, moved = false;
    r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x = e.clientX; s = r.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; if (Math.abs(e.clientX - x) > 4) { moved = true; r.classList.add('drag'); } if (moved) r.scrollLeft = s - (e.clientX - x); });
    addEventListener('pointerup', () => { down = false; r.classList.remove('drag'); });
    r.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true); r.addEventListener('dragstart', e => e.preventDefault());
  });
})();
