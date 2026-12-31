/* Employer of Record in India: the comparison tabs on the phone, the invoice, the five days */
(() => {
  const cmp = document.querySelector(".cmp"), tabs = [...cmp.querySelectorAll("[data-col]")];
  tabs.forEach((b) => b.addEventListener("click", () => { cmp.dataset.on = b.dataset.col; cmp.classList.add("did"); tabs.forEach((t) => t.setAttribute("aria-pressed", String(t === b))); }));

  /* Bar resizes in 0.7s (CSS), the total counts to its new value */
  const inv = document.getElementById("invoice"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN"), usd = (n) => "($" + Math.round(n).toLocaleString("en-US") + ")";
  const cells = [...inv.querySelectorAll(".sum td")], vals = cells.map((c) => c.textContent.match(/[\d,]+/g).map((x) => +x.replace(/,/g, ""))), words = cells.map((c) => c.textContent);
  let now = vals[1], run = 0;
  inv.dataset.at = "1";
  inv.addEventListener("opened", (e) => {
    const i = e.detail.index, from = now, to = vals[i], c = cells[i], me = ++run;
    if (i < 0) return;
    inv.dataset.at = i; now = to; cells.forEach((x, k) => (x.textContent = words[k]));
    if (!e.detail.user || still.matches) return;
    const t0 = performance.now(), step = (t) => {
      if (me !== run) return;
      const p = Math.min(1, (t - t0) / 700), q = 1 - Math.pow(1 - p, 3);
      c.textContent = p === 1 ? words[i] : inr(from[0] + (to[0] - from[0]) * q) + " " + usd(from[1] + (to[1] - from[1]) * q);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  /* Comparison: every cell of the Versatile Club column scales from the middle of the dark panel, so panel and words lift as one */
  const box = cmp.querySelector(".cmp__box"), dark = box.querySelector(".cmp__dark"), table = box.querySelector("table");
  new ResizeObserver(() => {
    const mid = dark.offsetTop + dark.offsetHeight / 2 - table.offsetTop;
    table.querySelectorAll("tr > :nth-child(3)").forEach((c) => c.style.setProperty("--oy", mid - c.offsetTop + "px"));
  }).observe(box);

  /* The month calendar: each day lands after the one before it (CSS) */
  document.querySelectorAll(".month__g i").forEach((d, k) => d.style.setProperty("--d", k));

  /* Five days to payroll. Computer: the section holds still while each day rises after the one before it.
     Phone: nothing holds, the days fade up in order. Reduced motion: the finished picture. */
  const hire = document.querySelector(".hire"), stage = hire.firstElementChild, list = hire.querySelector("ol"), days = [...list.children];
  const wide = matchMedia("(min-width: 901px)"), STEP = 170;
  days.forEach((d, k) => d.style.setProperty("--k", k));
  let top = 0, on = false;
  const draw = () => {
    if (!on) return;
    const gone = (top - hire.getBoundingClientRect().top) / STEP;
    days.forEach((d, k) => { const p = k ? Math.max(0, Math.min(1, gone - k + 1)) : 1; d.style.transform = p < 1 ? `translateY(${(1 - p) * 100}%)` : ""; d.style.opacity = p < 1 ? Math.min(1, 0.2 + p) : ""; });
  };
  const measure = () => {
    on = wide.matches && !still.matches && innerHeight >= 560;
    hire.classList.toggle("pins", on); hire.style.setProperty("--hold", STEP * 4.6 + "px");
    if (!on) { days.forEach((d) => { d.style.transform = d.style.opacity = ""; }); return; }
    const bar = 78, h = stage.offsetHeight, card = stage.lastElementChild.offsetHeight;
    top = h <= innerHeight - bar - 8 ? bar + (innerHeight - bar - h) / 2 : bar + Math.max(16, (innerHeight - bar - card) / 2) - (h - card);
    stage.style.setProperty("--top", top + "px"); draw();
  };
  measure(); addEventListener("scroll", draw, { passive: true }); addEventListener("resize", measure);
  wide.addEventListener("change", measure); still.addEventListener("change", measure); new ResizeObserver(measure).observe(stage);
  if (!still.matches && list.getBoundingClientRect().top > innerHeight) {
    list.classList.add("waits");
    new IntersectionObserver((e, io) => { if (!e[0].isIntersecting && e[0].boundingClientRect.top > 0) return; io.disconnect(); list.classList.add("goes"); list.classList.remove("waits"); setTimeout(() => list.classList.remove("goes"), 1600); }, { rootMargin: "0px 0px -12% 0px" }).observe(list);
  }
})();
