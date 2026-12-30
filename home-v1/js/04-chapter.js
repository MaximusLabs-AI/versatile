// 04 Second fold · variant B "Expanding stage" (Multiplier-style scroll set piece).
// Desktop: the section pins for ~3.2 screens of scroll. One scrubbed timeline:
//   1. the frame grows from a rounded card under the headline to full bleed (clip-path), the headline steps back;
//   2. state 1 (ink): statement rises, the six month bars shrink away and "5 days" lands;
//   3. state 2 wipes up from the bottom over state 1 (photo settles 1.12 -> 1), statement rises, ticks draw one by one;
//   4. state 3 wipes up the same way, the entity card lands.
// Three bars at top-right fill with progress. Mobile and reduced motion: stacked cards, everything visible.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-cb");
  if (!root) return;
  const VC = window.VC || {};
  if (!window.gsap || !window.ScrollTrigger || VC.reduced) { root.classList.add("is-static"); return; }

  const frame = root.querySelector(".s-cb__frame");
  const title = root.querySelector(".s-cb__title");
  const states = [...root.querySelectorAll(".s-cb__state")];
  const bars = [...root.querySelectorAll(".s-cb__steps b")];
  const q = (el, s) => el.querySelectorAll(s);

  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: root, start: "top top", end: "+=320%", pin: true, scrub: 1, anticipatePin: 1 },
    });

    // 1 · grow to full bleed
    tl.fromTo(frame, { "--ct": "38%", "--cx": "12%", "--cb": "6%", "--cr": "36px" },
      { "--ct": "0%", "--cx": "0%", "--cb": "0%", "--cr": "0px", duration: 1.2, ease: "power2.inOut" }, 0)
      .to(title, { y: -40, opacity: 0, duration: 0.8, ease: "power1.in" }, 0.2);

    // a state's statement + card rise in
    const enter = (st, at) => {
      tl.fromTo(q(st, ".s-cb__kicker, .s-cb__line, .s-cb__body"), { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: "power2.out" }, at)
        .fromTo(st.querySelector(".s-cb__card"), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power2.out" }, at + 0.12);
    };
    // a later state wipes up over the previous one
    const wipe = (st, at) => {
      tl.fromTo(st, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power2.inOut" }, at);
      const bg = st.querySelector(".s-cb__bg");
      if (bg) tl.fromTo(bg, { scale: 1.12 }, { scale: 1, duration: 1.3, ease: "power2.out" }, at);
      tl.to(states[states.indexOf(st) - 1], { y: -60, duration: 0.9, ease: "power2.inOut" }, at);
    };

    // 2 · state 1 (the reeded-glass backdrop settles and drifts slowly while this state is on screen)
    const glass = root.querySelector(".s-cb__bg--glass");
    if (glass) tl.fromTo(glass, { scale: 1.14, xPercent: 2 }, { scale: 1.06, xPercent: -1.5, duration: 3, ease: "none" }, 0); // stays >= 1.06 so its edges never show
    enter(states[0], 0.35); // state 1 rises in while the frame is still growing, so the card is never empty
    tl.to(q(states[0], ".s-cb__months i"), { scaleX: 0.04, duration: 0.6, stagger: 0.06, ease: "power2.in" }, 1.6)
      .to(q(states[0], ".s-cb__months li"), { opacity: 0.35, duration: 0.4, stagger: 0.06 }, 1.8)
      .fromTo(q(states[0], ".s-cb__ours"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, 2.3)
      // the emptied month rows give way to the Versatile Club wordmark in the same space
      .to(q(states[0], ".s-cb__months"), { opacity: 0, duration: 0.3 }, 2.35)
      .fromTo(q(states[0], ".s-cb__brand"), { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.6)" }, 2.45)
      .fromTo(bars[0], { scaleX: 0 }, { scaleX: 1, duration: 1.8 }, 0.9);

    // countdown: 180 -> 5 days while the month bars shrink, landing exactly as "5 days" pops in the card
    const num = root.querySelector(".s-cb__num");
    if (num) {
      const c = { v: 180 }; num.textContent = "180";
      tl.fromTo(q(states[0], ".s-cb__count"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.5)
        .to(c, { v: 5, duration: 1.4, ease: "power2.inOut", onUpdate: () => { num.textContent = Math.round(c.v); } }, 1.0);
    }

    // 3 · state 2
    wipe(states[1], 3.0);
    enter(states[1], 3.5);
    tl.fromTo(q(states[1], ".s-cb__filings svg"), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.25, stagger: 0.2, ease: "back.out(2.5)" }, 4.0)
      .fromTo(bars[1], { scaleX: 0 }, { scaleX: 1, duration: 1.6 }, 3.0);

    // 4 · state 3
    wipe(states[2], 5.2);
    enter(states[2], 5.7);
    tl.fromTo(bars[2], { scaleX: 0 }, { scaleX: 1, duration: 1.4 }, 5.2)
      .to({}, { duration: 0.6 }); // short hold at the end before the pin releases

    return () => tl.scrollTrigger && tl.scrollTrigger.kill();
  });
});
