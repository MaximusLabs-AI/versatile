/* Employer of Record Mumbai. Everything reads and shows its finished picture without this file.
   1 the two salaries   2 the tax scale   3 festival days   4 review row by mouse */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 901px)");

  /* Plays once on a computer. The phone and reduced motion show the finished picture. margin = how far up the screen el, or the part named last, must be */
  const play = (el, margin, ms, at = el) => {
    if (!el || still.matches || !wide.matches || !("IntersectionObserver" in window)) return;
    el.classList.add("will-play");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.disconnect(); el.classList.add("is-playing"); el.classList.remove("will-play");
      setTimeout(() => el.classList.remove("is-playing"), ms);
    }), { rootMargin: `0px 0px -${margin}% 0px` });
    io.observe(at);
    wide.addEventListener("change", () => el.classList.remove("will-play"));
    addEventListener("beforeprint", () => el.classList.remove("will-play"));
  };
  play($("[data-pay]"), 45, 2600, $(".pay__two")); /* 1. PF 0.2 to 0.9s, income tax 1.0 to 1.7s, take-home 1.8 to 2.2s */
  play($("[data-tax]"), 45, 1800); /* 2. one salary band after the other */

  /* 3. Four of seven festival days. A new day takes the place nearest to it in the calendar, or the open place. */
  const row = $("[data-fest]"), box = $("[data-days]");
  if (row && box) {
    const chips = $$("button", box), say = $("[data-fest-say]"), ease = "cubic-bezier(.2,0,0,1)";
    const day = (i) => Date.parse(chips[i].dataset.day);
    let on = chips.map((b, i) => (b.getAttribute("aria-checked") === "true" ? i : -1)).filter((i) => i >= 0), open = -1, turn = 0;
    /* "open" keeps the day that was given up, so its place stays where it was */
    const slots = () => [...on].sort((a, b) => a - b).map((i) => (i === open ? -1 : i));
    let shown = slots();
    const fill = (li, i) => {
      const b = document.createElement("b"); b.textContent = i < 0 ? "Choose a day" : chips[i].dataset.name;
      li.classList.toggle("is-free", i < 0); li.replaceChildren(b);
      if (i >= 0) { const s = document.createElement("span"); s.textContent = chips[i].dataset.date; li.append(s); }
    };
    const draw = (words) => {
      const next = slots(), tiles = $$("li", row), mine = ++turn;
      const changed = next.map((x, k) => (x === shown[k] ? -1 : k)).filter((k) => k >= 0);
      const moving = changed.length > 1 ? [row] : changed.map((k) => tiles[k]);
      shown = next; say.textContent = words;
      chips.forEach((b, i) => b.setAttribute("aria-checked", String(on.includes(i) && i !== open)));
      const put = () => tiles.forEach((li, k) => fill(li, next[k]));
      if (still.matches || !moving.length) return put();
      moving.forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: ease, fill: "forwards" }));
      setTimeout(() => {
        if (mine !== turn) return;
        put(); [row, ...tiles].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
        moving.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: moving[0] === row ? 150 : 300, easing: ease }));
      }, 150);
    };
    chips.forEach((b, i) => b.addEventListener("click", () => {
      const name = (n) => chips[n].dataset.name;
      if (i === open) { open = -1; return draw(`${name(i)} is chosen again.`); }
      if (on.includes(i)) { open = i; return draw(`${name(i)} is given up. Its place is open. Choose a day.`); }
      const out = open >= 0 ? open : on.reduce((a, c) => (Math.abs(day(c) - day(i)) < Math.abs(day(a) - day(i)) ? c : a));
      on = on.filter((x) => x !== out).concat(i); open = -1;
      draw(`${name(i)}, ${b.dataset.date}, takes the place of ${name(out)}.`);
    }));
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
})();
