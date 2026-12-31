/* Shared script for every service page. Everything is readable without it.
   1 open and close   2 read more   3 arrive on screen   4 header menus   5 phone bar
   6 logo row         7 swipe dots  8 guide              9 forms */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const phone = matchMedia("(max-width: 900px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  /* keeps el at y on the screen while something above it opens or closes; stops if the reader scrolls */
  const hold = (el, y) => {
    const t = performance.now() + 420; let on = true; const off = () => (on = false);
    ["wheel", "touchmove"].forEach((e) => addEventListener(e, off, { once: true, passive: true }));
    const go = () => { if (!on) return; const d = el.getBoundingClientRect().top - y; if (phone.matches ? Math.abs(d) > 0.5 : d < 0) scrollBy({ top: d, behavior: "instant" }); performance.now() < t ? requestAnimationFrame(go) : off(); };
    go();
  };
  let uid = 0;

  /* 1. Open and close.
     <div data-group="one|any" data-when="phone|desktop">  "one" always keeps one item open (tabs), "any" may close all.
       <div data-item class="is-open"> <h3 data-head>Title</h3> <div class="fold"><div>...</div></div> </div>
     The script turns the text of [data-head] into a button. data-icon="pm" gives plus and minus instead of the arrow.
     When an item opens, the group gets an "opened" event with detail { item, index }, and --i holds its number. */
  const groups = $$("[data-group]").map((g) => {
    const items = $$("[data-item]", g).filter((it) => it.parentElement.closest("[data-group]") === g);
    const start = items.findIndex((it) => it.classList.contains("is-open"));
    const show = (n, user) => {
      if (user) g.classList.add("did-switch");
      items.forEach((it, i) => {
        it.classList.toggle("is-open", i === n);
        $("[data-head] .hb", it)?.setAttribute("aria-expanded", String(i === n));
      });
      if (n >= 0) g.style.setProperty("--i", n);
      g.dispatchEvent(new CustomEvent("opened", { detail: { item: items[n], index: n, user } }));
    };
    const live = () => {
      const on = !g.dataset.when || (g.dataset.when === "phone") === phone.matches;
      if (on === g.classList.contains("is-live")) return;
      g.classList.toggle("is-live", on);
      items.forEach((it, i) => {
        const head = $("[data-head]", it), fold = $(".fold", it);
        if (!on) { const t = $(".hb > :first-child", head); head.replaceChildren(...t.childNodes); return; }
        if (fold && !fold.id) fold.id = "fold-" + ++uid;
        const b = document.createElement("button"), t = document.createElement("span"), ic = document.createElement("span");
        b.type = "button"; b.className = "hb"; if (fold) b.setAttribute("aria-controls", fold.id);
        t.append(...head.childNodes); ic.className = g.dataset.icon === "pm" ? "pm" : "chev"; ic.setAttribute("aria-hidden", "true");
        b.append(t, ic); head.append(b);
        b.addEventListener("click", () => {
          const open = it.classList.contains("is-open");
          if (open && g.dataset.group === "one") return;
          const y = b.getBoundingClientRect().top;
          show(open ? -1 : i, true);
          /* an item above may be closing: hold the tapped heading still while it does (on desktop only if it would leave the screen) */
          if (!open) hold(b, phone.matches ? y : Math.min(y, 90));
        });
      });
      show(phone.matches && g.dataset.phoneOpen ? +g.dataset.phoneOpen : start);
    };
    live(); phone.addEventListener("change", live);
    return { g, items, show };
  });
  const openItem = (el) => { const it = el.closest("[data-item]"), o = it && groups.find((x) => x.items.includes(it)); if (o && o.g.classList.contains("is-live")) o.show(o.items.indexOf(it), true); };

  /* 2. <button class="more" data-more="id">Read more<span class="chev"></span></button> opens <div class="fold" id="id"> */
  $$("[data-more]").forEach((b) => {
    const f = document.getElementById(b.dataset.more);
    b.setAttribute("aria-controls", f.id); b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => b.setAttribute("aria-expanded", String(f.classList.toggle("is-open"))));
  });

  /* 3. Arrive on screen, once. data-in = rise and fade, data-in="bars" = bars grow from the left, data-in="lift" = 94 to 100%.
     Only things below the first screen wait. --k on a bar is its place in the row order. */
  const hid = (el) => el.closest(".guide") && !el.parentElement.getClientRects().length; /* inside the folded guide: waits until it opens */
  const ins = $$("[data-in]").filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9 || hid(el));
  const seen = (el) => (el.dataset.in === "bars" ? el.parentElement : el); /* bars start fully clipped, so watch the box around them */
  const cls = (el) => (el.dataset.in ? "-" + el.dataset.in : "");
  if (!still.matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && (e.boundingClientRect.top > 0 || !e.boundingClientRect.width)) return;
      io.unobserve(e.target);
      ins.filter((el) => seen(el) === e.target).forEach((el) => {
        const c = cls(el); el.classList.add("arrive" + c); el.classList.remove("wait" + c);
        setTimeout(() => el.classList.remove("arrive" + c), 1800);
      });
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    ins.forEach((el) => { el.classList.add("wait" + cls(el)); io.observe(seen(el)); });
    addEventListener("beforeprint", () => ins.forEach((el) => el.classList.remove("wait" + cls(el))));
  }

  /* 4. Header. One white panel slides from menu to menu; each menu's words sit in their own .mega inside the item, so Tab order is natural.
     Opens on hover, click and Enter. Closes 150ms after the pointer has left, on Escape, on a click outside and when the keyboard moves on.
     Photos are kept in <template> and load the first time a menu opens. Phone sheet locks the page behind it. */
  const nav = $(".nav");
  if (nav) {
    const items = $$(".nav__item", nav), megas = items.map((it) => $(".mega", it)), words = items.map((it) => $(".nav__link", it)), menu = $(".nav__menu", nav), sheet = $(".sheet", nav);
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
    const sheetTo = (on) => { menu.setAttribute("aria-expanded", String(on)); menu.setAttribute("aria-label", on ? "Close menu" : "Open menu"); sheet.hidden = !on; nav.classList.toggle("is-sheet-open", on); document.body.classList.toggle("is-locked", on); };
    menu.addEventListener("click", () => sheetTo(sheet.hidden));
    const ds = $$("details", sheet);
    ds.forEach((d) => d.addEventListener("toggle", () => d.open && ds.forEach((o) => { if (o !== d) o.open = false; })));
    $$("a", sheet).forEach((a) => a.addEventListener("click", () => sheetTo(false)));
    matchMedia("(min-width: 1025px)").addEventListener("change", (m) => m.matches && sheetTo(false));
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (at >= 0) { const o = items[at], had = o.contains(document.activeElement); show(-1); if (had) $(".nav__link", o).focus(); }
      if (!sheet.hidden) { sheetTo(false); menu.focus(); }
    });
  }

  /* 5. Phone bar: in after the first screen, out at the form and the footer. Closed to the keyboard while it is away. */
  const bar = $("[data-bar]");
  if (bar) {
    const away = [$("#lead-form"), $(".foot")].filter(Boolean);
    const place = () => {
      const h = innerHeight, on = scrollY > h * 0.9 && !away.some((el) => { const r = el.getBoundingClientRect(); return r.top < h - 40 && r.bottom > 80; });
      bar.classList.toggle("is-on", on);
    };
    addEventListener("scroll", place, { passive: true }); addEventListener("resize", place); place();
  }

  /* 6. Logo row: the list is doubled so it can glide without a gap */
  $$("[data-logos]").forEach((l) => {
    const ul = $("ul", l), copy = ul.cloneNode(true), b = $(".logos__pause", l);
    copy.setAttribute("aria-hidden", "true"); $$("img", copy).forEach((i) => (i.alt = "")); ul.after(copy);
    b.addEventListener("click", () => { const s = l.classList.toggle("is-still"); b.setAttribute("aria-pressed", String(s)); });
    const view = $(".logos__view", l), swipe = () => (still.matches ? view.setAttribute("tabindex", "0") : view.removeAttribute("tabindex"));
    swipe(); still.addEventListener("change", swipe);
  });

  /* 7. Swipe rows on the phone: data-rail gets a row of dots after it */
  $$("[data-rail]").forEach((r) => {
    const cards = () => $$(r.dataset.rail || ":scope > *", r).sort((a, b) => a.offsetLeft - b.offsetLeft);
    const dots = document.createElement("div"); dots.className = "rail__dots"; dots.setAttribute("aria-hidden", "true");
    dots.append(...cards().map(() => document.createElement("i"))); r.after(dots);
    const mark = () => {
      const c = cards(), end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4, base = c[0].offsetLeft;
      let n = end && r.scrollLeft > 4 ? c.length - 1 : c.findIndex((x) => x.offsetLeft - base + x.offsetWidth / 2 > r.scrollLeft); if (n < 0) n = c.length - 1;
      [...dots.children].forEach((d, i) => d.classList.toggle("on", i === n));
    };
    const home = () => { r.style.scrollSnapType = "none"; r.scrollLeft = 0; requestAnimationFrame(() => { r.scrollLeft = 0; r.style.scrollSnapType = ""; mark(); }); }; /* start at the first card, whatever order they are written in */
    home(); phone.addEventListener("change", home);
    r.addEventListener("scroll", mark, { passive: true }); phone.addEventListener("change", mark); mark();
    const key = () => (phone.matches ? r.setAttribute("tabindex", "0") : r.removeAttribute("tabindex")); key(); phone.addEventListener("change", key);
  });

  /* 8. Guide: one button opens it, the contents list follows the reader, links into it open it first */
  const guide = $(".guide");
  if (guide) {
    const secs = $$(".gs", guide), links = $$(".toc a, .jump a", guide), body = $(".gbody", guide), now = $(".jump b", guide);
    const inert = (on) => $$(".toc, .art", guide).forEach((el) => (el.inert = on));
    const open = (fast) => {
      if (guide.classList.contains("is-open")) return;
      inert(false);
      if (fast || still.matches) { guide.classList.add("is-open"); return mark(); }
      const more = $(".gmore", guide), art = $(".art", guide), first = $(".short", guide) || art, ease = "cubic-bezier(.2,0,0,1)";
      setTimeout(() => {
        /* Measure, switch to the open layout, then start from where everything just was, so nothing jumps */
        const y = (el) => el.getBoundingClientRect().top, box = body.getBoundingClientRect(), y1 = y(first), y2 = more && y(more);
        guide.classList.add("is-opening", "is-open"); mark();
        const from = box.bottom - y(body), move = y1 - y(first);
        body.animate([{ clipPath: `inset(-200px 0 calc(100% - ${from}px) 0)` }, { clipPath: "inset(-200px 0 calc(100% - 150vh) 0)" }], { duration: 500, easing: ease });
        art.animate([{ transform: `translateY(${move}px)` }, { transform: "none" }], { duration: 500, easing: ease });
        if (more) { const at = `translateY(${y2 - y(more)}px)`; more.animate([{ opacity: 1, transform: at }, { opacity: 0, transform: at }], { duration: 300, easing: ease, fill: "forwards" }); }
        setTimeout(() => guide.classList.remove("is-opening"), 500);
      }, 150);
    };
    inert(true);
    /* Phone: "Jump to a section" on the folded guide opens the guide first, then its own list */
    $(".jump", guide)?.addEventListener("click", (e) => { const b = e.target.closest(".hb"); if (!b || guide.classList.contains("is-open")) return; const y = b.getBoundingClientRect().top; open(true); hold(b, y); }, true);
    $(".gmore button", guide)?.addEventListener("click", () => { open(); const h = $("h3", secs[0]); h.tabIndex = -1; h.focus({ preventScroll: true }); });
    const mark = () => {
      if (!guide.classList.contains("is-open")) return;
      const hb = $(".jump .hb", guide), line = Math.max(180, phone.matches && hb ? hb.getBoundingClientRect().bottom + 72 : 0); /* a heading counts once it is just under the bar */
      let n = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < line) n = i; });
      links.forEach((a) => { const on = a.hash === "#" + secs[n].id; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
      if (now) now.textContent = $("h3", secs[n]).textContent;
      const a = $(".toc a.on", guide), box = $(".toc", guide); if (a && box.scrollHeight > box.clientHeight) box.scrollTop = a.offsetTop - box.clientHeight / 2;
    };
    addEventListener("scroll", mark, { passive: true }); mark();
    const goTo = (hash, push) => {
      const s = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!s) return false;
      guide.classList.add("is-jumping");
      if (guide.contains(s) && s !== guide) { open(true); openItem(s); }
      else if (!s.closest("[data-item]")) { guide.classList.remove("is-jumping"); return false; } else openItem(s);
      if (push) history.pushState(null, "", hash);
      const jb = $(".jump [data-item]", guide); if (jb?.classList.contains("is-open")) $(".hb", jb).click();
      /* Lists above the target close at once, so the page travels to where the heading really is; a late picture is made up for at the end */
      const go = (behavior) => { s.scrollIntoView({ behavior }); mark(); };
      requestAnimationFrame(() => {
        const at = () => s.getBoundingClientRect().top - parseFloat(getComputedStyle(s).scrollMarginTop || 0);
        go(still.matches ? "instant" : "smooth");
        const stop = () => { removeEventListener("scrollend", end); removeEventListener("wheel", stop); removeEventListener("touchstart", stop); guide.classList.remove("is-jumping"); };
        const end = () => { if (Math.abs(at()) > 3) go("instant"); stop(); };
        addEventListener("scrollend", end); addEventListener("wheel", stop, { passive: true }); addEventListener("touchstart", stop, { passive: true }); setTimeout(() => guide.classList.contains("is-jumping") && end(), 2500);
      });
      const h = $("h3", s); if (h && push) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      return true;
    };
    document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a && goTo(a.hash, true)) e.preventDefault(); });
    addEventListener("hashchange", () => goTo(location.hash)); if (location.hash) goTo(location.hash);
    /* On the phone the highlighted column comes second, so it is seen without a swipe */
    const cols = () => $$("table[data-first]", guide).forEach((t) => {
      const n = +t.dataset.first; if (phone.matches === (t.dataset.moved === "1")) return; t.dataset.moved = phone.matches ? "1" : "";
      [...t.rows].forEach((r) => { if (phone.matches) r.insertBefore(r.cells[n], r.cells[1]); else r.insertBefore(r.cells[1], r.cells[n].nextSibling); });
    });
    cols(); phone.addEventListener("change", cols);
  }

  /* 9. Forms: checked here, same words as the homepage. NOT CONNECTED YET: nothing is sent until SEND is true. */
  const SEND = false, CAL = "https://calendly.com/the_versatile_club/30min";
  const FREE = /@(gmail|googlemail|yahoo|ymail|rocketmail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|rediffmail|tutanota|fastmail|hey)\.[a-z.]+$/i;
  const wrong = (f) => {
    const v = f.value.trim();
    if (f.type === "email") return !v ? "Enter your work email." : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "That email looks incomplete. Check it and try again." : FREE.test(v) ? "Please use your company email address." : "";
    return f.required && !v ? (f.name === "name" ? "Enter your name." : "Fill in this field.") : "";
  };
  $$("form[data-lead-form]").forEach((form) => {
    const err = document.createElement("p"), fields = $$("input:not([type=hidden]), select, textarea", form);
    err.className = "err"; err.id = "err-" + ++uid; err.setAttribute("role", "alert"); form.append(err); form.noValidate = true;
    fields.forEach((f) => f.setAttribute("aria-describedby", err.id));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const bad = fields.filter((f) => { const m = wrong(f); f.setAttribute("aria-invalid", String(!!m)); return m; });
      err.textContent = bad[0] ? wrong(bad[0]) : "";
      if (bad[0]) return bad[0].focus();
      let ok = false;
      if (SEND) {
        const d = Object.fromEntries(new FormData(form)); Object.assign(d, { formType: form.dataset.formType, source: form.dataset.source, pageUrl: location.origin + location.pathname });
        try { const r = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }); ok = r.ok; } catch { /* shown below */ }
      }
      if (!ok) err.innerHTML = `That did not send. Please try again, or <a href="${CAL}">book a call instead</a>.`;
    });
    form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true" && !wrong(e.target)) { e.target.setAttribute("aria-invalid", "false"); err.textContent = ""; } });
  });
})();
