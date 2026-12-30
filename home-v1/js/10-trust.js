// 10 Trust: stars fill left to right and the score counts up on view; shield ticks draw on view;
// Chosen: image + reeded glass (data-variant="blur" in the markup). ?trust=colour shows the solid-colour alternative.
(() => { const s = document.querySelector(".s-trust"); if (s && new URLSearchParams(location.search).get("trust") === "colour") delete s.dataset.variant; })();
// proof slider advances one card every 3s on the shared motion tokens (prev/next, swipe,
// pauses on hover/focus/open detail); '+' opens a card's detail.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-trust");
  if (!root) return;
  const VC = window.VC || {};
  const M = VC.motion || { ease: "power3.out", dur: 0.5 };
  const onView = VC.onView || ((el, fn) => fn());

  /* Rating: stars fill and the number counts up once in view */
  const stars = root.querySelector(".tr-stars");
  const num = root.querySelector(".tr-rating__num");
  if (stars && num && !VC.reduced) {
    const target = parseFloat(num.dataset.score);
    stars.classList.add("is-pending");
    num.textContent = "0.0";
    onView(root.querySelector(".tr-rating"), () => {
      stars.classList.add("is-in");
      void stars.offsetWidth;
      stars.classList.remove("is-pending");
      const t0 = performance.now(), d = 1400;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); // power3.out
        num.textContent = (target * e).toFixed(1);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* Shields: ticks draw in once the certificates come into view */
  const seals = root.querySelector(".tr-seals");
  if (seals && !VC.reduced) {
    seals.classList.add("is-pending");
    onView(seals, () => {
      seals.classList.add("is-in");
      void seals.offsetWidth;
      seals.classList.remove("is-pending");
    });
  }

  /* '+' detail toggles (delegated so cloned slides work too) */
  const slider = root.querySelector(".tr-slider");
  const track = root.querySelector(".tr-track");
  if (!slider || !track) return;
  let openCount = 0;
  const closeAll = () => track.querySelectorAll('.tr-plus[aria-expanded="true"]').forEach((b) => toggle(b, false));
  function toggle(btn, force) {
    const detail = btn.parentElement.querySelector(".tr-detail");
    const open = force !== undefined ? force : btn.getAttribute("aria-expanded") !== "true";
    if ((btn.getAttribute("aria-expanded") === "true") === open) return;
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", btn.getAttribute("aria-label").replace(open ? "Show" : "Hide", open ? "Hide" : "Show"));
    detail.hidden = !open;
    openCount += open ? 1 : -1;
  }
  track.addEventListener("click", (e) => {
    const btn = e.target.closest(".tr-plus");
    if (btn) toggle(btn);
  });
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && openCount) closeAll(); });

  /* Slider: one set of clones fills the trailing space so the loop never shows a gap */
  Array.from(track.children).forEach((li) => {
    const c = li.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    c.querySelectorAll("button").forEach((b) => b.setAttribute("tabindex", "-1"));
    track.appendChild(c);
  });
  if (VC.loadImages) VC.loadImages(track);

  const useGsap = !!window.gsap;
  const DUR = VC.reduced ? 0 : M.dur * 1.4; // one card move: shared ease, a touch longer than a UI change
  const CSS_EASE = getComputedStyle(root).getPropertyValue("--m-ease").trim() || "cubic-bezier(.22, 1, .36, 1)";
  let busy = false;
  const stepSize = () => track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
  function slide(from, to, fn) {
    if (!DUR) { track.style.transform = ""; return fn(); }
    if (useGsap) {
      gsap.fromTo(track, { x: from }, { x: to, duration: DUR, ease: M.ease, onComplete: () => { gsap.set(track, { x: 0 }); fn(); } });
      return;
    }
    track.style.transition = "none";
    track.style.transform = `translate3d(${from}px,0,0)`;
    void track.offsetWidth;
    track.style.transition = `transform ${DUR}s ${CSS_EASE}`;
    track.style.transform = `translate3d(${to}px,0,0)`;
    setTimeout(() => { track.style.transition = "none"; track.style.transform = ""; fn(); }, DUR * 1000 + 40);
  }
  function next() {
    if (busy) return; busy = true; closeAll();
    slide(0, -stepSize(), () => { track.appendChild(track.firstElementChild); busy = false; });
  }
  function prev() {
    if (busy) return; busy = true; closeAll();
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    slide(-stepSize(), 0, () => { busy = false; });
  }
  root.querySelector(".tr-nav__btn--next").addEventListener("click", () => { next(); restart(); });
  root.querySelector(".tr-nav__btn--prev").addEventListener("click", () => { prev(); restart(); });

  /* Swipe on touch */
  let sx = null, sy = 0;
  slider.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  slider.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); restart(); }
  }, { passive: true });

  /* Autoplay every 3s; paused on hover, focus, open detail, offscreen, hidden tab; off with reduced motion */
  let hover = false, focus = false, visible = false, timer = 0;
  const paused = () => hover || focus || !visible || openCount > 0 || document.hidden;
  function restart() {
    clearInterval(timer);
    if (VC.reduced) return;
    timer = setInterval(() => { if (!paused()) next(); }, 3000);
  }
  slider.addEventListener("mouseenter", () => (hover = true));
  slider.addEventListener("mouseleave", () => (hover = false));
  slider.addEventListener("focusin", () => (focus = true));
  slider.addEventListener("focusout", (e) => { if (!slider.contains(e.relatedTarget)) focus = false; });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((en) => en.forEach((x) => (visible = x.isIntersecting)), { threshold: 0.25 }).observe(slider);
  } else visible = true;
  restart();
});
