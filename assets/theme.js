// Light/dark toggle shared by every page. Remembers the choice per browser.
(function () {
  var root = document.documentElement;
  try { var saved = localStorage.getItem("theme"); if (saved) root.dataset.theme = saved; } catch (e) {}
  function current() {
    if (root.dataset.theme) return root.dataset.theme;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.querySelector(".theme-btn");
    if (!btn) return;
    var label = function () {
      var d = current() === "dark";
      if (btn.classList.contains("icon")) { btn.textContent = d ? "\u2600" : "\u263E"; btn.setAttribute("aria-label", d ? "Switch to light mode" : "Switch to dark mode"); }
      else btn.textContent = d ? "light" : "dark";
    };
    label();
    btn.addEventListener("click", function () {
      root.dataset.theme = current() === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      label();
      window.dispatchEvent(new Event("themechange"));
    });
    var nav = document.querySelector(".nav");
    if (nav) { var f = function () { nav.classList.toggle("scrolled", scrollY > 8); }; addEventListener("scroll", f, { passive: true }); f(); }
  });
})();

// Read a CSS custom property (used by canvases so they follow the theme).
window.cssVar = function (name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
};
