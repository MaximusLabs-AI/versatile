/* EOR vs entity in India. Everything reads and shows its finished picture without this file.
   Figures and answers live in page.html: data-route on each answer, data-v on each cost in the table.
   Timings are here, in one place: */
(() => {
  const DEMO = 1200, CHECK = 0.93;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width: 900px)");
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

  /* A scene with its own motion arrives like every other block: 32px (phone 16px) and a fade, once.
     One that is already passed, by a jump or the End key, is simply shown. */
  let queue = [], idle = 0;
  const show = (it, move) => {
    const small = phone.matches; it.el.classList.remove("ev-wait");
    if (move) {
      it.el.animate([{ opacity: 0 }, {}], { duration: small ? 600 : 800, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
      it.el.animate([{ translate: `0 ${small ? 16 : 32}px` }, { translate: "0 0" }], { duration: small ? 600 : 900, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
    }
    it.then?.(move);
  };
  const look = (e, rest) => {
    if (!rest) { clearTimeout(idle); idle = setTimeout(() => look(null, true), 700); }      /* at rest: nothing on screen stays hidden */
    queue = queue.filter((it) => {
      const r = it.el.getBoundingClientRect(), h = innerHeight;
      if (!r.height) return true;
      if (r.bottom <= 0 || (r.top < 0 && r.height < h)) { show(it, false); return false; }
      if (rest ? r.top >= h : Math.min(r.bottom, h * CHECK) - Math.max(r.top, 0) < Math.min(r.height * 0.35, 140)) return true;
      show(it, true); return false;
    });
  };
  const arrive = (els, then) => els.forEach((el, i) => {
    const it = { el, then: i ? null : then };
    if (still.matches || !el.animate) return;
    if (el.getBoundingClientRect().top < innerHeight) return it.then?.(true);
    el.classList.add("ev-wait"); queue.push(it);
  });
  const all = () => { queue.forEach((it) => show(it, false)); queue = []; };
  addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); addEventListener("beforeprint", all); still.addEventListener("change", all);
  document.addEventListener("focusin", (e) => { queue = queue.filter((it) => !it.el.contains(e.target) || show(it, false)); });

  /* First screen, with the row of people (ev-people) */
  const people = $$(".ev-people > div");
  if (people.length && !still.matches) {
    const fill = (box) => { const man = $(".ev-man", box); man.classList.remove("is-pale"); man.classList.add("is-in"); };
    if (phone.matches) people.forEach((box) => { if (box.getBoundingClientRect().top > innerHeight) $(".ev-man", box).classList.add("is-pale"); arrive([box], () => fill(box)); });
    else people.forEach(fill);
  }

  /* Four questions (ev-decide), with three route panels (ev-decide__routes) */
  const box = $(".ev-decide");
  if (box) {
    const qs = $$(".ev-q", box), opts = $$(".ev-opt", box), routes = $$(".ev-route", box), say = $(".ev-decide__say"), scene = $(".ev-decide__routes", box);
    const input = (o) => $("input", o), fits = (o) => input(o).dataset.route.split(" ").filter(Boolean), yes = opts.at(-1);
    let last = opts[0], open = 0, extra = null, timer = 0;
    const shown = () => (input(yes).checked ? yes : last);
    const draw = (speak) => {
      const on = shown(), fit = fits(on);
      opts.forEach((o) => o.classList.toggle("is-on", o === on));
      qs.forEach((q) => { const c = $(":checked", q); $(".ev-q__a", q).textContent = c ? $("b", c.parentElement).textContent : ""; });
      routes.forEach((r) => {
        const f = fit.includes(r.dataset.route), was = r.className;
        r.classList.toggle("is-wide", f && fit.length === 1); r.classList.toggle("is-half", f && fit.length > 1);
        r.classList.toggle("is-fit", f); r.classList.toggle("is-open", f || r === extra); r.style.setProperty("--at-q", (open + 1) * 10 + 1);
        const old = was.replace(/ ?is-new/, ""); r.classList.remove("is-new");
        if (old !== r.className) { void r.offsetWidth; r.classList.add("is-new"); }
        $(".ev-route__b", r).setAttribute("aria-expanded", String(r === extra));
      });
      if (speak) say.textContent = routes.filter((r) => r.classList.contains("is-fit")).map((r) => $("h3", r).textContent).join(", ");
    };
    const pick = (o, speak) => { input(o).checked = true; if (o.closest(".ev-q") !== qs[3]) last = o; extra = null; box.classList.add("did-pick"); draw(speak); };
    const stop = () => { if (!timer) return; clearTimeout(timer); timer = 0; pick(opts[0]); };
    ["pointerdown", "keydown", "focusin"].forEach((ev) => box.addEventListener(ev, stop, true));
    box.addEventListener("change", (e) => pick(e.target.closest(".ev-opt"), true));
    box.addEventListener("click", (e) => { const o = e.target.matches(".ev-opt input") && e.target.closest(".ev-opt"); if (o && o !== shown()) pick(o, true); });   /* an answer chosen earlier sends no "change" */
    routes.forEach((r) => $(".ev-route__b", r).addEventListener("click", () => { extra = extra === r ? null : r; box.classList.add("did-pick"); draw();
      if (extra === r && !still.matches) [$(".ev-route__p", r), ...$(".ev-route__t", r).children].forEach((el, i) => el.animate([{ opacity: 0, translate: "0 12px" }, { translate: "0 0" }], { duration: 240, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "backwards", delay: i * 60 }));
    }));
    $(".ev-decide__q", box).addEventListener("opened", (e) => { if (e.detail.index < 0) return; open = e.detail.index; if (e.detail.user) box.classList.add("did-pick"); draw(); });
    const demo = (move) => {                                /* headcount steps through its three answers, then rests on the first */
      if (!move || phone.matches || opts.some((o, i) => i && input(o).checked) || box.contains(document.activeElement)) return;
      const next = (i) => { timer = setTimeout(() => { pick(opts[i]); if (i) next((i + 1) % 3); else timer = 0; }, DEMO); };
      next(1);
    };
    draw(); arrive(phone.matches ? routes : [scene], demo);
  }

  /* Cost lines (ev-chart), then yearly cost (ev-yearly) and setup cost (ev-setup) */
  const chart = $(".ev-chart"), table = $(".ev-costs");
  if (chart && table) {
    const rows = $$("tbody tr", table), dots = $$(".ev-dot", chart), men = $$(".ev-chart__m58 i", chart), now = $(".ev-now"), lines = $$("dl > div", now), pills = $$(".ev-sizes input");
    const choose = (i) => {
      const row = rows[i], n = +$("input", row).value, cost = $$("td", row).map((c) => +c.dataset.v), low = Math.min(...cost);
      $("input", row).checked = true; pills[i].checked = true;
      rows.forEach((r, k) => r.classList.toggle("is-on", k === i));
      chart.style.setProperty("--n", n); dots.forEach((d, k) => d.style.setProperty("--v", cost[k])); men.forEach((m, k) => m.classList.toggle("is-lit", k < n));
      $("p", now).textContent = `${n} people`;
      lines.forEach((l, k) => { $("dd", l).textContent = $$("td", row)[k].textContent; l.classList.toggle("is-low", cost[k] === low); });
      again(now, "did-pick");
    };
    rows.forEach((r, i) => { $("input", r).addEventListener("change", () => choose(i)); r.addEventListener("click", (e) => { if (!e.target.closest("label") && !r.classList.contains("is-on")) choose(i); }); });
    pills.forEach((p, i) => p.addEventListener("change", () => choose(i)));
    arrive(phone.matches ? [...chart.children] : [chart]);
  }

  /* Proof: three figures (ev-nums), reviews (says), case studies (ev-work). The row swipes by touch; this adds dragging with a mouse */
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

  /* Questions. On a computer the open answer sits in the panel on the left, under its own question, and one is always open */
  const faq = $("#faq"), cta = $(".faq__cta", faq), longer = $(".longer", faq);
  if (faq) {
    $$(".qa", faq).forEach((qa) => { const p = document.createElement("p"); p.className = "faq__own"; p.setAttribute("aria-hidden", "true"); p.textContent = $("[data-head]", qa).textContent; $(".fold > div", qa).prepend(p); });
    faq.addEventListener("click", (e) => { if (!phone.matches && e.target.closest(".qa.is-open .hb")) { e.preventDefault(); e.stopPropagation(); } }, true);
    if (cta && longer) faq.append(cta, longer);             /* the keyboard meets the buttons after the questions, as drawn */
  }
})();
