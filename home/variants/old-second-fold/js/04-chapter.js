// 04 Scroll chapter — pin the section and scrub the track sideways. No rail: as the track moves, panels that
// aren't centred dim to ~35% and the centred one brightens (scrubbed with the scroll). Each panel's UI plays as it centres.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-chapter");
  if (!root || !window.gsap) return;
  const VC = window.VC || {};
  const M = VC.motion || { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  const DIM = 0.35;
  const pin = root.querySelector(".s-chapter__pin");
  const track = root.querySelector(".s-chapter__track");
  const panels = [...root.querySelectorAll(".s-chapter__panel")];
  const n = panels.length;

  /* ---------- Panel UI stories (each returns a paused timeline; shared motion tokens) ---------- */
  function entityStory(panel) {
    const rows = panel.querySelectorAll(".s-chapter__months li");
    const ours = panel.querySelector(".s-chapter__ours");
    const tl = gsap.timeline({ paused: true, defaults: { duration: M.dur, ease: M.ease } });
    tl.from(rows, { autoAlpha: 0, x: -14, stagger: M.stagger })
      .from(ours, { autoAlpha: 0, y: 10 }, "+=" + M.stagger);
    return tl;
  }
  function filingsStory(panel) {
    const card = panel.querySelector(".s-chapter__filings");
    const items = panel.querySelectorAll(".s-chapter__filings li");
    const tl = gsap.timeline({ paused: true, defaults: { duration: M.dur, ease: M.ease } });
    tl.from(card, { autoAlpha: 0, y: 30 });
    items.forEach((li, i) => {
      const ring = li.querySelector(".ring"), done = li.querySelector("b");
      const at = M.dur + i * M.stagger * 2.5;
      tl.set(done, { autoAlpha: 0 }, 0)
        .set(ring, { autoAlpha: 1 }, 0)
        .call(() => ring.classList.add("is-spin"), null, 0)
        .to(ring, { autoAlpha: 0, duration: M.dur / 3 }, at)
        .fromTo(done, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, immediateRender: false }, at + 0.05);
    });
    return tl;
  }
  function entityCardStory(panel) {
    const card = panel.querySelector(".s-chapter__entity");
    return gsap.timeline({ paused: true }).from(card, { autoAlpha: 0, y: 24, duration: M.dur, ease: M.ease });
  }
  const builders = [entityStory, filingsStory, entityCardStory];
  const stories = panels.map((p, i) => (builders[i] ? builders[i](p) : null));

  if (VC.reduced) stories.forEach((tl) => tl && tl.progress(1));

  // Focus f runs 0 → n-1 with the (smoothed) track progress; each panel's opacity eases from 1 at focus to DIM one panel away.
  const setters = panels.map((p) => gsap.quickSetter(p, "opacity"));
  const light = (progress) => {
    const f = progress * (n - 1);
    panels.forEach((_, i) => {
      const d = Math.min(1, Math.abs(f - i));
      const e = d * d * (3 - 2 * d); // smoothstep, so the hand-over feels soft
      setters[i](1 - (1 - DIM) * e);
    });
  };

  const mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const slide = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      onUpdate() { light(this.progress()); },
      scrollTrigger: {
        trigger: root,
        pin: pin,
        start: "top top",
        end: () => "+=" + Math.max(distance(), window.innerHeight * n),
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });
    light(slide.progress());

    if (!VC.reduced) {
      // Panel 1 is already in view when the section arrives.
      ScrollTrigger.create({ trigger: root, start: "top 55%", onEnter: () => stories[0] && stories[0].play(),
        onLeaveBack: () => stories[0] && stories[0].pause(0) });
      panels.slice(1).forEach((panel, k) => {
        const tl = stories[k + 1];
        if (!tl) return;
        ScrollTrigger.create({
          trigger: panel, containerAnimation: slide, start: "left 72%",
          onEnter: () => tl.restart(), onLeaveBack: () => tl.pause(0),
        });
      });
    }
    return () => {
      gsap.set(panels, { clearProps: "opacity" });
      stories.forEach((tl) => tl && !VC.reduced && tl.pause(0));
    };
  });

  mm.add("(max-width: 899px)", () => {
    gsap.set(panels, { clearProps: "opacity" });
    if (VC.reduced) return;
    panels.forEach((panel, i) => stories[i] && VC.onView(panel, () => stories[i].play(), "0px 0px -25% 0px"));
  });
});
