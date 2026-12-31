/* Employer of Record Pune. Everything reads and shows its finished picture without this file.
   1 pictures that play once   2 pick a role   3 review row by mouse   4 keyboard order in the questions */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");

  /* 1. Computer only: three scenes from the motion board. Each waits until most of it is really on screen, plays once and stays finished.
     .scene keeps the shared motion off it. On a phone nothing is marked, so the shared motion moves these parts too. */
  if (!still.matches && wide.matches && "IntersectionObserver" in window) [[".hours", ".days2"], [".due", ".due__t"], [".bank", "dl", ".bar1"]].forEach(([box, watch, part]) => {
    const el = $(box), on = el && $(watch, el); if (!on) return;
    (part ? $$(part, el) : [on]).forEach((p) => p.classList.add("scene"));
    if (on.getBoundingClientRect().top < innerHeight * 0.7) return;
    el.classList.add("will-play");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const r = e.boundingClientRect;
      if (r.bottom > 0 && e.intersectionRect.height < Math.min(r.height * 0.6, innerHeight * 0.5)) return;
      io.disconnect(); el.classList.add("is-playing"); el.classList.remove("will-play"); setTimeout(() => el.classList.remove("is-playing"), 2200);
    }), { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    io.observe(on); addEventListener("beforeprint", () => el.classList.remove("will-play"));
  });

  /* 2. Pick a role: the column names become one set of radio buttons, so they are heard as "1 of 3" and the arrow keys work */
  const inv = $(".inv");
  if (inv) {
    const val = (row, n) => $(`.r-${row}`, inv).cells[n].textContent;
    const btns = $$(".role", inv).map((h, i) => {
      const l = document.createElement("label"), b = document.createElement("input"), role = h.textContent;
      b.type = "radio"; b.name = "pune-role"; b.value = role; b.checked = i + 1 === +inv.dataset.on;
      b.setAttribute("aria-label", `${role}, monthly invoice ${val("total", i + 1)}, take-home pay ${val("home", i + 1)}`);
      l.className = h.className; l.append(b, role); h.replaceWith(l);
      b.addEventListener("change", () => pick(i + 1, true)); return b;
    });
    let now = 0;
    const pick = (n, user) => {
      if (n === now) return; now = n; inv.dataset.on = n;
      $$("[data-f]", inv).forEach((el) => (el.textContent = el.dataset.f === "role" ? btns[n - 1].value : val(el.dataset.f, n)));
      if (user) { inv.classList.remove("did-pick"); void inv.offsetWidth; inv.classList.add("did-pick"); }
    };
    pick(+inv.dataset.on);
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
