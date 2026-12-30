/* Versatile Club vs Deel: rows that answer from both sides, the names strip, team size, deposit bars, review row, case photos */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, phone = matchMedia("(max-width: 900px)");

  /* Each row waits until its top reaches 70% of the screen height, then both answers slide in together, once.
     The deposit bars wait the same way until they are in view. */
  const once = (els, cls, margin) => {
    if (still || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target); e.target.classList.remove(cls);
    }), { rootMargin: margin });
    els.filter((el) => el.getBoundingClientRect().top > innerHeight * .7).forEach((el) => { el.classList.add(cls); io.observe(el); });
  };
  once($$(".d-vs tbody tr"), "d-side", "0px 0px -30% 0px");
  once($$(".d-dep tbody"), "d-rise", "0px 0px -25% 0px");

  /* Phone: the header leaves while the names strip is stuck, so one bar shows. Desktop: a hairline closes the stuck strip */
  const rows = $(".d-rows"), desk = $(".d-names--desk");
  const strip = () => {
    const r = rows.getBoundingClientRect();
    document.documentElement.classList.toggle("d-stuck", phone.matches && r.top < 68 && r.bottom > 68);
    if (!phone.matches) desk.classList.toggle("is-stuck", desk.getBoundingClientRect().top <= 37);
  };
  addEventListener("scroll", strip, { passive: true }); addEventListener("resize", strip); strip();

  /* Team size: $599 a month against $149 plus 1% of the invoice, both as published on this page */
  const FEES = [[1, "$7,188", "$2,012", "$5,176"], [5, "$35,940", "$10,060", "$25,880"], [20, "$143,760", "$40,240", "$103,520"]];
  const box = $(".d-fees"), tabs = $$(".d-size button", box), lines = $$(".d-tab tbody tr", box), cuts = $$(".d-cut", box);
  cuts.forEach((c) => { while (c.children.length < 19) c.append(document.createElement("i")); });
  const cut = (n) => cuts.forEach((c) => { c.classList.toggle("many", n > 5); [...c.children].forEach((i, k) => { const on = k + 1 < n; i.style.setProperty("--p", on ? (k + 1) / n * 100 : 101); i.style.opacity = on ? 1 : 0; }); });
  /* The white pill takes the place and width of the chosen button */
  const pill = (b) => { box.style.setProperty("--x", b.offsetLeft + "px"); box.style.setProperty("--w", b.offsetWidth + "px"); };
  const seat = () => pill($('[aria-pressed="true"]', box)); seat(); document.fonts?.ready.then(seat); addEventListener("resize", seat);
  let t;
  const pick = (k) => {
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    pill(tabs[k]); lines.forEach((l, i) => l.classList.toggle("on", i === k)); cut(FEES[k][0]);
    clearTimeout(t);
    t = setTimeout(() => ["deel", "vc", "diff"].forEach((v, i) => { const o = $(`[data-v="${v}"]`, box); o.textContent = FEES[k][i + 1]; o.classList.remove("swap"); void o.offsetWidth; o.classList.add("swap"); }), still ? 0 : 150);
  };
  cut(5); tabs.forEach((b, k) => b.addEventListener("click", () => pick(k)));

  /* Phone: once the guide is open, the bar says which section you are in */
  const jump = $(".jump b"), secs = $$(".gs"), small = $(".jump small");
  if (jump) new MutationObserver(() => {
    const n = secs.findIndex((s) => $("h3", s).textContent === jump.textContent), say = `Section ${n + 1} of ${secs.length}`;
    if (n >= 0 && $(".guide").classList.contains("is-open") && small.textContent !== say) small.textContent = say;
  }).observe(jump, { childList: true, characterData: true, subtree: true });

  /* Phone: guide tables read as cards, so each answer carries its column's name */
  $$(".gt table").forEach((tb) => { const h = [...tb.tHead.rows[0].cells].map((c) => c.textContent); [...tb.tBodies[0].rows].forEach((r) => [...r.cells].forEach((c, i) => (c.dataset.l = h[i]))); });

  /* Review row: swipe, arrow keys, or drag with the mouse */
  const rail = $(".d-rail");
  let from = null, moved = false;
  rail.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) { from = [e.clientX, rail.scrollLeft]; moved = false; } });
  addEventListener("pointermove", (e) => { if (!from) return; const d = e.clientX - from[0]; if (Math.abs(d) > 5) { moved = true; rail.classList.add("is-drag"); } if (moved) rail.scrollLeft = from[1] - d; });
  addEventListener("pointerup", () => { from = null; rail.classList.remove("is-drag"); });
  rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  rail.addEventListener("dragstart", (e) => e.preventDefault());

  /* Case studies: the photo follows the name under the pointer or the keyboard */
  const names = $$(".d-cases li"), pics = $$(".d-cases__pic img");
  names.forEach((li, i) => ["pointerenter", "focusin"].forEach((ev) => li.addEventListener(ev, () => { names.forEach((x, k) => x.classList.toggle("on", k === i)); pics.forEach((x, k) => x.classList.toggle("on", k === i)); })));
})();
