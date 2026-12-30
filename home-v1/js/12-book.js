// 12 Book a call — on view: card rises in, photo settles from a slight zoom, the call card fades up,
// and the four ticks draw in one after another (VC.motion). Form submit is intercepted (backend not decided yet).
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-book");
  if (!root) return;

  const M = (window.VC && VC.motion) || { ease: "power3.out", dur: 0.5, stagger: 0.12 };
  if (window.gsap && window.VC && !VC.reduced) {
    root.classList.add("js-anim");
    const card = root.querySelector(".s-book__card");
    const img = root.querySelector(".s-book__img");
    const call = root.querySelector(".s-book__call");
    const ticks = root.querySelectorAll(".s-book__list .s-book__tick path");
    VC.onView(card, () => {
      gsap.timeline({ defaults: { ease: M.ease } })
        .to(card, { opacity: 1, y: 0, duration: M.dur * 1.6 })
        .to(img, { scale: 1, duration: M.dur * 3 }, 0)
        .to(call, { opacity: 1, y: 0, duration: M.dur }, M.dur)
        .to(ticks, { strokeDashoffset: 0, duration: M.dur, stagger: M.stagger }, M.dur * 1.2);
    });
  }

  const form = root.querySelector(".s-book__form");
  const thanks = root.querySelector(".s-book__thanks");
  const error = root.querySelector(".s-book__error");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = [...form.querySelectorAll(".s-book__input")];
    let firstBad = null;
    fields.forEach((f) => {
      const ok = f.checkValidity();
      f.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !firstBad) firstBad = f;
    });
    if (firstBad) {
      error.textContent = firstBad.type === "email" ? "Please enter a valid work email." : "Please select your country.";
      error.hidden = false;
      firstBad.focus();
      return;
    }
    error.hidden = true;
    // TODO: send to the chosen backend once decided. Nothing is submitted for now.
    form.hidden = true;
    thanks.hidden = false;
    thanks.classList.add("is-in");
    thanks.setAttribute("tabindex", "-1");
    thanks.focus({ preventScroll: true });
  });
  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true" && e.target.checkValidity()) e.target.setAttribute("aria-invalid", "false");
  });
});
