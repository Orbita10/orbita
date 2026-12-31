// Build an allowlisted static artifact. Never publish repository sources/tests or secrets.
const fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), out = path.join(root, "dist");
const files = [
  "index.html", "config.js", "support-contact.js", "account-deletion.html", "support.css", "support-page.js", "legal.html", "legal-page.js", "theme.js", "i18n.js", "security.js", "sync.js", "planner.js",
  "app.js", "actions.js", "sw.js", "manifest.webmanifest", "base.css", "orbit.css", "today.css",
  "planner.css", "habits.css", "goals.css", "sleep.css", "insights.css", "appearance.css",
  "assets/orbita-mark.svg", "assets/icon-192.png", "assets/icon-512.png",
  "assets/manrope-latin-wght-normal.woff2", "assets/inter-latin-wght-normal.woff2",
  "assets/inter-cyrillic-wght-normal.woff2", "assets/LICENSE", "assets/Inter-LICENSE.txt",
];
fs.rmSync(out, { recursive: true, force: true });
for (const file of files) {
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root,file), dest);
}
console.log("Built", files.length, "allowlisted static files; no tests, source docs or credentials.");
