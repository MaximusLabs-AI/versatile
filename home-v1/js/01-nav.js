/* Nav: mega dropdowns (hover on pointer devices, click/Enter everywhere, Esc closes) and the mobile sheet. */
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const setH = () => nav.style.setProperty("--nav-h", nav.querySelector(".nav__inner").offsetHeight + "px");
  setH(); window.addEventListener("resize", setH);

  const items = [...nav.querySelectorAll(".nav__item")];
  const hover = window.matchMedia("(hover: hover)").matches;
  let timer;
  const close = (except) => items.forEach((it) => {
    if (it === except) return;
    it.classList.remove("is-open");
    it.querySelector(".nav__link").setAttribute("aria-expanded", "false");
  });
  const open = (it) => {
    close(it);
    it.classList.add("is-open");
    it.querySelector(".nav__link").setAttribute("aria-expanded", "true");
  };

  items.forEach((it) => {
    const btn = it.querySelector(".nav__link");
    btn.addEventListener("click", () => (it.classList.contains("is-open") ? close() : open(it)));
    if (hover) {
      it.addEventListener("mouseenter", () => { clearTimeout(timer); open(it); });
      it.addEventListener("mouseleave", () => { timer = setTimeout(() => close(), 160); });
    }
    it.addEventListener("focusout", (e) => { if (!it.contains(e.relatedTarget)) it.classList.contains("is-open") && close(); });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openItem = items.find((it) => it.classList.contains("is-open"));
    if (openItem) { close(); openItem.querySelector(".nav__link").focus(); }
    if (menuBtn && menuBtn.getAttribute("aria-expanded") === "true") toggleSheet(false);
  });
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) close(); });

  // Mobile sheet
  const menuBtn = nav.querySelector(".nav__menu");
  const sheet = nav.querySelector(".sheet");
  const toggleSheet = (show) => {
    menuBtn.setAttribute("aria-expanded", String(show));
    menuBtn.setAttribute("aria-label", show ? "Close menu" : "Open menu");
    sheet.hidden = !show;
    nav.classList.toggle("is-sheet-open", show);
    document.body.classList.toggle("is-locked", show);
    if (show) setH();
  };
  if (menuBtn && sheet) {
    menuBtn.addEventListener("click", () => toggleSheet(menuBtn.getAttribute("aria-expanded") !== "true"));
    // one group open at a time
    const groups = [...sheet.querySelectorAll("details")];
    groups.forEach((g) => g.addEventListener("toggle", () => { if (g.open) groups.forEach((o) => o !== g && (o.open = false)); }));
    sheet.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => toggleSheet(false)));
    window.matchMedia("(min-width: 1025px)").addEventListener("change", (m) => m.matches && toggleSheet(false));
  }
})();
