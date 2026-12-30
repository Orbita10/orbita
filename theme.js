function getT() {
  let t = null;
  try {
    t = localStorage.getItem("orbit-theme");
  } catch (e) {}
  if (!t) {
    const m = document.cookie.match(/(?:^|; )orbit-theme=([^;]+)/);
    if (m) t = m[1];
  }
  return t == "dark" || t == "light" ? t : "auto";
}
function setT(t) {
  try {
    localStorage.setItem("orbit-theme", t);
  } catch (e) {}
  try {
    document.cookie = "orbit-theme=" + t + ";max-age=31536000;path=/;SameSite=Lax";
  } catch (e) {}
}
function applyTheme() {
  const p = getT(),
    r = p == "auto" ? (matchMedia("(prefers-color-scheme:light)").matches ? "light" : "dark") : p;
  document.documentElement.dataset.theme = r;
  let m = document.querySelector("meta[name=theme-color]");
  if (!m) {
    m = document.createElement("meta");
    m.name = "theme-color";
    document.head.appendChild(m);
  }
  m.content = r == "light" ? "#f7f7f5" : "#111a2e";
}
applyTheme();
matchMedia("(prefers-color-scheme:light)").addEventListener("change", applyTheme);
