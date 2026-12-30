/* Hire employees in India: the calendar marks its dates, the notice weeks open, the salary picker, the review row */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");
  /* runs go once, when the top of el passes the given share of the screen height, also after a jump past it */
  const when = (el, share, go) => { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: `100000px 0px -${Math.round((1 - share) * 100)}% 0px` }); io.observe(el); };

  if (!still.matches && "IntersectionObserver" in window) {
    /* Each week marks its own dates when it reaches the middle of the screen */
    $$(".he-w").filter((w) => w.querySelector(".mk") && w.getBoundingClientRect().top > innerHeight / 2 && !(wide.matches && w.closest(".he-r--notice"))).forEach((w) => {
      w.classList.add("is-un"); when(w, .5, () => w.classList.remove("is-un"));
    });
    /* The notice weeks: an off-white copy lies on the light panel and is wiped away from the top, once. Computer only */
    const row = document.querySelector(".he-r--notice");
    if (wide.matches && row.getBoundingClientRect().top > innerHeight * .6) {
      const veil = document.createElement("div");
      veil.className = "he-veil"; veil.setAttribute("aria-hidden", "true"); veil.inert = true;
      [...row.children].forEach((c) => veil.append(c.cloneNode(true)));
      row.classList.add("is-wipe"); row.append(veil);
      /* its weeks, texts and photo still arrive one by one; the copy moves with them */
      const parts = (r) => $$(":scope > th > .he-cal > .he-w, :scope > th > .he-r__n, :scope > td", r), copies = parts(veil);
      parts(row).forEach((el, i) => {
        const both = [el, copies[i]].filter(Boolean); both.forEach((x) => x.classList.add("he-un"));
        when(el, .9, () => both.forEach((x) => { x.classList.remove("he-un"); x.animate([{ opacity: 0, translate: "0 32px" }, { translate: "0 0" }], { duration: 800, easing: "cubic-bezier(.22, 1, .36, 1)", delay: el.matches(".he-w") ? 0 : 60 * i % 240, fill: "backwards" }); }));
      });
      const end = () => { veil.remove(); row.classList.remove("is-wipe"); };
      when(row, .6, () => { veil.animate([{ clipPath: "inset(-2px)" }, { clipPath: "inset(calc(100% + 2px) -2px -2px -2px)" }], { duration: 900, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "forwards" }).onfinish = end; });
      wide.addEventListener("change", end); addEventListener("beforeprint", () => { end(); $$(".he-un").forEach((x) => x.classList.remove("he-un")); });
    }
    addEventListener("beforeprint", () => $$(".is-un").forEach((w) => w.classList.remove("is-un")));
  }

  /* The salary: the sheets change in CSS; this adds the movement and tells a screen reader the result */
  const sal = document.querySelector(".he-sal"), said = sal.querySelector("[data-said]");
  sal.addEventListener("change", (e) => {
    sal.classList.add("did-pick");
    const n = e.target.value, tot = $$(`.he-tot .he-v${n}`).map((x) => x.textContent.trim());
    said.textContent = `${e.target.nextElementSibling.textContent}. Monthly invoice ${tot[0]}. Take-home a month ${tot[1]}.`;
  });

  /* Drag the review row with a mouse; touch and keys use the browser's own scrolling */
  $$("[data-drag]").forEach((row) => {
    let x = null, from = 0, moved = false;
    row.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) { x = e.clientX; from = row.scrollLeft; moved = false; } });
    addEventListener("pointermove", (e) => { if (x === null) return; if (Math.abs(e.clientX - x) > 4) { moved = true; row.classList.add("is-drag"); } if (moved) row.scrollLeft = from - (e.clientX - x); });
    addEventListener("pointerup", () => { x = null; row.classList.remove("is-drag"); });
    row.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    row.addEventListener("dragstart", (e) => e.preventDefault());
  });
})();
