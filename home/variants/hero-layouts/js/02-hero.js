// 02 Hero · Multiplier-style centred stack over a looping film.
// Plays the CSS intro (is-intro -> is-ready), then starts the video. The video loops while it is on screen and
// pauses when it scrolls away or the tab is hidden. Reduced motion: no intro, video stays on its poster.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-hero");
  if (!root) return;
  const video = root.querySelector(".s-hero__video");
  const reduced = window.VC && VC.reduced;

  if (reduced) return;

  root.classList.add("is-intro");
  requestAnimationFrame(() => requestAnimationFrame(() => { root.classList.add("is-ready"); root.classList.remove("is-intro"); }));

  if (!video) return;
  video.muted = true; // required for autoplay
  // hero.mp4 is pre-rendered at 70% speed with motion-interpolated 30fps frames, so it plays at normal rate (no stutter)
  let visible = true;
  const play = () => { if (visible && !document.hidden) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } };
  const pause = () => video.pause();
  setTimeout(play, 500); // start as the frame opens

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; visible ? play() : pause(); }), { threshold: 0.15 }).observe(video);
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
});

// Review only: pick a layout from ?layout= or the switcher bar, and remember it in the URL.
(() => {
  const root = document.querySelector(".s-hero");
  if (!root) return;
  const set = (l) => {
    root.dataset.layout = l;
    root.querySelectorAll(".s-hero__switch button").forEach((b) => b.classList.toggle("is-on", b.dataset.l === l));
    const u = new URL(location.href); u.searchParams.set("layout", l); history.replaceState(null, "", u);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  set(new URLSearchParams(location.search).get("layout") || "tl");
  root.querySelectorAll(".s-hero__switch button").forEach((b) => b.addEventListener("click", () => set(b.dataset.l)));
})();
