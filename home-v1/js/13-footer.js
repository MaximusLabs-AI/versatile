// 13 Footer — the coral dot of the giant wordmark pulses once when it comes into view.
document.addEventListener("DOMContentLoaded", () => {
  const mark = document.querySelector(".s-footer__mark");
  if (!mark || (window.VC && VC.reduced)) return;
  const pulse = () => mark.classList.add("is-pulsing");
  if (window.VC) VC.onView(mark, pulse, "0px 0px -20% 0px"); else pulse();
});
