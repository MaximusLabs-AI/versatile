// 06 · Hover-story bento. Every card runs the same kind of story with the shared VC.motion tokens:
// a status flip every `step` seconds, then a hold, then a soft reset. The loop plays while the
// card is in view and restarts on hover. Markup ships in the end state (used for reduced motion / no JS).
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-bento");
  if (!root || !window.gsap || window.VC && VC.reduced) return;

  const M = (window.VC && VC.motion) || { ease: "power3.out", dur: 0.5, stagger: 0.12, hold: 1.6, loop: 4.8 };
  const step = M.dur + M.stagger; // gap between two story beats, identical on every card
  const T0 = 0.3;                 // first beat

  // Status cell: clock "Pending" -> green tick "Paid/Signed/Filed"
  const flip = (tl, row, at) => {
    const wait = row.querySelector(".s-bento__st-wait");
    const done = row.querySelector(".s-bento__st-done");
    tl.fromTo(wait, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -6, duration: M.dur, ease: M.ease }, at)
      .fromTo(done, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: M.dur, ease: M.ease }, at);
  };
  const unflip = (tl, rows, at) => {
    tl.to(rows.map((r) => r.querySelector(".s-bento__st-done")), { autoAlpha: 0, y: 0, duration: M.dur, ease: M.ease }, at)
      .to(rows.map((r) => r.querySelector(".s-bento__st-wait")), { autoAlpha: 1, y: 0, duration: M.dur, ease: M.ease }, at);
  };

  const stories = {
    payroll(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const btn = card.querySelector(".s-bento__run");
      tl.fromTo(btn, { scale: 1 }, { scale: 0.94, duration: M.dur / 2, ease: "power2.out", yoyo: true, repeat: 1 }, T0 - 0.2);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      return () => unflip(tl, rows, tl.duration() + M.hold);
    },
    contract(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const bars = [...card.querySelectorAll(".s-bento__step-bar b")];
      const dots = [...card.querySelectorAll(".s-bento__step-dot")];
      const sig = card.querySelector(".s-bento__sig path");
      const len = sig.getTotalLength();
      gsap.set(sig, { strokeDasharray: len });
      // start: Drafted done, Sent + Signed empty, dot on Drafted
      tl.set(bars[0], { scaleX: 1 }, 0).set([bars[1], bars[2]], { scaleX: 0 }, 0)
        .set(dots, { autoAlpha: 0 }, 0).set(dots[0], { autoAlpha: 1 }, 0)
        .set(sig, { strokeDashoffset: len }, 0);
      tl.to(bars[1], { scaleX: 1, duration: M.dur, ease: M.ease }, T0)
        .to(dots[0], { autoAlpha: 0, duration: M.dur / 2 }, T0).to(dots[1], { autoAlpha: 1, duration: M.dur / 2 }, T0 + M.dur / 2);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      const last = T0 + (rows.length - 1) * step;
      tl.to(bars[2], { scaleX: 1, duration: M.dur, ease: M.ease }, last)
        .to(dots[1], { autoAlpha: 0, duration: M.dur / 2 }, last).to(dots[2], { autoAlpha: 1, duration: M.dur / 2 }, last + M.dur / 2)
        .to(sig, { strokeDashoffset: 0, duration: step * 1.6, ease: "power1.inOut" }, last);
      return () => {
        const at = tl.duration() + M.hold;
        unflip(tl, rows, at);
        tl.to([bars[1], bars[2]], { scaleX: 0, duration: M.dur, ease: M.ease }, at)
          .to(sig, { strokeDashoffset: len, duration: M.dur, ease: M.ease }, at)
          .to(dots, { autoAlpha: 0, duration: M.dur / 2 }, at).to(dots[0], { autoAlpha: 1, duration: M.dur / 2 }, at + M.dur / 2);
      };
    },
    filings(card, tl) {
      const rows = [...card.querySelectorAll(".s-bento__row-i")];
      const bar = card.querySelector(".s-bento__bar i");
      const n = card.querySelector(".s-bento__count-n");
      const total = 12, c = { v: 0 };
      const span = (rows.length - 1) * step + M.dur;
      tl.set(c, { v: 0 }, 0).set(bar, { scaleX: 0 }, 0)
        .to(bar, { scaleX: 1, duration: span, ease: "power1.inOut" }, T0)
        .to(c, { v: total, duration: span, ease: "power1.inOut", onUpdate: () => { n.textContent = Math.round(c.v); } }, T0);
      rows.forEach((r, i) => flip(tl, r, T0 + i * step));
      return () => {
        const at = tl.duration() + M.hold;
        unflip(tl, rows, at);
        tl.to(bar, { scaleX: 0, duration: M.dur, ease: M.ease }, at)
          .to(c, { v: 0, duration: M.dur, ease: M.ease, onUpdate: () => { n.textContent = Math.round(c.v); } }, at);
      };
    },
    leave(card, tl) {
      const opts = [...card.querySelectorAll(".s-bento__opt")];
      opts.forEach((o) => o.classList.remove("is-open"));
      const parts = (o) => ({
        bg: o.querySelector(".s-bento__opt-bg"), ic: o.querySelector(".s-bento__opt-ic"),
        plus: o.querySelector(".s-bento__tog-plus"), minus: o.querySelector(".s-bento__tog-minus"),
      });
      const set = (o, on, at) => {
        const p = parts(o);
        tl.to(p.bg, { autoAlpha: on ? 1 : 0, duration: M.dur, ease: M.ease }, at)
          .to(p.ic, { backgroundColor: on ? "#FFFFFF" : "#F4F0EA", duration: M.dur, ease: M.ease }, at)
          .to(p.plus, { autoAlpha: on ? 0 : 1, rotate: on ? 90 : 0, duration: M.dur, ease: M.ease }, at)
          .to(p.minus, { autoAlpha: on ? 1 : 0, rotate: on ? 0 : -90, duration: M.dur, ease: M.ease }, at);
      };
      opts.forEach((o) => { const p = parts(o); tl.set(p.bg, { autoAlpha: 0 }, 0).set(p.minus, { autoAlpha: 0, rotate: -90 }, 0).set(p.plus, { autoAlpha: 1, rotate: 0 }, 0).set(p.ic, { backgroundColor: "#F4F0EA" }, 0); });
      // each row stays open for two beats so it can be read
      opts.forEach((o, i) => {
        const at = T0 + i * step * 2;
        if (i) set(opts[i - 1], false, at);
        set(o, true, at);
      });
      return () => set(opts[opts.length - 1], false, tl.duration() + M.hold);
    },
  };

  root.querySelectorAll(".s-bento__card[data-story]").forEach((card) => {
    const build = stories[card.dataset.story];
    if (!build) return;
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    const addReset = build(card, tl);
    addReset();
    if (tl.duration() < M.loop) tl.to({}, { duration: M.loop - tl.duration() });
    tl.progress(1).progress(0); // render the start state now

    let inView = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => entries.forEach((en) => {
        inView = en.isIntersecting;
        inView ? tl.play() : tl.pause();
      }), { threshold: 0.35 }).observe(card);
    } else tl.play();
    card.addEventListener("mouseenter", () => tl.restart());
  });
});
