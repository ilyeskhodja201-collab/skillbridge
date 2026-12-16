/**
 * theme.js - Gestion du thème clair/sombre (MVP)
 */
(function () {
  var KEY = "skillbridge_theme";

  function getTheme() {
    try { return localStorage.getItem(KEY) || "light"; } catch (e) { return "light"; }
  }

  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var dark = t === "dark";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.innerHTML = dark ? '<span aria-hidden="true">☀️</span><span class="theme-label">Mode clair</span>' : '<span aria-hidden="true">🌙</span><span class="theme-label">Mode sombre</span>';
      btn.title = dark ? "Passer en mode clair" : "Passer en mode sombre";
    });
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme") || getTheme();
    applyTheme(current === "dark" ? "light" : "dark");
  }

  // Apply early
  applyTheme(getTheme());

  function ensureButton() {
    var btn = document.querySelector("[data-theme-toggle]");
    if (btn) return btn;
    // Prefer nav-actions or topbar actions
    var host = document.querySelector(".dash-topbar-actions") || document.querySelector(".nav-actions") || document.querySelector(".dash-topbar") || null;
    if (host) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-toggle";
      btn.setAttribute("data-theme-toggle", "true");
      btn.addEventListener("click", toggleTheme);
      host.insertBefore(btn, host.firstChild);
      return btn;
    }
    // Fallback floating
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle-floating";
    btn.setAttribute("data-theme-toggle", "true");
    btn.addEventListener("click", toggleTheme);
    document.body.appendChild(btn);
    return btn;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = ensureButton();
    if (btn && !btn.__themeBound) {
      btn.__themeBound = true;
      btn.addEventListener("click", toggleTheme);
    }
    applyTheme(getTheme());
  });

  window.SkillBridgeTheme = { applyTheme: applyTheme, toggleTheme: toggleTheme };
})();
