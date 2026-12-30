// 09 Pricing calculator.
// Fee per month = employees × rate, where rate = $149 for 1–20 employees and $129 (for every employee) from 21.
// 12 × $149 = $1,788. The total rolls to each new value; crossing 20 ↔ 21 flashes coral.
document.addEventListener("DOMContentLoaded", () => {
  const calc = document.querySelector(".s-pricing .pr-calc");
  if (!calc) return;
  const VC = window.VC || {};
  const input = calc.querySelector(".pr-range__input");
  const range = calc.querySelector(".pr-range");
  const countEl = calc.querySelector("[data-count]");
  const nEl = calc.querySelector("[data-n]");
  const rateEl = calc.querySelector("[data-rate]");
  const totalEl = calc.querySelector("[data-total]");
  const LOW = +calc.dataset.rateLow, HIGH = +calc.dataset.rateHigh, LIMIT = +calc.dataset.threshold;
  const min = +input.min, max = +input.max;
  const fmt = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const rateFor = (n) => (n > LIMIT ? HIGH : LOW);

  let shown = +input.value * rateFor(+input.value);
  let lastRate = rateFor(+input.value);
  let tween = null, raf = 0, flashTimer = 0;

  function roll(to) {
    if (VC.reduced) { shown = to; totalEl.textContent = fmt(to); return; }
    if (window.gsap) {
      if (tween) tween.kill();
      const o = { v: shown };
      tween = gsap.to(o, { v: to, duration: 0.6, ease: "power3.out",
        onUpdate: () => { shown = o.v; totalEl.textContent = fmt(o.v); } });
      return;
    }
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now(), d = 600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      shown = from + (to - from) * e; totalEl.textContent = fmt(shown);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function flash() {
    if (VC.reduced) return;
    calc.classList.remove("is-flash");
    void calc.offsetWidth; // restart the keyframe
    calc.classList.add("is-flash");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => calc.classList.remove("is-flash"), 650);
  }

  function update() {
    const n = +input.value, rate = rateFor(n);
    range.style.setProperty("--p", (n - min) / (max - min));
    countEl.textContent = n;
    nEl.textContent = n;
    rateEl.textContent = "$" + rate;
    input.setAttribute("aria-valuetext", `${n} employee${n === 1 ? "" : "s"}, ${fmt(n * rate)} per month`);
    if (rate !== lastRate) { lastRate = rate; flash(); }
    roll(n * rate);
  }

  input.addEventListener("input", update);
  update();
});
