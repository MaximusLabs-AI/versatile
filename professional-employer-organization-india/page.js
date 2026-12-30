/* PEO in India. Everything reads and shows its finished picture without this file.
   1 the five papers   2 pick an answer, pick a salary   3 review row by mouse   4 keyboard order in the questions */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");

  /* 1. Main scene. On a computer all five slide in order when a quarter of the stack shows; on a phone each starts when its top edge is 80px inside the screen */
  const stack = $(".pe-stack tbody");
  if (stack && !still.matches) {
    let up = $$("tr", stack).filter((p) => p.getBoundingClientRect().top > innerHeight - 80);
    up.forEach((p) => p.classList.add("is-up"));
    const land = (list) => list.forEach((p, i) => { p.style.setProperty("--w8", `${i * 0.1}s`); p.classList.add("is-down"); p.classList.remove("is-up"); setTimeout(() => p.classList.remove("is-down"), 1200); });
    const look = () => {
      if (!up.length) return removeEventListener("scroll", look);
      const r = stack.getBoundingClientRect(), h = innerHeight;
      const go = wide.matches ? (Math.min(r.bottom, h) - Math.max(r.top, 0) >= Math.min(r.height, h) / 4 || r.bottom < 0 ? up : []) : up.filter((p) => p.getBoundingClientRect().top - 32 <= h - 80);
      if (go.length) { land(go); up = up.filter((p) => !go.includes(p)); }
    };
    addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); addEventListener("load", look);
    addEventListener("beforeprint", () => { land(up); up = []; });
  }

  /* 2. One of the buttons is always chosen; the arrow keys move between them */
  const choose = (box, done) => {
    const btns = $$(".pe-pick", box);
    const pick = (n) => {
      if (n + 1 === +box.dataset.on) return;
      box.dataset.on = n + 1; btns.forEach((b, i) => b.setAttribute("aria-pressed", i === n)); done(n);
      box.classList.remove("did-pick"); if (box.matches(".pe-ans") && wide.matches) return;      /* on a computer the words stay where they are */
      void box.offsetWidth; box.classList.add("did-pick");
    };
    btns.forEach((b, i) => {
      b.addEventListener("click", () => pick(i));
      b.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); const n = (i + d + btns.length) % btns.length; btns[n].focus(); pick(n);
      });
    });
  };
  const ans = $(".pe-ans"), bill = $(".pe-bill");
  if (ans) choose(ans, () => {});
  if (bill) choose(bill, (n) => {
    const val = (row) => $(`[data-row="${row}"]`, bill).cells[n + 1].textContent, [total, usd] = val("total").split(" ");
    $$("[data-f]", bill).forEach((el) => { const f = el.dataset.f; el.textContent = f === "total" ? total : f === "usd" ? usd : val(f); });
  });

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

  /* 4. The board shows the buttons and "Longer reading" under the questions, so the keyboard meets them in that order */
  const faq = $("#faq"), cta = $(".faq__cta", faq), longer = $(".longer", faq); if (cta && longer) faq.append(cta, longer);
})();
