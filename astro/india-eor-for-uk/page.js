/* India EOR for UK. Everything reads and shows its finished picture without this file.
   1 scenes that play once (uk-clocks, uk-day, uk-vat)   2 uk-rate   3 review row by mouse   4 keyboard order */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width: 900px)");

  /* 1. Each scene plays once, when "at" is in view (or has already been passed). page.css holds the times */
  const once = (el, at, margin, part = 0) => {
    if (!el || !at) return;
    if (still.matches || !("IntersectionObserver" in window)) return el.classList.add("is-go");
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); el.classList.add("is-go"); } }, { rootMargin: `99999px 0px ${margin} 0px`, threshold: part });
    io.observe(at);
  };
  const clocks = $(".uk-clocks"), days = $(".uk-day__both"), vat = $(".uk-vat__play");
  once(clocks, clocks, "-10%");
  once(days, $(".uk-day__u", days), "-22%", .3);
  // The boxes start clipped, and a clipped box never counts as seen, so the line of text above box 4 is watched instead
  once(vat, $$(".uk-vat__l", vat)[1], phone.matches ? "56px" : "-39%");

  /* 2. uk-rate: the figures are on the buttons in page.html */
  const rate = $(".uk-rate");
  if (rate) {
    $$("input", rate).forEach((i) => { i.disabled = false; }); // without this file the picker can't change the figure, so it is off
    const outs = Object.fromEntries($$("[data-out]", rate).map((e) => [e.dataset.out, e])), say = $("[data-say]", rate); let run = 0;
    rate.addEventListener("change", (e) => {
      const { value, dataset: d } = e.target, next = { pounds: d.pounds, rate: `\u20b9${value}`, diff: d.diff }, turn = ++run;
      say.textContent = `${next.rate} to the pound. Invoice ${d.pounds}. Difference from \u20b9118: ${d.diff}.`;
      const set = () => Object.entries(next).forEach(([k, v]) => { outs[k].textContent = v; });
      if (still.matches || !rate.animate) return set();
      const els = Object.values(outs), fades = els.map((el) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "forwards" }));
      fades[0].finished.then(() => {
        if (turn === run) { set(); els.forEach((el) => el.animate([{ opacity: 0, translate: "0 4px" }, { opacity: 1, translate: "0 0" }], { duration: 180, easing: "cubic-bezier(.2, 0, 0, 1)" })); }
        fades.forEach((f) => f.cancel());
      }).catch(() => {});
    });
  }

  /* 3. The review row swipes by touch and trackpad on its own; this adds dragging with a mouse */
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

  /* 4. The board shows the two buttons above "Longer reading", so the keyboard meets them in that order */
  const cta = $(".faq__cta"), longer = $(".faq__side .longer"); if (cta && longer) longer.before(cta);
})();
