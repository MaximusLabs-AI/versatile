// Shared helpers for every section. Loaded before section scripts (all deferred, after GSAP).
(function () {
  const VC = (window.VC = window.VC || {});
  VC.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Shared motion tokens (mirror of css --m-*). Every card story uses these values.
  VC.motion = { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  document.documentElement.classList.add("js");

  // Photos and textures load per section, shortly before it scrolls into view. Narrow slots get the small file.
  // data-img="IMG-02" fills an .img-slot; data-bg="reeded-10" sets --bg. Slots hidden at this screen size are skipped.
  const map = window.VC_IMAGES || {};
  const load = (el) => {
    if (el.__done || !el.getClientRects().length) return;
    const bg = el.dataset.bg, m = map[(bg || el.dataset.img).toUpperCase()]; if (!m) return;
    el.__done = true;
    const w = el.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 2), big = w > (/^IMG-(02|15)/.test(m[0]) || /^REEDED|^IMG-0[3-7]/i.test(m[0]) ? 860 : 440);
    const src = new URL(`assets/img/${m[0]}${m[1] && !big ? "-s" : ""}.webp`, document.baseURI).href, im = new Image();
    im.onload = () => { el.style.setProperty(bg ? "--bg" : "--img", `url("${src}")`); el.classList.add("has-img"); };
    im.src = src;
    if (!bg && el.dataset.alt && !el.closest("[aria-hidden=true]")) { el.setAttribute("role", "img"); el.setAttribute("aria-label", el.dataset.alt); }
  };
  VC.loadImages = function () {
    const groups = new Map();
    document.querySelectorAll("[data-img],[data-bg]").forEach((el) => { const s = el.closest("section") || el; groups.has(s) ? groups.get(s).push(el) : groups.set(s, [el]); });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { groups.get(e.target).forEach(load); e.target.__near = true; } }), { rootMargin: "700px 0px" });
    groups.forEach((_, s) => io.observe(s));
    let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => groups.forEach((els, s) => s.__near && els.forEach(load)), 250); });
  };

  // Add .is-in to .reveal elements as they enter the viewport.
  VC.reveal = function (root) {
    const els = (root || document).querySelectorAll(".reveal");
    if (VC.reduced || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    els.forEach((e) => io.observe(e));
  };

  // Run fn when the element enters the viewport (once).
  VC.onView = function (el, fn, margin) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) return fn();
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { fn(); io.disconnect(); }
    }), { rootMargin: margin || "0px 0px -15% 0px" });
    io.observe(el);
  };

  document.addEventListener("DOMContentLoaded", () => {
    VC.loadImages();
    VC.reveal();
    const nav = document.querySelector(".nav");
    if (nav) {
      const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  });
  window.addEventListener("load", () => window.ScrollTrigger && ScrollTrigger.refresh());

  // Analytics exactly as on the live site, but only there: the preview and localhost never send visits or leads.
  if (!window.vcTracking && /(^|\.)versatile\.club$/.test(location.hostname)) { const s = document.createElement("script"); s.src = "live/tracking.js"; document.head.appendChild(s); }
})();

;
/* Nav: the menus (the same as on the service pages, service-pages-site/shared/js/site.js part 4) and the mobile sheet. */
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const setH = () => nav.style.setProperty("--nav-h", nav.querySelector(".nav__inner").offsetHeight + "px");
  setH(); window.addEventListener("resize", setH);

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia("(prefers-reduced-motion: reduce)");
  /* One white panel slides from menu to menu; each menu's words sit in their own .mega inside the item, so Tab order is natural.
   Opens on hover, click and Enter. Closes 150ms after the pointer has left, on Escape, on a click outside and when the keyboard moves on.
   Photos are kept in <template> and load the first time a menu opens. Phone sheet locks the page behind it. */
  const items = $$(".nav__item", nav), megas = items.map((it) => $(".mega", it)), words = items.map((it) => $(".nav__link", it));
  const add = (c) => { const d = document.createElement("div"); d.className = c; d.setAttribute("aria-hidden", "true"); nav.prepend(d); return d; };
  const tip = add("nav__tip"), panel = add("nav__panel"), dim = add("nav__dim"), EASE = "cubic-bezier(.22, 1, .36, 1)";
  let at = -1, runs = [], shut = 0, turn = 0, near = false, touch = false, trail = [];

  /* the links inside each menu, the highlight that glides between them, and the picture that follows */
  const fade = (el, ms = 300) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-out" });
  const fill = (el) => $$("template", el).forEach((x) => x.replaceWith(x.content));
  const sets = megas.map((m, n) => {
    const box = $(".mega__in", m), links = $$(".mega__item", m), glow = document.createElement("span"); glow.className = "mega__glow"; box.prepend(glow);
    const set = { links, home: n === 3 ? null : $(".is-first", m) || links[0], load() {}, show() {} };
    set.pick = (a, slow = true) => {
      if (!a) { glow.classList.remove("is-on"); set.show(null, false); return; }
      const b = box.getBoundingClientRect(), r = a.getBoundingClientRect(), was = glow.classList.contains("is-on");
      if (!was || !slow || still.matches) glow.style.transition = was && slow ? "" : "none";
      Object.assign(glow.style, { transform: `translate(${r.left - b.left}px, ${r.top - b.top}px)`, width: r.width + "px", height: r.height + "px" });
      glow.classList.add("is-on"); glow.offsetWidth; glow.style.transition = "";
      if (!was && slow && !still.matches) fade(glow, 180);
      set.on = a; set.show(a, slow);
    };
    links.forEach((a) => { a.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && at === n && set.pick(a)); a.addEventListener("focus", () => at === n && set.pick(a)); });
    return set;
  });
  { /* Employ: each photo fades in over the last one, however fast the pointer moves */
    const set = sets[0], box = $(".mega__photo", megas[0]), shot = $(".mega__shot", box), text = $(".mega__words", box), pics = [...$("template", box).content.querySelectorAll("img")];
    const lines = set.links.map((a) => { const d = document.createElement("div"), b = document.createElement("b"), s = document.createElement("span"); b.textContent = $(".mega__title", a).textContent; s.textContent = $(".mega__desc", a).textContent; d.append(b, s); text.append(d); return d; });
    let want = -1, ready = false;
    set.load = () => { if (!ready) { ready = true; const p = new Image(); p.onload = p.onerror = () => pics.forEach((x) => (new Image().src = x.getAttribute("src"))); p.src = pics[0].getAttribute("src"); } };
    set.show = (a, slow) => {
      const n = set.links.indexOf(a); if (n < 0 || n === want) return; want = n;
      lines.forEach((l, i) => l.classList.toggle("is-on", i === n));
      const p = document.importNode(pics[n], true), put = () => {
        if (want !== n) return;
        shot.append(p); const tidy = () => { while (p.isConnected && shot.firstChild !== p) shot.firstChild.remove(); };
        slow ? fade(p).finished.then(tidy, () => {}) : tidy();
      };
      p.decode().then(put, () => {});
    };
  }
  { /* Compare: every provider has its own price and bar. A link that names no provider keeps the last one shown */
    const all = $$("[data-rival]", megas[1]);
    sets[1].show = (a) => { const n = a.dataset.rivalIs; if (!n) return; all.forEach((d) => { const on = d.dataset.rival === n; if (on && !d.classList.contains("is-on")) fade(d); d.classList.toggle("is-on", on); }); };
  }
  { /* Solutions: a working hour there, and the same moment in India, worked out for today so summer time is always right */
    const box = $(".mega__clocks", megas[2]), times = $(".mega__times", box), there = $("[data-there]", box), city = $("[data-city]", box), india = $("[data-india]", box);
    const local = (ms, zone) => { const o = {}; new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(ms).forEach((p) => (o[p.type] = +p.value)); return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute); };
    const say = (ms) => { const d = new Date(ms), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
    const shot = $(".mega__shot", box); let want = "", ready = false;
    sets[2].load = () => { if (!ready) { ready = true; new Set(sets[2].links.map((a) => a.dataset.photo).filter(Boolean)).forEach((s) => (new Image().src = s)); } };
    const photo = (src, slow) => {   /* each photo fades in over the last one, however fast the pointer moves */
      if (!src || src === want) return; want = src;
      const p = new Image(760, 396); p.alt = ""; p.src = src;
      p.decode().then(() => {
        if (want !== src) return;
        shot.append(p); const tidy = () => { while (p.isConnected && shot.firstChild !== p) shot.firstChild.remove(); };
        slow ? fade(p).finished.then(tidy, () => {}) : tidy();
      }, () => { if (want === src) want = ""; });
    };
    sets[2].show = (a, slow) => {
      photo(a.dataset.photo, slow); if (!a.dataset.clock) return;
      const [zone, name, hour] = a.dataset.clock.split(","), day = Math.floor(local(Date.now(), zone) / 864e5) * 864e5, wall = day + hour * 36e5;
      let t = wall; for (let i = 0; i < 2; i++) t += wall - local(t, zone);
      const next = [say(wall), name + ", today", say(local(t, "Asia/Kolkata"))]; if (next[1] === city.textContent && next[2] === india.textContent) return;
      [there.textContent, city.textContent, india.textContent] = next; if (slow) fade(times);
    };
  }
  { /* Resources: the case study under the pointer is the wide one */
    const all = $$(".mega__case", megas[3]), wide = (a) => all.forEach((x) => x.classList.toggle("is-on", x === a));
    sets[3].load = () => fill($(".mega__cases", megas[3]));
    sets[3].show = (a) => a || wide(all[0]);
    all.forEach((a) => { a.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && wide(a)); a.addEventListener("focus", () => wide(a)); });
  }

  /* the panel */
  const spot = (el) => { const n = nav.getBoundingClientRect(), r = el.getBoundingClientRect(); return { left: r.left - n.left, top: r.top - n.top, width: r.width, height: r.height }; };
  const px = (r) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  const cut = (m, r) => ({ clipPath: `inset(${r.top - m.top}px ${m.left + m.width - r.left - r.width}px ${m.top + m.height - r.top - r.height}px ${r.left - m.left}px round 24px)` });
  const place = (n, was) => {
    const from = spot(panel), tipFrom = spot(tip).left, to = spot(megas[n]), w = spot(words[n]), tipTo = w.left + w.width / 2 - 14;
    runs.forEach((r) => r.cancel()); runs = [];
    Object.assign(panel.style, px(to)); tip.style.left = tipTo + "px";
    if (was === null || still.matches) return;
    from.top = to.top;
    const go = (el, a, b) => runs.push(el.animate([a, b], { duration: 300, easing: EASE }));
    go(panel, px(from), px(to)); go(tip, { left: tipFrom + "px" }, { left: tipTo + "px" });
    [n, was].forEach((i) => { if (i >= 0) { const m = spot(megas[i]); go(megas[i], cut(m, from), cut(m, to)); } });
  };
  const show = (n) => {
    clearTimeout(shut); clearTimeout(turn); shut = turn = 0;
    if (n === at) return;
    const was = at, seen = was >= 0 || getComputedStyle(panel).opacity > 0.05; at = n;
    if (n >= 0) { sets[n].load(); sets[n].pick(sets[n].home, false); place(n, seen ? was : null); }
    else near = false;
    nav.classList.toggle("is-moving", n >= 0 && seen);
    items.forEach((it, i) => { it.classList.toggle("is-open", i === n); words[i].setAttribute("aria-expanded", String(i === n)); });
    nav.classList.toggle("is-open", n >= 0);
    if (n >= 0 && still.matches) (seen ? [megas[n]] : [megas[n], panel, tip, dim]).forEach((el) => fade(el, 150));   /* reduced motion: a plain fade */
    megas.forEach((m, i) => { if (i !== n) { m.style.setProperty("--fx", n < 0 ? "0px" : i < n ? "-20px" : "20px"); m.style.setProperty("--fy", n < 0 ? "-8px" : "0px"); } });
  };

  /* the pointer: safe on the menu words, in the panel and in the strip between them */
  const safe = (x, y) => {
    const a = words[0].getBoundingClientRect(), z = words[words.length - 1].getBoundingClientRect(), m = megas[at].getBoundingClientRect(), inX = x >= m.left && x <= m.right;
    return (y >= 0 && y <= m.top && x >= a.left - 16 && x <= z.right + 6) || (inX && y >= a.bottom - 8 && y <= m.bottom);
  };
  const later = () => { if (!shut) shut = setTimeout(() => { shut = 0; if (at >= 0 && !$(":focus-visible", megas[at])) show(-1); }, 150); };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    trail.push([e.timeStamp, e.clientX, e.clientY]); while (trail.length > 1 && e.timeStamp - trail[0][0] > 80) trail.shift();
    if (at < 0) return;
    if (safe(e.clientX, e.clientY)) { near = true; clearTimeout(shut); shut = 0; } else if (near) later();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { if (at >= 0 && near) later(); });
  document.addEventListener("pointerdown", (e) => (touch = e.pointerType === "touch"), true);
  words.forEach((b, n) => {
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(turn); clearTimeout(shut); shut = 0; near = true;
      const p = trail[0] || [0, e.clientX, e.clientY], dx = Math.abs(e.clientX - p[1]), dy = e.clientY - p[2];
      if (at >= 0 && at !== n && dy > 2 && dy > dx * 0.25) turn = setTimeout(() => show(n), 160);   /* on the way down to the open panel: wait */
      else show(n);
    });
    b.addEventListener("pointerleave", () => clearTimeout(turn));
    b.addEventListener("click", (e) => show(at === n && (!e.detail || touch) ? -1 : n));
    items[n].addEventListener("focusout", (e) => { if (at === n && e.relatedTarget && !items[n].contains(e.relatedTarget)) show(-1); });
  });
  document.addEventListener("click", (e) => { if (at >= 0 && (e.target === dim || !nav.contains(e.target))) show(-1); });
  addEventListener("resize", () => { if (at < 0) return; if (!words[0].offsetWidth) return show(-1); place(at, null); if (sets[at].on && $(".mega__glow.is-on", megas[at])) sets[at].pick(sets[at].on, false); });
  addEventListener("pageshow", (e) => e.persisted && show(-1));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (at >= 0) { const o = items[at], had = o.contains(document.activeElement); show(-1); if (had) $(".nav__link", o).focus(); }
    if (menuBtn && menuBtn.getAttribute("aria-expanded") === "true") toggleSheet(false);
  });

  // Mobile sheet
  const menuBtn = nav.querySelector(".nav__menu");
  const sheet = nav.querySelector(".sheet");
  const toggleSheet = (show) => {
    menuBtn.setAttribute("aria-expanded", String(show));
    menuBtn.setAttribute("aria-label", show ? "Close menu" : "Open menu");
    sheet.hidden = !show;
    nav.classList.toggle("is-sheet-open", show);
    document.body.classList.toggle("is-locked", show);
    if (show) setH();
  };
  if (menuBtn && sheet) {
    menuBtn.addEventListener("click", () => toggleSheet(menuBtn.getAttribute("aria-expanded") !== "true"));
    // one group open at a time
    const groups = [...sheet.querySelectorAll("details")];
    groups.forEach((g) => g.addEventListener("toggle", () => { if (g.open) groups.forEach((o) => o !== g && (o.open = false)); }));
    sheet.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => toggleSheet(false)));
    window.matchMedia("(min-width: 1025px)").addEventListener("change", (m) => m.matches && toggleSheet(false));
  }
})();

;
// 02 Hero. The poster paints first; the film is fetched only after the page has loaded, in a smaller cut on phones.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-hero"); if (!root) return;
  if (!VC.reduced) root.classList.add("is-ready");
  const video = root.querySelector(".s-hero__video"), conn = navigator.connection || {};
  if (video && !VC.reduced && !conn.saveData) {
    let seen = true;
    const sync = () => { if (seen && !document.hidden) { const p = video.play(); if (p) p.catch(() => {}); } else video.pause(); };
    const start = () => {
      video.muted = true; video.src = matchMedia("(max-width: 600px)").matches ? video.dataset.srcS : video.dataset.src;
      video.addEventListener("playing", () => video.classList.add("is-on"), { once: true });
      new IntersectionObserver((es) => { seen = es[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(video);
      document.addEventListener("visibilitychange", sync); sync();
    };
    const later = () => setTimeout(start, 400);
    document.readyState === "complete" ? later() : addEventListener("load", later);
  }
});

;
// 06 · Hover-story bento. Every card runs the same kind of story with the shared VC.motion tokens:
// a status flip every `step` seconds. It plays once when the card scrolls in and rests on the finished state.
// Markup ships in the end state (used for reduced motion / no JS).
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-bento");
  if (!root || !window.gsap || window.VC && VC.reduced) return;

  const M = (window.VC && VC.motion) || { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  const step = M.dur + M.stagger; // gap between two story beats, identical on every card
  const T0 = 0.3;                 // first beat

  // Status cell: clock "Pending" -> green tick "Paid/Signed/Filed"
  const flip = (tl, row, at) => {
    const wait = row.querySelector(".s-bento__st-wait");
    const done = row.querySelector(".s-bento__st-done");
    tl.fromTo(wait, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -6, duration: M.dur, ease: M.ease }, at)
      .fromTo(done, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: M.dur, ease: M.ease }, at);
  };
  const unflip = (tl, rows, at) => {
    tl.to(rows.map((r) => r.querySelector(".s-bento__st-done")), { autoAlpha: 0, y: 0, duration: M.dur, ease: M.ease }, at)
      .to(rows.map((r) => r.querySelector(".s-bento__st-wait")), { autoAlpha: 1, y: 0, duration: M.dur, ease: M.ease }, at);
  };

  const stories = {
    payroll(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const btn = card.querySelector(".s-bento__run");
      tl.fromTo(btn, { scale: 1 }, { scale: 0.94, duration: M.dur / 2, ease: "power2.out", yoyo: true, repeat: 1 }, T0 - 0.2);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      return () => unflip(tl, rows, tl.duration() + M.hold);
    },
    contract(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const bars = [...card.querySelectorAll(".s-bento__step-bar b")];
      const dots = [...card.querySelectorAll(".s-bento__step-dot")];
      const sig = card.querySelector(".s-bento__sig path");
      const len = sig.getTotalLength();
      gsap.set(sig, { strokeDasharray: len });
      // start: Drafted done, Sent + Signed empty, dot on Drafted
      tl.set(bars[0], { scaleX: 1 }, 0).set([bars[1], bars[2]], { scaleX: 0 }, 0)
        .set(dots, { autoAlpha: 0 }, 0).set(dots[0], { autoAlpha: 1 }, 0)
        .set(sig, { strokeDashoffset: len }, 0);
      tl.to(bars[1], { scaleX: 1, duration: M.dur, ease: M.ease }, T0)
        .to(dots[0], { autoAlpha: 0, duration: M.dur / 2 }, T0).to(dots[1], { autoAlpha: 1, duration: M.dur / 2 }, T0 + M.dur / 2);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      const last = T0 + (rows.length - 1) * step;
      tl.to(bars[2], { scaleX: 1, duration: M.dur, ease: M.ease }, last)
        .to(dots[1], { autoAlpha: 0, duration: M.dur / 2 }, last).to(dots[2], { autoAlpha: 1, duration: M.dur / 2 }, last + M.dur / 2)
        .to(sig, { strokeDashoffset: 0, duration: step * 1.6, ease: "power1.inOut" }, last);
      return () => {
        const at = tl.duration() + M.hold;
        unflip(tl, rows, at);
        tl.to([bars[1], bars[2]], { scaleX: 0, duration: M.dur, ease: M.ease }, at)
          .to(sig, { strokeDashoffset: len, duration: M.dur, ease: M.ease }, at)
          .to(dots, { autoAlpha: 0, duration: M.dur / 2 }, at).to(dots[0], { autoAlpha: 1, duration: M.dur / 2 }, at + M.dur / 2);
      };
    },
    filings(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const bar = card.querySelector(".s-bento__bar i");
      const n = card.querySelector(".s-bento__count-n");
      const total = 12, c = { v: 0 };
      const span = (rows.length - 1) * step + M.dur;
      tl.set(c, { v: 0 }, 0).set(bar, { scaleX: 0 }, 0)
        .to(bar, { scaleX: 1, duration: span, ease: "power1.inOut" }, T0)
        .to(c, { v: total, duration: span, ease: "power1.inOut", onUpdate: () => { n.textContent = Math.round(c.v); } }, T0);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      return () => {
        const at = tl.duration() + M.hold;
        unflip(tl, rows, at);
        tl.to(bar, { scaleX: 0, duration: M.dur, ease: M.ease }, at)
          .to(c, { v: 0, duration: M.dur, ease: M.ease, onUpdate: () => { n.textContent = Math.round(c.v); } }, at);
      };
    },
    leave(card, tl) {
      const opts = [...card.querySelectorAll(".s-bento__opt")];
      opts.forEach((o) => o.classList.remove("is-open"));
      const parts = (o) => ({
        bg: o.querySelector(".s-bento__opt-bg"), ic: o.querySelector(".s-bento__opt-ic"),
        plus: o.querySelector(".s-bento__tog-plus"), minus: o.querySelector(".s-bento__tog-minus"),
      });
      const set = (o, on, at) => {
        const p = parts(o);
        tl.to(p.bg, { autoAlpha: on ? 1 : 0, duration: M.dur, ease: M.ease }, at)
          .to(p.ic, { backgroundColor: on ? "#FFFFFF" : "#F4F0EA", duration: M.dur, ease: M.ease }, at)
          .to(p.plus, { autoAlpha: on ? 0 : 1, rotate: on ? 90 : 0, duration: M.dur, ease: M.ease }, at)
          .to(p.minus, { autoAlpha: on ? 1 : 0, rotate: on ? 0 : -90, duration: M.dur, ease: M.ease }, at);
      };
      opts.forEach((o) => { const p = parts(o); tl.set(p.bg, { autoAlpha: 0 }, 0).set(p.minus, { autoAlpha: 0, rotate: -90 }, 0).set(p.plus, { autoAlpha: 1, rotate: 0 }, 0).set(p.ic, { backgroundColor: "#F4F0EA" }, 0); });
      // each row stays open for two beats so it can be read
      opts.forEach((o, i) => {
        const at = T0 + i * step * 2;
        if (i) set(opts[i - 1], false, at);
        set(o, true, at);
      });
      return () => set(opts[opts.length - 1], false, tl.duration() + M.hold);
    },
  };

  root.querySelectorAll(".s-bento__card[data-story]").forEach((card) => {
    const build = stories[card.dataset.story];
    if (!build) return;
    const tl = gsap.timeline({ paused: true });
    build(card, tl); // the reset step each story returns is not used: cards rest on the finished state
    tl.progress(1).progress(0);
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { tl.play(); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(card);
  });
});

;
// 05 Second section. Desktop: one scrubbed timeline over 165% of a screen (was 320%). Phones, tablets and reduced motion: stacked cards, no script needed.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-cb"); if (!root) return;
  if (!window.gsap || !window.ScrollTrigger || VC.reduced) { root.classList.add("is-static"); return; }
  const pin = root.querySelector(".s-cb__pin"), frame = root.querySelector(".s-cb__frame"), title = root.querySelector(".s-cb__title");
  const st = [...root.querySelectorAll(".s-cb__state")], q = (el, s) => [...el.querySelectorAll(s)];
  gsap.matchMedia().add("(min-width: 900px)", () => {
    const num = root.querySelector(".s-cb__num"), c = { v: 180 }; num.textContent = "180";
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: pin.parentElement, start: "top top", end: "bottom bottom", scrub: 0.6 } });
    tl.fromTo(frame, { "--ct": "38%", "--cx": "12%", "--cb": "6%", "--cr": "36px" }, { "--ct": "0%", "--cx": "0%", "--cb": "0%", "--cr": "0px", duration: 0.9, ease: "power2.inOut" }, 0)
      .to(title, { y: -40, opacity: 0, duration: 0.6, ease: "power1.in" }, 0.1);
    const enter = (s, at) => tl.fromTo(q(s, ".s-cb__line, .s-cb__body"), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, ease: "power2.out" }, at)
      .fromTo(q(s, ".s-cb__card"), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" }, at + 0.08);
    const wipe = (i, at) => tl.fromTo(st[i], { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power2.inOut" }, at);
    enter(st[0], 0.25);
    tl.fromTo(q(st[0], ".s-cb__count"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0.35)
      .to(c, { v: 5, duration: 1.1, ease: "power2.inOut", onUpdate: () => { num.textContent = Math.round(c.v); } }, 0.8)
      .to(q(st[0], ".s-cb__months i"), { scaleX: 0.04, duration: 0.5, stagger: 0.05, ease: "power2.in" }, 1.0)
      .to(q(st[0], ".s-cb__months"), { opacity: 0, duration: 0.25 }, 1.6)
      .fromTo(q(st[0], ".s-cb__brand"), { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" }, 1.7)
      .fromTo(q(st[0], ".s-cb__ours"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, 1.65);
    wipe(1, 2.45); enter(st[1], 2.75);
    tl.fromTo(q(st[1], ".s-cb__filings svg"), { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.12 }, 3.1);
    wipe(2, 4.1); enter(st[2], 4.4);
    tl.to({}, { duration: 0.5 });
    return () => { num.textContent = "5"; };
  });
});

;
// 06 Who does what. Seven jobs sit in one pile on the seam between "You run" and "We handle". One at a time, each slides to the
// side that owns it and its line below lights up. Plays when the board scrolls in, and stays sorted. It plays once per page load.
// The page ships sorted, so it is complete without script or with reduced motion.
document.addEventListener("DOMContentLoaded", () => {
  const board = document.querySelector(".s-split__board");
  if (!board || !window.gsap || VC.reduced) return;
  const jobs = [...board.querySelectorAll(".s-split__job")].sort((a, b) => a.dataset.at - b.dataset.at);
  const rowFor = (j) => { const col = j.closest(".s-split__col"); return col.querySelectorAll("li")[[...j.parentElement.children].indexOf(j)]; };
  const wide = matchMedia("(min-width: 681px)");
  let tl = null, ready = false;

  const pile = () => {
    if (tl) tl.kill();
    gsap.set(jobs, { clearProps: "all" }); gsap.set(board.querySelectorAll("li"), { opacity: 0.45 });
    const b = board.getBoundingClientRect();
    tl = gsap.timeline({ paused: true });
    jobs.forEach((j, i) => {
      const r = j.getBoundingClientRect(), row = rowFor(j), at = 0.15 + i * 0.27, left = jobs.length - 1 - i; // first to go lies on top
      const from = wide.matches
        ? { x: b.left + b.width / 2 - (r.left + r.width / 2), y: left * -3, rotation: (left % 3 - 1) * 2.2, zIndex: 10 + left }
        : { y: 18, opacity: 0 };
      tl.set(j, { zIndex: 50 + i }, at); // the moving card always passes on top
      tl.fromTo(j, from, { x: 0, y: 0, rotation: 0, opacity: 1, duration: wide.matches ? 0.8 : 0.5, ease: wide.matches ? "power2.inOut" : "power2.out", force3D: true }, at)
        .to(row, { opacity: 1, duration: 0.4, ease: "power1.out" }, at + (wide.matches ? 0.45 : 0.15));
    });
    // both halves must let a card cross the seam while it travels
    tl.eventCallback("onComplete", () => gsap.set(jobs, { clearProps: "zIndex,transform" }));
    tl.progress(0.0001).pause(0.0001); ready = true;
  };
  pile();
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.intersectionRatio >= 0.45)) return;
    io.disconnect(); ready = false; tl.play(); // once only: scrolling back up shows the sorted board
  }, { threshold: [0, 0.45] });
  io.observe(board);
  let t, w = innerWidth;
  addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => { if (ready) pile(); else { tl.progress(1); } }, 200); });
});

;
// 07b Compare. When the cards scroll in, the pieces between "You" and "Your hire" stack up from the bottom, card by card. Ours lands last, as one. Plays once.
document.addEventListener("DOMContentLoaded", () => {
  const ways = document.querySelector(".s-cmp__ways");
  if (!ways || !window.gsap || VC.reduced) return;
  const cards = [...ways.querySelectorAll(".s-cmp__way")], tl = gsap.timeline({ paused: true });
  cards.forEach((c, n) => {
    const p = [...c.querySelectorAll(".s-cmp__mid > li")].reverse(), at = [0.1, 0.45, 1.15][n];
    tl.from(p, { y: -26, opacity: 0, duration: 0.5, stagger: 0.16, ease: "power3.out" }, at)
      .from(c.querySelectorAll("dl > div"), { opacity: 0, duration: 0.4, stagger: 0.12 }, at + 0.35);
  });
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { tl.play(); io.disconnect(); } }, { threshold: 0.35 });
  io.observe(ways);
});

;
// 05 Sticky story — pin; each step = 100vh; photos wipe in, active step brightens and opens (others dim, bodies collapse),
// shortlist chip plays its story. No progress line. Timings come from VC.motion / --m-* tokens.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-story");
  if (!root || !window.gsap) return;
  const VC = window.VC || {};
  const M = VC.motion || { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  const pin = root.querySelector(".s-story__pin");
  const steps = [...root.querySelectorAll(".s-story__step")];
  const photos = [...root.querySelectorAll(".s-story__photo")];
  const frame = root.querySelector(".s-story__frame");
  const chip = root.querySelector(".s-story__chip-wrap .s-story__chip");
  const chipWrap = root.querySelector(".s-story__chip-wrap");
  const firstInline = root.querySelector(".s-story__inline");
  const n = steps.length;

  const tags = [...root.querySelectorAll(".s-story__tag")];
  const setActive = (idx) => {
    steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
    tags.forEach((t) => t.classList.toggle("is-on", +t.dataset.step === idx));
  };

  /* Shortlist chip story: rows slide in, the three SVG ticks land one by one, CTA follows. */
  function chipStory() {
    const rows = chip.querySelectorAll("li");
    const ticks = chip.querySelectorAll(".s-story__tick");
    const cta = chip.querySelector(".s-story__chip-cta");
    const tl = gsap.timeline({ paused: true, defaults: { duration: M.dur, ease: M.ease } });
    tl.from(chip, { autoAlpha: 0, y: 24 }, 0)
      .from(rows, { autoAlpha: 0, x: -10, stagger: M.stagger }, M.stagger * 2)
      .from(ticks, { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%", stagger: M.stagger * 2.5 }, M.dur + M.stagger)
      .from(cta, { autoAlpha: 0, y: 10 }, "-=" + M.stagger);
    return tl;
  }
  const story = chip ? chipStory() : null;
  const finish = () => { if (story) story.progress(1); };
  let told = false; // the shortlist plays once per page load
  const tell = () => { if (told) return; told = true; story.restart(); };

  const mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", () => {
    if (chipWrap && frame && chipWrap.parentElement !== frame) frame.appendChild(chipWrap);
    tags.forEach((t) => { if (t.parentElement !== frame) frame.insertBefore(t, chipWrap); });
    setActive(0);

    const tl = gsap.timeline({ defaults: { ease: "none" } });
    // Photo k wipes up over photo k-1, centred on the step boundary.
    photos.slice(1).forEach((ph, i) => {
      const at = i + 1;
      tl.fromTo(ph, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: VC.reduced ? 0.001 : 0.6, ease: "power2.inOut" }, at - (VC.reduced ? 0 : 0.3));
    });
    // The shortlist chip belongs to step 1; it steps aside as the second photo arrives.
    if (chipWrap) tl.fromTo(chipWrap, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 20, duration: VC.reduced ? 0.001 : M.dur * 0.6 }, VC.reduced ? 1 : 0.75);
    tl.set({}, {}, n); // pad to n units so each step gets an equal share

    ScrollTrigger.create({
      trigger: pin,
      endTrigger: root,
      start: "top top",
      end: () => "+=" + window.innerHeight * n * 0.5, // half a screen per step (was a full screen)
      scrub: VC.reduced ? true : 0.6,
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (self) => setActive(Math.min(n - 1, Math.floor(self.progress * n))),
    });

    if (VC.reduced) finish();
    else if (story) ScrollTrigger.create({ trigger: pin, start: "top 55%", once: true, onEnter: tell });

    return () => { if (chipWrap) gsap.set(chipWrap, { clearProps: "opacity,visibility,transform" }); };
  });

  mm.add("(max-width: 899px)", () => {
    if (chipWrap && steps[0]) steps[0].appendChild(chipWrap);
    tags.forEach((t) => { const step = steps[+t.dataset.step]; if (step) step.appendChild(t); });
    steps.forEach((s) => s.classList.add("is-active"));
    if (VC.reduced) return finish();
    if (story && !told) VC.onView(chipWrap || firstInline, tell, "0px 0px -8% 0px");
    return () => steps.forEach((s, i) => s.classList.toggle("is-active", i === 0));
  });
});

;
// 07 · Converging field: tiles drift in from far out to rest around the heading as you scroll (no rotation).
// Once in place, the registration tiles fill with colour one by one, the SIGNED stamp lands, then one tile at a time
// shifts colour while the section is in view (hover shifts it too). Plays once per page load, then stays. Below 900px: a grid.
document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".s-field");
  if (!section) return;
  const tiles = Array.from(section.querySelectorAll(".s-field__tile"));
  const head = section.querySelector(".s-field__head");
  const docs = Array.from(section.querySelectorAll(".s-field__doc"));
  const stamp = section.querySelector(".s-field__stamp");

  // Scale the 1440 stage proportionally below 1440.
  const setScale = () => section.style.setProperty("--s", Math.min(1, section.clientWidth / 1440).toFixed(4));
  setScale();
  window.addEventListener("resize", setScale);

  if (!window.gsap || !window.ScrollTrigger || (window.VC && VC.reduced)) { docs.forEach((d) => d.classList.add("is-on")); return; }

  const M = (window.VC && VC.motion) || { ease: "power3.out", dur: 0.5, stagger: 0.12 };
  // Registrations light up one by one once the tiles are in place, then the stamp lands.
  const paint = (d, on) => d.classList.toggle("is-pre", !on);
  const reset = () => { verify.pause(0); docs.forEach((d) => paint(d, false)); if (stamp) gsap.set(stamp, { opacity: 0, scale: 1.3, transformOrigin: "50% 50%" }); };
  const verify = gsap.timeline({ paused: true });
  docs.forEach((d, i) => verify.call(() => paint(d, true), null, M.dur + i * M.stagger * 2));
  if (stamp) verify.to(stamp, { opacity: 0.85, scale: 1, duration: M.dur, ease: M.ease }, M.dur * 2 + docs.length * M.stagger * 2);
  reset();

  let seen = false, settled = false; // once played, scrolling back or resizing never rewinds it
  const check = () => { if (seen) return; seen = true; verify.play(); };

  const mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", () => {
    if (settled) return;
    const CX = 720, CY = 390; // stage centre
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: section, start: "top bottom", end: "center center", scrub: 1,
        // fully in place: let go of the scroll and stay there
        onLeave: (self) => { settled = true; self.kill(false, true); gsap.to(tl, { progress: 1, duration: 0.5, ease: "power2.out", overwrite: true }); } },
    });

    tiles.forEach((tile, i) => {
      const dx = tile.offsetLeft + tile.offsetWidth / 2 - CX;
      const dy = tile.offsetTop + tile.offsetHeight / 2 - CY;
      const len = Math.hypot(dx, dy) || 1;
      const push = 620 + len * 0.7; // far out, beyond the stage edge
      const at = (i % 4) * 0.04;
      tl.fromTo(tile,
        { x: (dx / len) * push * 1.3, y: (dy / len) * push, scale: 0.88 },
        { x: 0, y: 0, scale: 1, duration: 1, ease: "power2.out" }, at);
      tl.fromTo(tile, { opacity: 0 }, { opacity: 1, duration: 0.3 }, at); // visible early, while still drifting
    });
    tl.fromTo(head, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, ease: "power1.out" }, 0.5);

    // Tiles are in place: run the checks.
    ScrollTrigger.create({ trigger: section, start: "top 25%", once: true, onEnter: check });
  });

  mm.add("(max-width: 899px)", () => {
    if (settled) return;
    const grid = section.querySelector(".s-field__tiles");
    gsap.from(head, { opacity: 0, y: 20, duration: 0.8, ease: M.ease, scrollTrigger: { trigger: head, start: "top 85%", once: true } });
    gsap.from(tiles, { opacity: 0, y: 20, duration: M.dur, ease: M.ease, stagger: M.stagger / 2,
      scrollTrigger: { trigger: grid, start: "top 85%", once: true } });
    ScrollTrigger.create({ trigger: grid, start: "top 60%", once: true, onEnter: () => { settled = true; check(); } });
  });
});

;
// 10 Quotes. Two rows drift on desktop. The page ships each quote once; the copies that make the loop seamless are added here. Phones: swipe.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-quotes");
  if (!root || VC.reduced || matchMedia("(max-width: 760px)").matches) return;
  VC.onView(root, () => {
    root.querySelectorAll(".q-track").forEach((t) => {
      const set = t.firstElementChild;
      for (let i = 0; i < 2; i++) { const c = set.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.inert = true; t.appendChild(c); }
    });
    root.classList.add("is-loop");
  }, "400px 0px");
});

;
// 11 Case studies. When the cards scroll in, each result window rises onto its photo, one after another. Plays once.
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.querySelector(".s-cases__grid");
  if (!grid || !window.gsap || VC.reduced) return;
  const tl = gsap.from(grid.querySelectorAll(".s-cases__result"), { y: 20, opacity: 0, duration: 0.6, stagger: 0.15, ease: "power3.out", paused: true, clearProps: "all" });
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { tl.play(); io.disconnect(); } }, { threshold: 0.4 });
  io.observe(grid);
});

;
// 09 Pricing calculator.
// Fee per month = employees × rate, where rate = $149 for 1–20 employees and $129 (for every employee) from 21.
// Opens on one employee ($149). The total rolls to each new value.
document.addEventListener("DOMContentLoaded", () => {
  const calc = document.querySelector(".s-pricing .pr-calc");
  if (!calc) return;
  const VC = window.VC || {};
  const input = calc.querySelector(".pr-range__input");
  const range = calc.querySelector(".pr-range");
  const countEl = calc.querySelector("[data-count]");
  const nEl = calc.querySelector("[data-n]");
  const rateEl = calc.querySelector("[data-rate]");
  const totalEl = calc.querySelector("[data-total]");
  const LOW = +calc.dataset.rateLow, HIGH = +calc.dataset.rateHigh, LIMIT = +calc.dataset.threshold;
  const min = +input.min, max = +input.max;
  const fmt = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const rateFor = (n) => (n > LIMIT ? HIGH : LOW);

  let shown = +input.value * rateFor(+input.value);
  let lastRate = rateFor(+input.value);
  let tween = null, raf = 0, flashTimer = 0;

  function roll(to) {
    if (VC.reduced) { shown = to; totalEl.textContent = fmt(to); return; }
    if (window.gsap) {
      if (tween) tween.kill();
      const o = { v: shown };
      tween = gsap.to(o, { v: to, duration: 0.6, ease: "power3.out",
        onUpdate: () => { shown = o.v; totalEl.textContent = fmt(o.v); } });
      return;
    }
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now(), d = 600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      shown = from + (to - from) * e; totalEl.textContent = fmt(shown);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function flash() {
    if (VC.reduced) return;
    calc.classList.remove("is-flash");
    void calc.offsetWidth; // restart the keyframe
    calc.classList.add("is-flash");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => calc.classList.remove("is-flash"), 650);
  }

  function update() {
    const n = +input.value, rate = rateFor(n);
    range.style.setProperty("--p", (n - min) / (max - min));
    countEl.textContent = n;
    nEl.textContent = n;
    rateEl.textContent = "$" + rate;
    input.setAttribute("aria-valuetext", `${n} employee${n === 1 ? "" : "s"}, ${fmt(n * rate)} per month`);
    if (rate !== lastRate) { lastRate = rate; flash(); }
    roll(n * rate);
  }

  input.addEventListener("input", update);
  update();
});

;
// 12b Employer cost. Rates and formulas are the ones in versatile.club/tools/employee-cost-calculator/ (page script, read 12 Dec 2026).
// The live tool takes monthly gross; this one takes yearly gross and divides by 12.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-cost");
  if (!root) return;
  const FX = 88, FEE_USD = 149, BASIC = 0.5, PF = 0.13, GRATUITY = 0.0481, ESIC = 0.0325, ESIC_LIMIT = 21000;
  const MAX = { INR: 1e9, USD: 1e7 }; // a year
  const $ = (k) => root.querySelector(`[data-cost="${k}"]`);
  const input = root.querySelector(".s-cost__input"), state = root.querySelector(".s-cost__select");
  const radios = [...root.querySelectorAll('[name="s-cost-cur"]')];
  const LOC = { INR: "en-IN", USD: "en-US" }, SYM = { INR: "₹", USD: "$" };
  const currency = () => radios.find((r) => r.checked).value;
  const money = (inr, cur) => SYM[cur] + Math.round(cur === "USD" ? inr / FX : inr).toLocaleString(LOC[cur]);

  // "₹24,00,000.50" -> "2400000.50"
  const clean = (s) => { const [a, ...b] = s.replace(/[^\d.]/g, "").split("."); return a.replace(/^0+(?=\d)/, "") + (b.length ? "." + b.join("").slice(0, 2) : ""); };
  const group = (s, cur) => { const [a, b] = s.split("."); return (a ? Number(a).toLocaleString(LOC[cur]) : "") + (b === undefined ? "" : "." + b); };

  function cost(yearlyInr, ptYearly) {
    const gross = yearlyInr / 12, basic = gross * BASIC, due = gross <= ESIC_LIMIT;
    const c = { gross, pf: basic * PF, esic: due ? gross * ESIC : 0, gratuity: basic * GRATUITY, pt: ptYearly / 12, fee: FEE_USD * FX, due };
    c.total = c.gross + c.pf + c.esic + c.gratuity + c.pt + c.fee;
    return c;
  }

  let last = currency(), yearly = 2400000, shown = null, raf = 0, timer = 0;

  function total(to, cur, roll) {
    cancelAnimationFrame(raf);
    const el = $("total"), from = shown;
    shown = to;
    if (!roll || from === null || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = money(to, cur); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 350)), v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      el.textContent = money(k < 1 ? v : to, cur);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const say = (text) => { clearTimeout(timer); timer = setTimeout(() => { $("say").textContent = text; }, 700); };

  function render(roll) {
    const cur = currency(), rows = ["gross", "pf", "esic", "gratuity", "pt", "fee"];
    const over = yearly > MAX[cur] * (cur === "USD" ? FX : 1), ok = yearly > 0 && !over;
    $("sym").textContent = SYM[cur];
    $("state").textContent = state.selectedOptions[0].dataset.name;
    root.classList.toggle("is-empty", !ok);
    input.setAttribute("aria-invalid", String(over));
    if (!ok) {
      cancelAnimationFrame(raf); shown = null;
      const msg = over ? `Enter a salary up to ${SYM[cur]}${MAX[cur].toLocaleString(LOC[cur])}` : "Enter a salary to see the cost";
      $("total").textContent = msg; $("also").textContent = "";
      rows.forEach((k) => { $(k).textContent = ""; });
      return say(msg);
    }
    const c = cost(yearly, +state.value), other = cur === "INR" ? "USD" : "INR";
    rows.forEach((k) => { $(k).textContent = k === "esic" && !c.due ? "Not due" : money(c[k], cur); });
    $("also").textContent = `About ${money(c.total, other)} a month, or ${money(c.total * 12, cur)} a year`;
    total(c.total, cur, roll);
    say(`Total monthly cost ${money(c.total, cur)}`);
  }

  input.addEventListener("input", () => {
    const cur = currency(), before = clean(input.value.slice(0, input.selectionStart)).length, raw = clean(input.value);
    const text = group(raw, cur);
    if (text !== input.value) {
      input.value = text;
      let i = 0, n = 0; // put the caret back after the same digit
      while (i < text.length && n < before) { if (text[i] !== ",") n++; i++; }
      input.setSelectionRange(i, i);
    }
    yearly = (parseFloat(raw) || 0) * (cur === "USD" ? FX : 1);
    render(true);
  });
  // Switching currency keeps the same salary and shows it in the other currency
  radios.forEach((r) => r.addEventListener("change", () => {
    const cur = currency(); if (cur === last) return;
    last = cur;
    if (yearly) input.value = Math.round(cur === "USD" ? yearly / FX : yearly).toLocaleString(LOC[cur]);
    render(false);
  }));
  state.addEventListener("change", () => render(true));

  // Browsers may restore what was typed before a reload
  const start = parseFloat(clean(input.value)) || 0;
  yearly = start * (last === "USD" ? FX : 1);
  input.value = group(clean(input.value), last);
  render(false);
});

;
// 11 FAQ — accordion, one item open at a time. Height animates in CSS (grid rows 0fr -> 1fr).
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-faq");
  if (!root) return;
  const items = [...root.querySelectorAll(".s-faq__item")];
  const set = (item, open) => {
    const btn = item.querySelector(".s-faq__btn");
    const panel = item.querySelector(".s-faq__panel");
    item.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    panel.toggleAttribute("inert", !open);
  };
  items.forEach((item) => {
    item.querySelector(".s-faq__btn").addEventListener("click", () => {
      const open = !item.classList.contains("is-open");
      items.forEach((other) => other !== item && set(other, false));
      set(item, open);
    });
  });
});

;
// 12 Book a call — on view: card rises in, photo settles from a slight zoom, the call card fades up,
// and the four ticks draw in one after another (VC.motion). The form itself is handled in 16-forms.js.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-book");
  if (!root) return;

  const M = (window.VC && VC.motion) || { ease: "power3.out", dur: 0.5, stagger: 0.12 };
  if (window.gsap && window.VC && !VC.reduced) {
    root.classList.add("js-anim");
    const card = root.querySelector(".s-book__card");
    const img = root.querySelector(".s-book__img");
    const call = root.querySelector(".s-book__call");
    const ticks = root.querySelectorAll(".s-book__list .s-book__tick path");
    VC.onView(card, () => {
      gsap.timeline({ defaults: { ease: M.ease } })
        .to(card, { opacity: 1, y: 0, duration: M.dur * 1.6 })
        .to(img, { scale: 1, duration: M.dur * 3 }, 0)
        .to(call, { opacity: 1, y: 0, duration: M.dur }, M.dur)
        .to(ticks, { strokeDashoffset: 0, duration: M.dur, stagger: M.stagger }, M.dur * 1.2);
    });
  }
});

;
// 13 Footer — the coral dot of the giant wordmark pulses once when it comes into view.
document.addEventListener("DOMContentLoaded", () => {
  const mark = document.querySelector(".s-footer__mark");
  if (!mark || (window.VC && VC.reduced)) return;
  const pulse = () => mark.classList.add("is-pulsing");
  if (window.VC) VC.onView(mark, pulse, "0px 0px -20% 0px"); else pulse();
});

;
// 16 Forms. Every form posts to the live site's /api/lead with the same field names and formType values the live site uses.
// On a host without /api/lead (the GitHub preview) the visitor sees a plain error with the Calendly link: never a false thank-you.
document.addEventListener("DOMContentLoaded", () => {
  const CAL = "https://calendly.com/the_versatile_club/30min", ENDPOINT = "/api/lead";
  const FREE = /@(gmail|googlemail|yahoo|ymail|rocketmail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|rediffmail|tutanota|fastmail|hey)\.[a-z.]+$/i;
  const emailError = (v) => !v ? "Enter your work email." : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "That email looks incomplete. Check it and try again." : FREE.test(v) ? "Please use your company email address." : "";
  const MSG = { name: "Enter your name.", first_name: "Enter your first name.", last_name: "Enter your last name.", hq_country: "Select your country." };
  const check = (f) => {
    const v = f.value.trim();
    if (f.name === "email") return emailError(v);
    if (f.name === "phone") return v.replace(/\D/g, "").length < 7 ? "Enter a phone number with its country code." : "";
    return f.required && !v ? MSG[f.name] || "Fill in this field." : "";
  };
  const say = (el, msg) => { if (el) { el.textContent = msg; el.hidden = !msg; } };

  /* Pop-up */
  const dlg = document.getElementById("sales");
  const open = (email, kind) => {
    if (email) dlg.querySelector("#s-email").value = email;
    const form = dlg.querySelector("form");
    form.dataset.intent = kind === "recruitment" ? "recruitment-enquiry" : "eor-enquiry";
    dlg.showModal();
    document.documentElement.style.overflow = "hidden";
    (form.hidden ? dlg.querySelector("[data-ok] a") : dlg.querySelector("#s-first")).focus();
  };
  dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-sales]"); if (a) { e.preventDefault(); open("", a.dataset.sales); } });

  /* Hero: check the email, then carry it into the pop-up and the bottom form. Nothing goes into the URL. */
  const hero = document.querySelector("[data-hero-form]");
  hero.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = hero.elements.email, m = emailError(f.value.trim());
    f.setAttribute("aria-invalid", String(!!m));
    say(document.querySelector(".s-hero__err"), m);
    if (m) return f.focus();
    document.getElementById("book-email").value = f.value.trim();
    open(f.value.trim());
  });

  const link = (form, err, id) => { err.id = id; form.querySelectorAll("input, select, textarea").forEach((f) => f.setAttribute("aria-describedby", id)); };
  link(hero, document.querySelector(".s-hero__err"), "err-hero");

  document.querySelectorAll("form[data-lead]").forEach((form, i) => {
    const err = form.querySelector(".f-err"), ok = form.parentElement.querySelector("[data-ok], .f-ok");
    link(form, err, "err-" + i);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.classList.contains("is-busy")) return;
      const fields = [...form.querySelectorAll("input, select, textarea")];
      const bad = fields.map((f) => [f, check(f)]);
      bad.forEach(([f, m]) => f.setAttribute("aria-invalid", String(!!m)));
      const first = bad.find((b) => b[1]);
      say(err, first ? first[1] : "");
      if (first) return first[0].focus();

      const data = {};
      fields.forEach((f) => { if (f.value.trim()) data[f.name] = f.value.trim(); });
      if (data.first_name) data.name = data.first_name + " " + data.last_name;
      Object.assign(data, { formType: form.dataset.formType, intent: form.dataset.intent, source: form.dataset.source, pageUrl: location.origin + location.pathname });
      if (data.formType === "speak-to-sales-modal") data.placement = "speak-to-sales-modal";
      const q = new URLSearchParams(location.search);
      ["utm_source", "utm_medium", "utm_campaign"].forEach((k) => { if (q.get(k)) data[k] = q.get(k); });

      form.classList.add("is-busy");
      try {
        const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        const b = await r.json().catch(() => null);
        if (!r.ok || !b || b.ok === false) throw new Error("not sent");
        if (window.vc && window.vc.track) window.vc.track("vc_lead_form_submit", { form_type: data.formType });
        if (window.vc && window.vc.identify) window.vc.identify(data.email, { source: data.formType });
        form.hidden = true;
        if (ok) ok.hidden = false;
      } catch {
        err.innerHTML = `That did not send. Please try again, or <a href="${CAL}" target="_blank" rel="noopener">book a call instead</a>.`;
        err.hidden = false;
      } finally { form.classList.remove("is-busy"); }
    });
    form.addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true" && !check(e.target)) { e.target.setAttribute("aria-invalid", "false"); say(err, ""); }
    });
  });
});
