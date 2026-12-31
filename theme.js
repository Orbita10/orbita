// Color palettes are device preferences, independent of account or guest records.
const PALETTES = {
  "classic": {
    "name": "Classic",
    "light": [
      "#f5f5f5",
      "#161616",
      "#ededed",
      "#ffffff"
    ],
    "dark": [
      "#0d0d0e",
      "#f5f5f5",
      "#131313",
      "#191919"
    ]
  },
  "ocean": {
    "name": "Ocean",
    "light": [
      "#f6f8fb",
      "#ff806b",
      "#111827",
      "#ffffff"
    ],
    "dark": [
      "#0b101b",
      "#ff806b",
      "#111827",
      "#172131"
    ]
  },
  "rose": {
    "name": "E Rose",
    "light": [
      "#faf5f8",
      "#b83e78",
      "#f5edf2",
      "#fffafd"
    ],
    "dark": [
      "#151116",
      "#f098c8",
      "#1b161d",
      "#221c23"
    ]
  },
  "glacier": {
    "name": "Glacier",
    "light": [
      "#f2f7fa",
      "#177b9e",
      "#e8f0f5",
      "#fcfdff"
    ],
    "dark": [
      "#101a21",
      "#78cfe9",
      "#14222a",
      "#1a282f"
    ]
  },
  "forest": {
    "name": "Forest",
    "light": [
      "#f2f6f3",
      "#31734d",
      "#e8efe8",
      "#fcfefb"
    ],
    "dark": [
      "#111a15",
      "#8ad5a4",
      "#152219",
      "#1d2921"
    ]
  },
  "lavender": {
    "name": "Lavender",
    "light": [
      "#f6f4fa",
      "#7957c4",
      "#eee9f5",
      "#fefcff"
    ],
    "dark": [
      "#18151f",
      "#bba7ef",
      "#201b2a",
      "#252030"
    ]
  }
};
function getPalette() {
  let value;
  try { value = localStorage.getItem("orbit-palette"); } catch {}
  if (!value) try { value = document.cookie.match(/(?:^|; )orbit-palette=([^;]+)/)?.[1]; } catch {}
  return Object.hasOwn(PALETTES, value) ? value : "classic";
}
function setPalette(value) {
  if (!Object.hasOwn(PALETTES, value)) return;
  try { localStorage.setItem("orbit-palette", value); } catch {}
  savePreferenceCookie("orbit-palette", value);
}
// Glass is a separate device preference. It never alters profile data.
function getGlass() {
  try { return localStorage.getItem("orbit-glass") === "on"; } catch { return false; }
}
function setGlass(enabled) {
  try { localStorage.setItem("orbit-glass", enabled ? "on" : "off"); } catch {}
  document.documentElement.dataset.glass = enabled ? "on" : "off";
}
function getT() {
  let t = null;
  try {
    t = localStorage.getItem("orbit-theme");
  } catch (e) {}
  if (!t) try {
    const m = document.cookie.match(/(?:^|; )orbit-theme=([^;]+)/);
    if (m) t = m[1];
  } catch {}
  return t == "dark" || t == "light" ? t : "auto";
}
function savePreferenceCookie(key, value) {
  // Preferences only. Never put an account ID, token or plan in a cookie.
  try {
    const secure = typeof location !== "undefined" && location.protocol === "https:" ? ";Secure" : "";
    document.cookie = key + "=" + value + ";max-age=31536000;path=/;SameSite=Lax" + secure;
  } catch {}
}
function setT(t) {
  if (!["auto","dark","light"].includes(t)) return;
  try {
    localStorage.setItem("orbit-theme", t);
  } catch (e) {}
  savePreferenceCookie("orbit-theme", t);
}
function applyTheme() {
  const p = getT(),
    r = p == "auto" ? (matchMedia("(prefers-color-scheme:light)").matches ? "light" : "dark") : p;
  const palette = getPalette();
  document.documentElement.dataset.theme = r;
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.glass = getGlass() ? "on" : "off";
  let m = document.querySelector("meta[name=theme-color]");
  if (!m) {
    m = document.createElement("meta");
    m.name = "theme-color";
    document.head.appendChild(m);
  }
  m.content = PALETTES[palette][r][0];
}
applyTheme();
matchMedia("(prefers-color-scheme:light)").addEventListener("change", applyTheme);
