/* Employer of Record Chennai. Everything reads and shows its finished picture without this file.
   1 pictures that play once   2 pick a month   3 review row by mouse */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /* Calls go(el) once, when a good part of the element is on screen */
  const once = (el, go, part = 0.35) => {
    if (still.matches || !("IntersectionObserver" in window)) return go(el, true);
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.intersectionRatio < part - .01 && e.boundingClientRect.top > 0) return;
      io.disconnect(); go(el, false);
    }), { threshold: [0, part], rootMargin: "0px 0px -7% 0px" });
    io.observe(el);
  };

  /* 1. data-play waits, then gets .is-playing: each tax bar when its own row is on screen, and on a computer the night ring.
     Everything else arrives through shared/js/motion.js. */
  const wide = matchMedia("(min-width: 901px)");
  $$("[data-play]").forEach((el) => {
    if (still.matches || (el.dataset.play && !wide.matches)) return;
    el.classList.add("will-play");
    once(el, () => { el.classList.add("is-playing"); el.classList.remove("will-play"); setTimeout(() => el.classList.remove("is-playing"), 1400); }, el.dataset.play ? 0.6 : 0.8);
  });

  /* 2. The year: twelve months, one always chosen. The scene plays once; choosing a month jumps to its finished picture. */
  const year = $("[data-months]");
  if (year) {
    const slip = $(".slip"), f = (n) => $(`[data-f="${n}"]`, slip), done = () => year.classList.remove("will-play", "is-playing");
    year.setAttribute("role", "radiogroup"); year.setAttribute("aria-labelledby", "year-t"); $$(".half__t", year).forEach((t) => t.setAttribute("aria-hidden", "true"));
    const all = $$(".mo", year).map((m) => {
      const b = document.createElement("button"); b.type = "button"; b.className = m.className; b.style.cssText = m.style.cssText; Object.assign(b.dataset, m.dataset);
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", `${m.dataset.name}, take-home ${"tax" in m.dataset ? "₹78,650" : "₹79,900"}`);
      b.append(...m.childNodes); m.replaceWith(b); return b;
    });
    let now = -1;
    const pick = (n, user) => {
      if (user) done();
      if (n === now) return; now = n; const tax = "tax" in all[n].dataset;
      all.forEach((b, i) => { b.setAttribute("aria-checked", String(i === n)); b.tabIndex = i === n ? 0 : -1; });
      f("name").textContent = all[n].dataset.name; f("tax").textContent = tax ? "₹1,250" : "Nil"; f("pay").textContent = tax ? "₹78,650" : "₹79,900"; $(".slip__tax", slip).classList.toggle("is-on", tax);
      if (user && !still.matches) ["name", "tax", "pay"].forEach((k) => f(k).animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,0,0,1)" }));
    };
    all.forEach((b, i) => {
      b.addEventListener("click", () => pick(i, true));
      b.addEventListener("keydown", (e) => {
        const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: 11 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); const n = (to + 12) % 12; pick(n, true); all[n].focus();
      });
    });
    pick(4);
    if (!still.matches && wide.matches) { year.classList.add("will-play"); once(year, () => { if (!year.classList.contains("will-play")) return; year.classList.replace("will-play", "is-playing"); setTimeout(done, 2800); }, 0.6); }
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
})();
