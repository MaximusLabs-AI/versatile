// 11 FAQ — accordion, one item open at a time. Height animates in CSS (grid rows 0fr -> 1fr).
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector(".s-faq");
  if (!root) return;
  const items = [...root.querySelectorAll(".s-faq__item")];
  const set = (item, open) => {
    const btn = item.querySelector(".s-faq__btn");
    const panel = item.querySelector(".s-faq__panel");
    item.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    panel.toggleAttribute("inert", !open);
  };
  items.forEach((item) => {
    item.querySelector(".s-faq__btn").addEventListener("click", () => {
      const open = !item.classList.contains("is-open");
      items.forEach((other) => other !== item && set(other, false));
      set(item, open);
    });
  });
});
