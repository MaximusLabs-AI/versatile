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

  /* 4. Header: menus open on hover or click, Esc closes. Phone sheet locks the page behind it. */
  const nav = $(".nav");
  if (nav) {
    const items = $$(".nav__item", nav), hover = matchMedia("(hover: hover)").matches, menu = $(".nav__menu", nav), sheet = $(".sheet", nav);
    let t;
    const set = (it) => items.forEach((x) => { x.classList.toggle("is-open", x === it); $(".nav__link", x).setAttribute("aria-expanded", String(x === it)); });
    items.forEach((it) => {
      let mouse = false;
      const b = $(".nav__link", it);
      b.addEventListener("click", (e) => set(it.classList.contains("is-open") && !(mouse && e.detail) ? null : it));
      if (hover) {
        it.addEventListener("mouseenter", () => { clearTimeout(t); mouse = true; set(it); });
        it.addEventListener("mouseleave", () => { mouse = false; t = setTimeout(set, 160); });
      }
      it.addEventListener("focusout", (e) => { if (e.relatedTarget && !it.contains(e.relatedTarget) && it.classList.contains("is-open")) set(null); });
    });
    const sheetTo = (on) => { menu.setAttribute("aria-expanded", String(on)); menu.setAttribute("aria-label", on ? "Close menu" : "Open menu"); sheet.hidden = !on; nav.classList.toggle("is-sheet-open", on); document.body.classList.toggle("is-locked", on); };
    menu.addEventListener("click", () => sheetTo(sheet.hidden));
    const ds = $$("details", sheet);
    ds.forEach((d) => d.addEventListener("toggle", () => d.open && ds.forEach((o) => { if (o !== d) o.open = false; })));
    $$("a", sheet).forEach((a) => a.addEventListener("click", () => sheetTo(false)));
    matchMedia("(min-width: 1025px)").addEventListener("change", (m) => m.matches && sheetTo(false));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) set(null); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const o = items.find((x) => x.classList.contains("is-open"));
      if (o) { const had = o.contains(document.activeElement); set(null); if (had) $(".nav__link", o).focus(); }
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
