/* Hiring in India without an entity. Everything reads and shows its finished picture without this file.
   Timings are in page.css beside each scene; this file only says when a scene starts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width: 900px)");

  /* A scene holds its first frame (ne-hold) until its own place on the screen is reached, then runs once (ne-run).
     One that is already passed, by a jump or the End key, is simply shown finished. */
  let queue = [], idle = 0, again = 0, turn = 0;
  const free = (it, run) => { it.els.forEach((el) => { el.classList.remove("ne-hold"); if (run) { el.classList.add("ne-run"); setTimeout(() => el.classList.remove("ne-run"), 5000); } }); };
  const look = (e, rest) => {
    if (!rest) { clearTimeout(idle); idle = setTimeout(() => look(null, true), 700); }
    const h = innerHeight, now = performance.now();
    queue = queue.filter((it) => {
      const r = it.at.getBoundingClientRect();
      if (!r.width) return true;
      if (r.bottom <= 0) { free(it); return false; }
      if (r.top > h * (rest ? Math.max(it.line, .65) : it.line)) return true;
      if (it.wait?.()) { clearTimeout(again); again = setTimeout(look, 100); return true; }
      if (it.gap) { const start = Math.max(now + 300, turn + it.gap); turn = start; it.els[0].style.setProperty("--d", `${Math.round(start - now)}ms`); }
      free(it, true); return false;
    });
  };
  const scene = (els, line, more = {}) => {
    els = els.filter(Boolean); if (!els.length || still.matches) return;
    els.forEach((el) => el.classList.add("ne-hold")); queue.push({ els, at: els[0], line, ...more });
  };
  const all = () => { queue.forEach((it) => free(it)); queue = []; };
  addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); addEventListener("load", look); addEventListener("beforeprint", all); still.addEventListener("change", all);

  /* First screen, with four lines that stop (ne-lanes). On the phone each line starts when it is seen */
  if (phone.matches) $$(".ne-lanes li").forEach((li) => scene([li], .85)); else scene([$(".ne-lanes")], 1);

  /* Four questions (ne-decide), with one result panel (ne-decide__result). Only the first two change the result */
  const box = $(".ne-decide");
  if (box) {
    const panel = $(".ne-decide__result", box), lead = $(".ne-decide__lead", box), side = $(".ne-decide__side", box), say = $(".ne-decide__say");
    const card = Object.fromEntries($$(".ne-r", box).map((el) => [el.dataset.r, el]));
    const advice = document.createElement("article"); advice.className = "ne-r ne-r--stop ne-r--say"; advice.append(document.createElement("h3"), document.createElement("p"));
    const SHOW = { job: ["most", "some", "trouble"], piece: ["some", "most", "trouble"], outside: ["advice", "most", "some", "trouble"], inside: ["advice", "some", "trouble"] };
    const chosen = (n) => $(`input[name="ne-${n}"]:checked`, box);
    const draw = (speak) => {
      const yes = chosen("authority"), now = yes.value === "no" ? chosen("work").value : yes.value;
      if (now === panel.dataset.result) return;
      panel.dataset.result = now;
      const words = yes.closest(".ne-opt"); $("h3", advice).textContent = $("b", words).textContent; $("p", advice).textContent = $("small", words).textContent;
      const [first, ...rest] = SHOW[now].map((k) => card[k] || advice);
      lead.replaceChildren(first); side.replaceChildren(...rest);
      Object.values(card).filter((c) => !c.isConnected).forEach((c) => [c, ...$$(".m-wait", c)].forEach((e) => e.classList.remove("m-wait")));   /* a card that waits outside the page must not come back hidden */
      if (!speak) return;
      panel.classList.remove("is-swap"); void panel.offsetWidth; panel.classList.add("is-swap");
      say.textContent = `${$("h3", first).textContent}. ${$("p", first).textContent}`;
    };
    box.addEventListener("change", () => draw(true));
    box.addEventListener("click", (e) => { if (e.target.matches(".ne-opt input")) draw(true); });   /* an answer that is already chosen sends no "change" */
    draw();                                                                                        /* the browser may bring back earlier answers */
  }

  /* What each route allows (ne-compare): the coral line draws, the dark rows follow. On the phone each route has its own */
  const stop = $(".ne-compare__stop"), dark = $$(".ne-compare__dark");
  const card = (c) => $$(".ne-compare thead tr, .ne-compare__y tr").map((r) => r.children[c]);   /* on the phone a route's green rows arrive in order, before its line */
  if (stop && phone.matches) [1, 2, 3].forEach((c) => scene(card(c), .85));
  if (stop && phone.matches) [1, 2, 3].forEach((c) => scene([stop, ...dark].map((r) => r.children[c]), .85));
  else if (stop) scene([stop, ...dark], .8);

  /* The wait before day one (ne-weeks), the main scene: starts when the panel reaches the middle of the screen */
  scene([$(".ne-weeks__play")], .5);

  /* Price bars (ne-price__bar): one after another, each once its own row is there */
  $$(".ne-price__bar").forEach((b) => scene([b], .9, { gap: 120, wait: () => b.closest("tr").classList.contains("m-wait") }));
  look();

  /* Proof: three figures (ne-nums), reviews (says), case studies (ne-cases). The row swipes by touch; this adds dragging with a mouse */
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
