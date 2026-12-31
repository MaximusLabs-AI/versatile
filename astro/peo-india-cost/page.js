/* PEO India cost. Everything reads and shows its finished picture without this file.
   1 the two sheets   2 budget bar   3 salary picker   4 review row by mouse   5 keyboard order in the questions */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /* 1. Computer at least 880px high: the sheets hold for 700px of scrolling. The band sits on one US line at a time and
     that line's India match is written. Scrolling up takes it back. Anywhere else every line simply shows. */
  const hold = $(".pc-hold");
  if (hold) {
    const body = $(".pc-in", hold), size = () => hold.style.setProperty("--sheet", body.offsetTop + body.offsetHeight + "px");
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(body);
    const room = matchMedia("(min-width: 901px) and (min-height: 880px)"), stick = $(".pc-stick", hold), rows = $$(".pc-in tr", hold);
    let live = false, at = -1, busy = false;
    const step = () => {
      busy = false; if (!live) return;
      const gone = parseFloat(getComputedStyle(stick).top) - hold.getBoundingClientRect().top;      /* 0 when the hold begins, 700 when it ends */
      const n = gone < -300 ? 0 : Math.max(1, Math.min(rows.length, Math.floor(gone / 105) + 1));      /* the first line is written as the sheets come into view */
      if (n === at) return; at = n;
      rows.forEach((r, i) => r.classList.toggle("is-in", i < n));
      hold.classList.toggle("is-reading", n > 0); hold.classList.toggle("is-last", n === rows.length);
      const r = rows[Math.max(0, n - 1)]; stick.style.setProperty("--y", body.offsetTop + r.offsetTop + "px"); stick.style.setProperty("--h", r.offsetHeight + "px");
    };
    const ask = () => { if (!busy) { busy = true; requestAnimationFrame(step); } };
    const set = () => { live = room.matches && !still.matches; at = -1; hold.classList.toggle("is-live", live); ask(); };
    set(); room.addEventListener("change", set); still.addEventListener("change", set);
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", () => { at = -1; ask(); });
    addEventListener("beforeprint", () => hold.classList.remove("is-live")); addEventListener("afterprint", set);
  }

  /* On a phone the first photo starts low on the screen, so its slow settle waits until a third of it shows */
  const photo = $(".pc-hero__pic img");
  if (photo && !still.matches && "IntersectionObserver" in window && photo.parentNode.getBoundingClientRect().top > innerHeight * 0.6) {
    photo.style.animationPlayState = "paused";
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.intersectionRatio >= 0.35) { io.disconnect(); photo.style.animationPlayState = ""; } }), { threshold: [.35, .5] });
    io.observe(photo.parentNode);
  }

  /* 2. The budget arrives whole, three costs come away from its right end, then the offer fades in. Once. */
  const bud = $(".pc-bud");
  if (bud && !still.matches && "IntersectionObserver" in window && bud.getBoundingClientRect().top > innerHeight * 0.7) {
    bud.classList.add("will-play");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const r = e.boundingClientRect; if (r.bottom > 0 && e.intersectionRatio < 0.7) return;
      io.disconnect(); setTimeout(() => { bud.classList.add("is-playing"); bud.classList.remove("will-play"); setTimeout(() => bud.classList.remove("is-playing"), 1500); }, r.bottom > 0 ? 700 : 0);
    }), { threshold: [0, .3, .5, .7, .9] });
    io.observe(bud); addEventListener("beforeprint", () => bud.classList.remove("will-play"));
  }

  /* 3. Pick a salary: the invoice, its bar and the line on the percentage chart follow */
  const calc = $(".pc-calc"), fee = $(".pc-fee");
  if (calc && fee) {
    const label = $(".pc-line span", fee), radios = $$(".pc-pick input", calc);
    const pick = (r) => {
      if (calc.dataset.on === r.value) return;
      calc.dataset.on = fee.dataset.on = r.value;
      $$(".pc-inv", calc).forEach((p) => p.classList.toggle("is-on", p.dataset.s === r.value));
      label.textContent = `$${(+r.value).toLocaleString("en-US")} a month`;
    };
    radios.forEach((r) => r.addEventListener("change", () => pick(r)));
    const kept = radios.find((r) => r.checked); if (kept) pick(kept);      /* the browser may bring back an earlier choice */
  }

  /* 4. The review row swipes by touch and trackpad on its own; this adds dragging with a mouse */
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

  /* 5. On a phone the two buttons come before "Longer reading", so the keyboard meets them in that order */
  const cta = $(".faq__cta"), longer = $(".faq__side .longer"); if (cta && longer && matchMedia("(max-width: 900px)").matches) longer.before(cta);
})();
