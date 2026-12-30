/* Deel alternatives India: the list that widens, one question to all six, and the fee columns. Everything reads without it. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");

  /* Things that grow once, when they reach 75% of the screen height */
  const grow = (els) => {
    if (still.matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target); e.target.closest(".is-wait")?.classList.remove("is-wait");
    }), { rootMargin: "0px 0px -25% 0px" });
    els.forEach(([el, watch]) => { if (watch.getBoundingClientRect().top < innerHeight * .75) return; el.classList.add("is-wait"); io.observe(watch); });
    addEventListener("beforeprint", () => els.forEach(([el]) => el.classList.remove("is-wait")));
  };
  grow([...$$("[data-reach]").map((b) => [b, $(".da-reach", b)]), ...$$("[data-rise]").map((c) => [c, c])]);

  /* Column names: tighter, with a line above and below, while they stay under the header */
  const list = $(".da-list"), first = $("thead", list);
  const stick = () => { const top = list.getBoundingClientRect().top; list.classList.toggle("is-stuck", wide.matches && top < $(".nav").offsetHeight - 34); };
  addEventListener("scroll", stick, { passive: true }); addEventListener("resize", stick); stick();

  /* One question, six answers */
  const ask = $("[data-ask]"), box = $(".da-tabs", ask), tabs = $$("button", box), mark = $(".da-tabs__m", ask), panel = $(".da-panel", ask), rows = $$("dl > div", panel);
  let on = 0, t, d;
  const put = (n) => rows.forEach((r) => r.classList.toggle("is-on", +r.dataset.q === n));
  const slide = () => { const b = tabs[on], w = box.clientWidth, h = box.clientHeight; mark.style.clipPath = `inset(${b.offsetTop}px ${w - b.offsetLeft - b.offsetWidth}px ${h - b.offsetTop - b.offsetHeight}px ${b.offsetLeft}px round 28px)`; };
  const draw = () => { clearTimeout(d); panel.classList.remove("is-drawing", "is-held"); void panel.offsetWidth; panel.classList.add("is-drawing"); d = setTimeout(() => panel.classList.remove("is-drawing"), 750); };
  const pick = (n, focus) => {
    if (n === on) return;
    on = n; tabs.forEach((b, i) => { b.setAttribute("aria-selected", String(i === n)); b.tabIndex = i === n ? 0 : -1; }); if (focus) tabs[n].focus();
    panel.setAttribute("aria-labelledby", tabs[n].id); slide(); clearTimeout(t);
    if (still.matches) return put(n);
    panel.classList.add("is-out");
    t = setTimeout(() => { put(n); panel.classList.remove("is-out"); draw(); }, 150);
  };
  /* On a computer the panel keeps the height of its tallest answer */
  const fit = () => {
    panel.style.minHeight = "";
    if (wide.matches) { let m = 0; tabs.forEach((_, n) => { put(n); m = Math.max(m, panel.offsetHeight); }); put(on); panel.style.minHeight = Math.ceil(m) + "px"; }
    slide();
  };
  ask.classList.add("is-live"); box.hidden = false; panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tabs[0].id); put(0); fit();
  requestAnimationFrame(() => requestAnimationFrame(() => mark.classList.add("is-set")));
  tabs.forEach((b, i) => b.addEventListener("click", () => pick(i)));
  box.addEventListener("keydown", (e) => {
    const n = { ArrowRight: on + 1, ArrowDown: on + 1, ArrowLeft: on - 1, ArrowUp: on - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n === undefined) return; e.preventDefault(); pick((n + tabs.length) % tabs.length, true);
  });
  let wNow = innerWidth; addEventListener("resize", () => { if (innerWidth !== wNow) { wNow = innerWidth; fit(); } }); document.fonts?.ready.then(fit);
  if (!still.matches && "IntersectionObserver" in window && panel.getBoundingClientRect().top > innerHeight * .75) {
    panel.classList.add("is-held");
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) { io.disconnect(); if (panel.classList.contains("is-held")) draw(); } }, { rootMargin: "0px 0px -25% 0px" });
    io.observe(panel); addEventListener("beforeprint", () => panel.classList.remove("is-held"));
  }
})();
