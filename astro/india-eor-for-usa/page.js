/* India EOR for USA. Everything reads and shows its finished picture without this file.
   1 us-meet   2 us-terms   3 us-bill   4 us-clock   5 review row by mouse   6 keyboard order and form names */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)"), holds = matchMedia("(min-width: 901px) and (min-height: 800px)");
  /* The Indian day, in hours after 7 am in India: it starts at 9:30 am, moves 4 hours later and is 9 hours long. A US day is 8 hours.
     Each US day's own start and shared hours are in data-start and data-shared in page.html. */
  const DAY = { start: 2.5, later: 4, long: 9, us: 8 };
  const plays = !still.matches && "IntersectionObserver" in window, clamp = (x) => Math.max(0, Math.min(1, x));
  /* runs once when el is on screen, or has already been passed */
  const once = (el, run, margin) => { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting || x.boundingClientRect.top < 0)) { io.disconnect(); run(); } }, { rootMargin: `0px 0px ${margin} 0px` }); io.observe(el); };

  /* 1. us-meet: two photos that meet, once */
  const meet = $(".us-meet"), met = () => { meet.classList.add("go"); setTimeout(() => meet.classList.add("is-done"), 1500); };
  if (!plays) meet.classList.add("is-done"); else wide.matches ? met() : once($(".us-meet__both"), met, "-12%");

  /* 2. us-terms: the In India column goes from 94% to full size, once, on a computer */
  const india = $(".us-terms__india");
  if (plays && wide.matches && india.getBoundingClientRect().top > innerHeight * .7) { india.classList.add("is-lift"); once(india, () => { india.classList.add("go"); setTimeout(() => india.classList.remove("go", "is-lift"), 700); }, "-22%"); }

  /* 3. us-bill: the salary part grows, then the other three */
  const bill = $(".us-bill__bar");
  if (plays && bill.getBoundingClientRect().top > innerHeight * .8) { bill.classList.add("is-set"); once(bill, () => bill.classList.add("go"), "-14%"); }

  /* 4. us-clock: working hours. show(p) draws any moment from 0, the standard day, to 1, the late day */
  const clock = $(".us-clock"), play = $(".us-clock__play"), rows = $$(".us-clock__row"), picks = $$(".us-clock__pick button"), big = $(".us-clock__n"), name = $(".us-clock__w");
  let pick = 0, at = 1, free = false, frame = 0;
  const shared = (r, p) => { const from = DAY.start + DAY.later * p, us = +r.dataset.start; return Math.max(0, Math.min(from + DAY.long, us + DAY.us) - Math.max(from, us)); };
  const say = (h) => Math.floor(h + .001) + " h", put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const figure = () => put(big, say(wide.matches ? shared(rows[pick], at) : +rows[pick].dataset.shared));
  const show = (p) => {
    at = p; play.style.setProperty("--p", p); play.style.setProperty("--y", clamp(p * 2)); play.style.setProperty("--q", clamp((p - .86) / .14));
    rows.forEach((r) => { const h = shared(r, p); r.style.setProperty("--h", h); put($("b", r), say(h)); }); figure();
  };
  const run = (ms, ease = (x) => 1 - (1 - x) ** 3) => { cancelAnimationFrame(frame); const from = at, t0 = performance.now(); const go = (t) => { const x = clamp((t - t0) / ms); show(from + (1 - from) * ease(x)); if (x < 1) frame = requestAnimationFrame(go); }; frame = requestAnimationFrame(go); };
  const choose = (i, user) => {
    pick = i; picks.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i))); rows.forEach((r, n) => r.classList.toggle("is-on", n === i));
    if (user && at < 1) { free = true; run(300); }          /* a choice is about the late day, so the slide finishes first and stays finished */
    figure(); put(name, picks[i].textContent);
    if (plays) [big, name].forEach((el, n) => el.animate([{ opacity: 0, translate: "0 12px" }, {}], { duration: 300, delay: n * 60, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "backwards" }));
  };
  picks.forEach((b, i) => {
    b.addEventListener("click", () => i === pick ? free || at === 1 || ((free = true), run(300)) : choose(i, true));
    b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + picks.length) % picks.length; picks[n].focus(); choose(n, true); });
  });
  rows.forEach((r, i) => r.addEventListener("click", () => i !== pick && choose(i, true)));
  if (plays) {
    let busy = false;
    const panel = $(".us-clock__panel"), follow = () => {
      busy = false; if (free || !holds.matches) return;
      const room = clock.offsetHeight - panel.offsetHeight; if (room < 10) return;
      const p = clamp((parseFloat(getComputedStyle(panel).top) - clock.getBoundingClientRect().top) / (room * .92)); if (p !== at) show(p);
    };
    const look = () => { if (!busy) { busy = true; requestAnimationFrame(follow); } };
    addEventListener("scroll", look, { passive: true }); addEventListener("resize", look);
    if (holds.matches) follow();
    else { const box = wide.matches ? panel : play; if (box.getBoundingClientRect().top > innerHeight * .6) { show(0); once(box, () => run(1600, (x) => x * x * (3 - 2 * x)), wide.matches ? "-50%" : "-45%"); } }
    holds.addEventListener("change", () => holds.matches ? follow() : show(1));
    addEventListener("beforeprint", () => show(1));
  }

  /* 5. The review row swipes by touch and trackpad on its own; this adds dragging with a mouse */
  $$("[data-drag]").forEach((row) => {
    let x = 0, from = 0, on = false, moved = false;
    row.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button) return; on = true; moved = false; x = e.clientX; from = row.scrollLeft; });
    addEventListener("pointermove", (e) => {
      if (!on) return; const d = e.clientX - x;
      if (!moved && Math.abs(d) < 6) return; moved = true; row.classList.add("is-drag"); row.scrollLeft = from - d;
    });
    const end = () => { on = false; row.classList.remove("is-drag"); };
    addEventListener("pointerup", end); addEventListener("pointercancel", end);
    row.addEventListener("dragstart", (e) => e.preventDefault());
    row.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  /* 6. The board shows the two buttons above "Longer reading", so the keyboard meets them in that order */
  const cta = $(".faq__cta"), longer = $(".faq__side .longer"); if (cta && longer) longer.before(cta);
  /* W-8BEN-E and W-2 never break over two lines, also in the shared guide and questions */
  $$("#guide, #faq").forEach((part) => {
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT); let n;
    while ((n = walk.nextNode())) if (/W-(8BEN-E|2)\b/.test(n.data)) n.data = n.data.replace(/W-8BEN-E|W-2\b/g, (w) => w.replaceAll("-", "\u2011"));
  });
})();
