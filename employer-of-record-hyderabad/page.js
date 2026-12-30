/* Employer of Record Hyderabad. Everything reads and shows its finished picture without this file.
   1 pictures that play once   2 pick a hire   3 holiday squares   4 hours and overtime   5 review row by mouse */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n) => Math.min(1, Math.max(0, n)), ramp = (n, a, b) => clamp((n - a) / (b - a));

  /* Calls go(el) once, when a good part of the element is on screen */
  const once = (el, go, part = 0.35) => {
    if (still.matches || !("IntersectionObserver" in window)) return go(el, true);
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.disconnect(); go(el, false);
    }), { threshold: [0, part], rootMargin: `0px 0px -${Math.round(part * 30)}% 0px` });
    io.observe(el);
  };

  /* 1. data-play waits, then gets .has-played */
  $$(".off i").forEach((i) => i.style.setProperty("--k", [...i.parentElement.children].indexOf(i)));
  $$("[data-play], .inv thead").forEach((el) => {
    if (still.matches) return;
    el.classList.add("will-play");
    once(el, () => { el.classList.add("is-playing"); el.classList.remove("will-play"); setTimeout(() => el.classList.remove("is-playing"), 1400); });
  });

  /* The phone list opens under the same name as the computer list */
  $$(".jump small").forEach((e) => (e.textContent = "In this guide"));

  /* Phone: "In this guide" also works while the guide is folded. It opens the guide, then its list. */
  const guide = $(".guide"), jump = $(".jump", guide), more = $(".gmore .btn", guide);
  if (jump && more) $(".gbody", guide).addEventListener("click", (e) => {
    if (guide.classList.contains("is-open") || e.target.closest(".gmore .btn")) return;
    const r = $(".jump__box", jump).getBoundingClientRect();
    if (!r.height || e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) return;
    more.click(); setTimeout(() => { const h = $(".hb", jump); if (h && h.getAttribute("aria-expanded") !== "true") h.click(); }, still.matches ? 0 : 560);
  });

  /* 2. Pick a hire: the column names become buttons, the figures can be clicked too */
  const inv = $(".inv");
  if (inv) {
    const heads = $$(".hire", inv), btns = heads.map((h) => {
      const b = document.createElement("button"); b.type = "button"; b.className = h.className; b.append(...h.childNodes); h.replaceWith(b); return b;
    });
    const pick = (n, user) => {
      if (user) inv.classList.add("did-pick");
      inv.dataset.on = n; btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
    };
    btns.forEach((b, i) => b.addEventListener("click", () => pick(i + 1, true)));
    inv.addEventListener("click", (e) => { const td = e.target.closest("td"); if (td && !getSelection().toString()) pick(td.cellIndex, true); });
    inv.addEventListener("pointerover", (e) => { const c = e.target.closest("td, thead th"); inv.dataset.hover = e.pointerType === "mouse" && c && c.cellIndex > 0 ? c.cellIndex : ""; });
    inv.addEventListener("pointerleave", () => (inv.dataset.hover = ""));
    pick(+inv.dataset.on);
  }

  /* 3. Holiday squares: point, tap or use the arrow keys. One is always chosen. */
  $$("[data-holidays]").forEach((row) => {
    const say = $(".fest__say"), name = $("b", say), date = $("span", say);
    row.setAttribute("role", "radiogroup"); row.setAttribute("aria-labelledby", "fest-t");
    const all = $$("i", row).map((i) => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio");
      Object.assign(b.dataset, i.dataset); b.setAttribute("aria-label", `${i.dataset.name}, ${i.dataset.date}`);
      b.style.cssText = i.style.cssText; i.replaceWith(b); return b;
    });
    let now = -1;
    const pick = (n, user) => {
      if (n === now) return; now = n; row.dataset.on = n;
      all.forEach((b, i) => { b.setAttribute("aria-checked", String(i === n)); b.tabIndex = i === n ? 0 : -1; });
      name.textContent = all[n].dataset.name; date.textContent = all[n].dataset.date;
      if (user) { row.closest(".off").classList.remove("is-playing", "will-play"); if (!still.matches) say.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,0,0,1)" }); }
    };
    say.removeAttribute("aria-live"); /* each square already reads its own name and date */
    all.forEach((b, i) => {
      b.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && pick(i, true));
      b.addEventListener("click", () => pick(i, true));
      b.addEventListener("keydown", (e) => {
        const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); const n = (to + all.length) % all.length; pick(n, true); all[n].focus();
      });
    });
    pick(+row.dataset.on);
  });

  /* 4. Hours and overtime. The day runs from 6 am to midnight; at 8.30 pm the bar turns coral and the rule fades in.
     Computer: the panel holds for 700px of scrolling and follows it both ways. Phone or short screen: plays once in 1.6 seconds. */
  const hold = $("[data-hold]");
  if (hold) {
    const late = $(".late", hold), holds = matchMedia("(min-width: 901px) and (min-height: 830px) and (prefers-reduced-motion: no-preference)");
    let played = false, raf = 0;
    const paint = (p) => {
      const full = 0.06 + 0.94 * p, eve = 14.5 / 18, night = ramp(p, 0.78, 0.96), dusk = ramp(p, 0.3, 0.72);
      const set = (k, v) => late.style.setProperty(k, v.toFixed(4));
      set("--a", clamp(full / eve)); set("--b", ramp(full, eve, 1)); set("--night", night);
      set("--dusk", dusk * (1 - night)); set("--day", 1 - Math.max(dusk, night));
      late.classList.toggle("is-early", full < eve);
    };
    const follow = () => { raf = 0; if (!holds.matches) return; const r = hold.getBoundingClientRect(), top = parseFloat(getComputedStyle(late).top) || 0; paint(ramp(top - r.top, 0, (r.height - late.offsetHeight) * 0.94)); };
    const mode = () => {
      hold.classList.toggle("is-held", holds.matches);
      if (holds.matches) return follow();
      if (still.matches || played) return paint(1);
      paint(0);
      once(late, () => {
        if (played || holds.matches) return; played = true; const t0 = performance.now();
        const step = (t) => { const p = clamp((t - t0) / 1600); if (holds.matches) return; paint(p); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }, 0.5);
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(follow); }, { passive: true });
    addEventListener("resize", follow); [holds, still].forEach((m) => m.addEventListener("change", mode)); mode();
  }

  /* 5. The review row swipes by touch and trackpad on its own; this adds dragging with a mouse */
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
