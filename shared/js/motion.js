/* Blocks appear one by one as they are scrolled to, once, and opened content comes up in small steps.
   Switched on by "motion: on" in the settings of page.html. Parts are found by structure: headings, lines, pictures,
   cards, rows and fields. A page only names what is special, as CSS selectors in its settings:
     motion_up     columns that grow from their base line       motion_right  bars that grow from the left
     motion_side   up on a computer, from the left on a phone   motion_one    a block that moves as one piece
     motion_off    a scene with its own motion: left alone      motion_open   content shown by a click, besides .fold
   Runs before site.js and takes over its data-in rises and bars. Only opacity, translate and clip-path change. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  if (still.matches || !Element.prototype.animate) return;
  const root = document.documentElement, set = document.body.dataset, phone = matchMedia("(max-width: 900px)");
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], join = (...a) => a.filter(Boolean).join(", ");
  const OUT = "cubic-bezier(.22, 1, .36, 1)", EASE = "cubic-bezier(.2, 0, 0, 1)";
  root.classList.add("motion");
  $$('[data-in=""], [data-in="bars"]').forEach((el) => { if (el.dataset.in) el.dataset.bar = ""; el.removeAttribute("data-in"); });

  const UP = join(set.motionUp, set.motionSide) || "[data-none]", SIDE = set.motionSide || "[data-none]", BAR = join(set.motionUp, set.motionSide, set.motionRight, "[data-bar]");
  const OFF = join(set.motionOff, "[data-logos]", ".rail__dots", "script", "template"), ONE = join(set.motionOne, "[data-hold].is-held", ".toc", ".jump", "form.mail");
  const OPEN = join(".fold", "[data-acc-body]", set.motionOpen), OPENED = ["is-open", "is-on"];
  const TEXT = "h1, h2, h3, h4, h5, h6, p, img, picture, svg, video, a, button, input, select, textarea, blockquote, figcaption, label, dt, dd, small, output, caption";
  const ROW = "tr, li, label, dl > div", COLUMN = "tr, li, .chart__r, dl > div";
  const column = (el) => el.closest("article:not(.art)") || el.closest(COLUMN);       /* a bar and the words that follow it */

  /* flat: a box that is just opening has its width but no height yet */
  const shown = (el, flat) => { const r = el.getBoundingClientRect(); return r.width > 0 && (flat || r.height > 0) && getComputedStyle(el).visibility !== "hidden" && r; };
  const painted = (c) => c.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor) || c.boxShadow !== "none";
  const words = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());

  /* Splits a block into the parts that move. flat = opened content: a card inside it moves as one. */
  const split = (el, put, flat, inPanel) => {
    if (el.matches(OFF)) return;
    const c = getComputedStyle(el);
    if (c.display === "contents") return [...el.children].forEach((k) => split(k, put, flat, inPanel));
    const r = shown(el, flat);
    if (!r || r.left >= innerWidth || r.right <= 0) return;
    const free = c.position === "absolute";
    if (el.matches(BAR)) return flat ? null : put(el, "bar");
    if (el.matches(ONE)) return put(el, free ? "fade" : "rise");
    const bars = !flat && $$(BAR, el).some((b) => b.getClientRects().length);
    if (free && inPanel && !el.matches(TEXT) && !bars && !el.textContent.trim()) return;            /* backgrounds and glows belong to their panel */
    if (!bars) {
      if (el.ariaHidden === "true") return put(el, free ? "fade" : "rise");      /* a drawing made of small pieces is one picture */
      if (el.matches(TEXT) || !el.children.length || words(el)) return put(el, free ? "fade" : "rise");
      if (el.matches(ROW) && r.height <= 260) return put(el, "rise");
    }
    if (painted(c)) { put(el, free ? "fade" : "rise"); if (flat || (!bars && r.height <= 180)) return; inPanel = true; }
    [...el.children].forEach((k) => split(k, put, flat, inPanel));
  };

  /* ---------- Scroll ---------- */
  let wait = [], clock = 0, busy = false, idle = 0;
  const known = new WeakSet(), columns = new WeakMap(), live = new Set();
  const play = (el, frames, o) => { const a = el.animate(frames, { fill: "backwards", ...o }); live.add(a); a.onfinish = a.oncancel = () => live.delete(a); return a; };
  const free = (it) => it.el.classList.remove("m-wait");
  const go = (it, delay) => {
    const { el, kind } = it, small = phone.matches; free(it);
    if (kind === "bar") {
      const up = el.matches(UP) && !(small && el.matches(SIDE)), box = el.getBoundingClientRect(), kid = el.firstElementChild?.getBoundingClientRect();
      const own = getComputedStyle(el).clipPath, gap = up && kid?.height ? Math.max(0, kid.top - box.top) : 0;    /* start at the base, stop at the top of the column */
      play(el, [{ clipPath: up ? "inset(100% 0 0 0)" : "inset(0 100% 0 0)" }, { clipPath: gap ? `inset(${gap}px 0 0 0)` : own.startsWith("inset") ? own : "inset(0 0 0 0)" }], { duration: 700, easing: EASE, delay });
      if (it.col && !it.col.at) { it.col.at = performance.now() + delay + 350; look(); }
      return;
    }
    play(el, [{ opacity: 0 }, {}], { duration: small ? 600 : 800, easing: OUT, delay });
    if (kind === "rise") play(el, [{ translate: `0 ${small ? 16 : 32}px` }, { translate: "0 0" }], { duration: small ? 600 : 900, easing: OUT, delay });
  };

  const near = (col) => col.bars.some((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });
  const check = (all) => {
    busy = false; if (!wait.length) return;
    const h = innerHeight, line = h * 0.93, now = performance.now(), turn = [];
    wait = wait.filter((it) => {
      const r = it.el.getBoundingClientRect();
      if (!r.width && !r.height) { if (it.el.isConnected) return true; return false; }
      if (r.bottom <= 0 || (r.top < 0 && r.height < h)) { free(it); if (it.col) it.col.at ||= now; return false; }   /* already passed: just show it */
      const need = it.kind === "bar" && it.el.matches(UP) ? Math.min(r.height * 0.85, h * 0.6) : Math.min(r.height * 0.35, 140), see = Math.min(r.bottom, line) - Math.max(r.top, 0);
      if (all ? r.top >= h : see < need || (it.col && it.kind !== "bar" && !it.col.at && near(it.col))) return true;      /* figures wait for their bar, if it is on screen too */
      turn.push({ it, r }); return false;
    });
    if (!turn.length) return;
    turn.sort((a, b) => Math.round(a.r.top / 24) - Math.round(b.r.top / 24) || a.r.left - b.r.left);
    const step = Math.min(100, 900 / turn.length), bars = turn.filter((t) => t.it.kind === "bar").length, long = Math.min(180, 1400 / bars);
    let at = Math.max(now, Math.min(clock, now + 250));
    turn.forEach(({ it }) => {
      const col = it.col;
      if (col && it.kind !== "bar") return go(it, Math.max(0, col.at - now) + 60 * (col.n = (col.n || 0) + 1));
      go(it, at - now); at += it.kind === "bar" ? long : step;
    });
    clock = at;
  };
  const look = () => {
    if (!busy) { busy = true; requestAnimationFrame(() => check()); }
    clearTimeout(idle); idle = setTimeout(() => check(true), 700);          /* at rest: nothing on screen stays hidden */
  };
  const collect = (els, limit = innerHeight, max = Infinity) => {
    const got = [];
    els.forEach((el) => split(el, (e, kind) => { if (!known.has(e)) got.push({ el: e, kind, top: e.getBoundingClientRect().top }); }));
    got.filter((it) => it.top >= limit && it.top < max).forEach((it) => {
      known.add(it.el);
      const c = column(it.el), bar = it.kind === "bar";
      if (c && c !== it.el && (bar || got.some((o) => o.kind === "bar" && c.contains(o.el)))) { if (!columns.has(c)) columns.set(c, { at: 0, bars: [] }); it.col = columns.get(c); if (bar) it.col.bars.push(it.el); }
      it.el.classList.add("m-wait"); wait.push(it);
    });
    look();
  };
  const showAll = () => { wait.forEach(free); $$(".m-wait").forEach((e) => e.classList.remove("m-wait")); wait = []; live.forEach((a) => a.finish()); };

  /* ---------- Clicks: whatever has just opened comes up in at most four small steps, 0.4s in all ---------- */
  const steps = new WeakMap();
  const opened = (box) => {
    steps.get(box)?.forEach((a) => a.cancel());
    let parts = [], from = box;
    for (let deep = 0; deep < 4; deep++) {                                  /* one card alone: its lines are the steps */
      parts = []; [...from.children].forEach((k) => split(k, (e) => parts.push(e), true));
      if (parts.length !== 1 || !parts[0].children.length || parts[0].matches(TEXT) || words(parts[0])) break;
      from = parts[0];
    }
    if (!parts.length) parts.push(from);
    const n = Math.min(4, parts.length);
    steps.set(box, parts.map((e, i) => play(e, [{ opacity: 0, translate: "0 12px" }, { translate: "0 0" }], { duration: 240, easing: EASE, delay: Math.floor(i * n / parts.length) * 60 })));
  };
  const watch = new MutationObserver((list) => {
    const boxes = new Set();
    list.forEach(({ target: el, oldValue }) => {
      const had = (oldValue || "").split(/\s+/);
      if (!OPENED.some((c) => el.classList.contains(c) && !had.includes(c))) return;
      if (el.matches(".guide")) return openGuide(el);
      (el.matches(OPEN) ? [el] : $$(OPEN, el)).filter((b, _, all) => shown(b, true) && !b.closest(".m-wait") && !all.some((o) => o !== b && o.contains(b))).forEach((b) => boxes.add(b));
    });
    if (boxes.size) { boxes.forEach(opened); look(); }
  });
  const openGuide = (g) => {
    collect($$(".art", g), -Infinity);
    [80, 160, 240, 320, 420, 520].forEach((ms) => setTimeout(look, ms));    /* the text slides into place for 0.5s, with no scrolling to notice it by */
  };

  const start = () => {
    const main = document.querySelector("main"), guide = document.querySelector(".guide"), fold = guide && guide.querySelector(".gbody");
    addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); addEventListener("load", look); document.fonts?.ready.then(look);
    addEventListener("beforeprint", showAll); still.addEventListener("change", () => still.matches && showAll());
    addEventListener("focusin", (e) => { wait = wait.filter((it) => !it.el.contains(e.target) || free(it)); });
    try {
      const blocks = [...main.children].flatMap((s) => (s === guide ? [...s.children].filter((k) => k !== fold) : s.tagName === "SECTION" && !s.matches(OFF) ? [...s.children] : [s]));
      collect(blocks);
      if (fold) guide.classList.contains("is-open") ? collect([fold]) : collect([...fold.children], innerHeight, fold.getBoundingClientRect().bottom - 40);
      watch.observe(main, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
      new ResizeObserver(look).observe(main);
    } catch (e) { showAll(); throw e; }
  };
  document.readyState === "complete" ? start() : addEventListener("DOMContentLoaded", start);
})();
