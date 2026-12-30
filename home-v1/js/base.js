// Shared helpers for every section. Loaded before section scripts (all deferred, after GSAP).
(function () {
  const VC = (window.VC = window.VC || {});
  VC.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Shared motion tokens (mirror of css --m-*). Every card story uses these values.
  VC.motion = { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // Fill every .img-slot[data-img="IMG-xx"] with its approved photo, if one is in assets/img.
  VC.loadImages = function (root) {
    const map = window.VC_IMAGES || {};
    (root || document).querySelectorAll(".img-slot[data-img]").forEach((el) => {
      const src = map[el.dataset.img.toUpperCase()];
      if (!src) return;
      el.style.setProperty("--img", `url("${src}")`);
      el.classList.add("has-img");
      if (!el.getAttribute("role")) { el.setAttribute("role", "img"); el.setAttribute("aria-label", el.dataset.alt || ""); }
    });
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
})();
