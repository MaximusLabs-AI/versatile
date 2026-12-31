/* GCC in India. Everything reads and shows its finished picture without this file.
   1 the team moves across   2 bars grow after their row is in   3 team size piles   4 review row by mouse   5 keyboard order in the questions */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), h = () => innerHeight;

  /* 1 and 2. Each waits for its turn, plays once, and is simply finished when the reader has gone past it or arrives from below. */
  let wait = [], asked = false, clock = 0;
  const look = () => { if (!asked && wait.length) { asked = true; requestAnimationFrame(check); } };
  const shown = (el) => { if (el.closest(".m-wait")) return false; let o = 1; for (let e = el.parentElement; e && e.tagName !== "SECTION"; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o > 0.9; };
  const check = () => {
    asked = false; let again = false;
    wait = wait.filter(({ el, scene }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0) { el.classList.remove("is-set"); return false; }
      if (scene ? r.top > h() / 2 && r.bottom > h() : r.top + r.height > h() * 0.95) return true;
      if (scene) { el.classList.add("is-go"); return false; }
      if (!shown(el)) return (again = true);
      const now = performance.now(), at = Math.max(now, clock + 120); clock = at;
      el.style.setProperty("--wait", at - now + "ms"); el.classList.add("is-go"); el.classList.remove("is-set"); return false;
    });
    if (again) look();
  };
  if (!still.matches) {
    [[$(".gc-months"), true], ...$$("[data-grow]").map((el) => [el, false])].forEach(([el, scene]) => {
      if (el.getBoundingClientRect().top > h() * (scene ? 0.7 : 0.95)) { el.classList.add("is-set"); wait.push({ el, scene }); }
    });
    const all = () => { wait = []; $$(".is-set").forEach((el) => el.classList.remove("is-set")); };
    ["scroll", "resize", "load"].forEach((e) => addEventListener(e, look, { passive: true })); addEventListener("beforeprint", all); still.addEventListener("change", all); look();
  }

  /* 3. Pick a team size: click, tap or arrow keys. The finished slabs are in the CSS. */
  const box = $("[data-size]"), piles = $$(".gc-pile", box), bills = $$(".gc-bill", box);
  const pick = (n, focus) => {
    if (piles[n].getAttribute("aria-checked") !== "true") box.classList.add("did-pick");
    box.dataset.size = n; piles.forEach((b, i) => { b.setAttribute("aria-checked", i === n); b.tabIndex = i === n ? 0 : -1; bills[i].classList.toggle("is-on", i === n); });
    if (focus) piles[n].focus();
  };
  piles.forEach((b, i) => {
    b.addEventListener("click", () => pick(i));
    b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + 3) % 3, true); } });
  });
  pick(1);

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

  /* 5. The board shows the two buttons above "Longer reading", so the keyboard meets them in that order */
  const cta = $(".faq__cta"), longer = $(".faq__side .longer"); if (cta && longer && matchMedia("(min-width: 1101px)").matches) longer.before(cta);
})();
