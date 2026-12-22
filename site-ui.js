const themeToggle = document.getElementById("themeToggle");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("teaTalkTheme", theme);
  if (!themeToggle) return;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  themeToggle.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
  themeToggle.querySelector(".theme-icon").textContent = isDark ? "☀" : "☾";
}

if (themeToggle) {
  applyTheme(document.documentElement.dataset.theme || "light");
  themeToggle.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
}

const splash = document.getElementById("siteSplash");
const loader = document.getElementById("pageLoader");
let loaderTimeout;

function hidePageLoader() {
  loader.hidden = true;
  clearTimeout(loaderTimeout);
}

function showPageLoader() {
  loader.hidden = false;
  clearTimeout(loaderTimeout);
  loaderTimeout = setTimeout(hidePageLoader, 5000);
}

if (splash && document.documentElement.classList.contains("splash-active")) {
  setTimeout(() => {
    splash.classList.add("is-leaving");
    setTimeout(() => {
      splash.remove();
      document.documentElement.classList.remove("splash-active");
      if (document.readyState !== "complete") showPageLoader();
    }, 450);
  }, 2000);
} else if (splash) {
  splash.remove();
}

if (loader) {
  if (document.readyState === "complete") {
    hidePageLoader();
  } else {
    if (!document.documentElement.classList.contains("splash-active")) showPageLoader();
    window.addEventListener("load", hidePageLoader, { once: true });
    window.addEventListener("pageshow", hidePageLoader);
  }
}

document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!(event.target instanceof Element)) return;

  const link = event.target.closest("a[href]");
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;

  const destination = new URL(link.href, window.location.href);
  if (destination.origin !== window.location.origin) return;
  if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;

  showPageLoader();
});
