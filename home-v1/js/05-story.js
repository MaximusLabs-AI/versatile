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
  const chip = root.querySelector(".s-story__chip");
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
      trigger: root,
      pin: pin,
      start: "top top",
      end: () => "+=" + window.innerHeight * n,
      scrub: VC.reduced ? true : 0.6,
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (self) => setActive(Math.min(n - 1, Math.floor(self.progress * n))),
    });

    if (VC.reduced) finish();
    else if (story) ScrollTrigger.create({ trigger: root, start: "top 55%", onEnter: () => story.restart(), onLeaveBack: () => story.pause(0) });

    return () => { if (chipWrap) gsap.set(chipWrap, { clearProps: "opacity,visibility,transform" }); };
  });

  mm.add("(max-width: 899px)", () => {
    if (chipWrap && firstInline && chipWrap.parentElement !== firstInline) firstInline.appendChild(chipWrap);
    tags.forEach((t) => { const slot = steps[+t.dataset.step] && steps[+t.dataset.step].querySelector(".s-story__inline"); if (slot) slot.appendChild(t); });
    steps.forEach((s) => s.classList.add("is-active"));
    if (VC.reduced) return finish();
    if (story) { story.pause(0); VC.onView(firstInline || chip, () => story.restart(), "0px 0px -20% 0px"); }
    return () => steps.forEach((s, i) => s.classList.toggle("is-active", i === 0));
  });
});
