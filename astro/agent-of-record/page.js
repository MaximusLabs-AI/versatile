/* Agent of record. Everything reads and shows its finished picture without this file.
   1 the five stages   2 blue cards into the gap   3 $29 slabs   4 review row by mouse   5 keyboard order in the questions */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");
  const plays = !still.matches && "IntersectionObserver" in window, below = (el) => el.getBoundingClientRect().top > innerHeight * 0.7;

  /* 1. Ten people fill stage by stage, then the coral line, then Handover turns blue. Once. On the phone each stage fills as it comes into view. */
  const st = $(".ar-stages"), li = [...st.children];
  let fourth = 0;
  const go = (l, t) => {
    const last = l === li[4], now = performance.now() / 1000; if (l === li[3]) fourth = now + t; if (last) t = Math.max(t, fourth + .4 - now); l.style.setProperty("--fill", t + (last ? .4 : 0) + "s");
    if (last) { l.style.setProperty("--draw", t + "s"); l.style.setProperty("--turn", t + .4 + "s"); st.style.setProperty("--dot", t + "s"); }
    l.classList.add("go");
  };
  if (plays && below(st)) {
    st.classList.add("is-set");
    if (wide.matches) new IntersectionObserver((e, io) => { if (e.some((x) => x.isIntersecting || x.boundingClientRect.top < 0)) { io.disconnect(); li.forEach((l, i) => go(l, .3 + i * .4)); } }, { rootMargin: "0px 0px -45% 0px" }).observe(st);
    else { const io = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.top < 0) { io.unobserve(x.target); go(x.target, .4); } }), { rootMargin: "0px 0px -25% 0px" }); li.forEach((l) => io.observe(l)); }
  }

  /* 2. Computer: each blue card slides into the dark gap after its row has come up. On the phone the shared motion lifts it. */
  const gap = $(".ar-gap");
  if (plays && wide.matches && below(gap)) {
    gap.classList.add("is-set");
    const io = new IntersectionObserver((es) => { let n = 0; es.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.top < 0) { io.unobserve(x.target); $(".ar-fill", x.target).style.setProperty("--d", .45 + .12 * n++ + "s"); x.target.classList.add("go"); } }); }, { rootMargin: "0px 0px -15% 0px" });
    $$("tbody tr", gap).forEach((r) => io.observe(r));
  }
  addEventListener("beforeprint", () => $$(".is-set").forEach((x) => x.classList.remove("is-set")));

  /* 3. Slabs join from the right and leave from the right, 0.03s apart. Arrow keys move the choice. */
  const fee = $(".ar-fee"), slabs = $$(".ar-slabs i"), size = [5, 10, 20]; let now = 10;
  fee.addEventListener("opened", (e) => {
    const n = size[e.detail.index]; if (!n) return;
    slabs.forEach((s, i) => { s.style.setProperty("--d", (n > now ? Math.max(0, i - now) : Math.max(0, now - 1 - i)) * .03 + "s"); s.classList.toggle("in", i < n); }); now = n;
  });
  fee.addEventListener("keydown", (e) => {
    const b = $$(".hb", fee), i = b.indexOf(e.target), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (i < 0 || !d) return; e.preventDefault(); const t = b[(i + d + 3) % 3]; t.focus(); t.click();
  });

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

  /* On a computer the price notes sit under the team sizes, so the keyboard meets them after */
  const [sizes, notes] = [$(".ar-cost__b"), $(".ar-cost__c")], place = () => wide.matches ? sizes.after(notes) : sizes.before(notes);
  place(); wide.addEventListener("change", place);

  /* 5. The board shows the two buttons above "Longer reading", so the keyboard meets them in that order */
  const cta = $(".faq__cta"), longer = $(".faq__side .longer"); if (cta && longer) longer.before(cta);
})();
