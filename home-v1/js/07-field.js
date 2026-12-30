// 07 · Converging field: tiles drift in from far out to rest around the heading as you scroll (no rotation).
// Once in place, the registration tiles fill with colour one by one, the SIGNED stamp lands, then one tile at a time
// shifts colour while the section is in view (hover shifts it too). Scrolling back resets. Below 900px: a grid.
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

  const mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", () => {
    const CX = 720, CY = 470; // stage centre
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: section, start: "top bottom", end: "center center", scrub: 1 },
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

    // Tiles are in place: run the checks. Scroll back above: reset.
    ScrollTrigger.create({ trigger: section, start: "top 25%", onEnter: () => verify.play(), onLeaveBack: reset });

    // Hold the finished composition for a moment, if the whole stage fits in the viewport.
    if (section.offsetHeight <= window.innerHeight) {
      ScrollTrigger.create({ trigger: section, start: "center center", end: "+=35%", pin: true });
    }
    return reset;
  });

  mm.add("(max-width: 899px)", () => {
    const grid = section.querySelector(".s-field__tiles");
    gsap.from(head, { opacity: 0, y: 20, duration: 0.8, ease: M.ease, scrollTrigger: { trigger: head, start: "top 85%", once: true } });
    gsap.from(tiles, { opacity: 0, y: 20, duration: M.dur, ease: M.ease, stagger: M.stagger / 2,
      scrollTrigger: { trigger: grid, start: "top 85%", once: true } });
    ScrollTrigger.create({ trigger: grid, start: "top 60%", onEnter: () => verify.play(), onLeaveBack: reset });
    return reset;
  });
});
