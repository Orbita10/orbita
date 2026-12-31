const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const values = new Map([["orbit-guest-v3", "guest-record"]]);
const metadata = {};
let prefersLight = false, change;
const document = {
  documentElement: { dataset: {} },
  cookie: "",
  querySelector: () => metadata,
};
const context = vm.createContext({
  document,
  localStorage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
  matchMedia: () => ({ matches: prefersLight, addEventListener: (_, fn) => { change = fn; } }),
});
vm.runInContext(fs.readFileSync(path.resolve(__dirname, "../theme.js"), "utf8"), context);
const evaluate = source => vm.runInContext(source, context);
assert.equal(document.documentElement.dataset.palette, "classic");
assert.equal(metadata.content, "#0d0d0e");
assert.equal(evaluate('Object.keys(PALETTES)[0]'),"classic");
assert.equal(evaluate('PALETTES.rose.name'),"E Rose");
assert.equal(evaluate('PALETTES.ocean.light[2]'),"#111827");
assert.equal(evaluate('PALETTES.ocean.dark[2]'),"#111827");
for (const palette of ["classic", "ocean", "rose", "glacier", "forest", "lavender"]) {
  for (const mode of ["dark", "light"]) {
    evaluate(`setPalette("${palette}"); setT("${mode}"); applyTheme();`);
    assert.equal(document.documentElement.dataset.palette, palette);
    assert.equal(document.documentElement.dataset.theme, mode);
    assert.equal(metadata.content, evaluate(`PALETTES["${palette}"]["${mode}"][0]`));
  }
}
evaluate('setT("auto"); applyTheme()');
prefersLight = true; change();
assert.equal(document.documentElement.dataset.theme, "light");
evaluate('setPalette("constructor"); applyTheme()');
assert.equal(document.documentElement.dataset.palette, "lavender");
values.set("orbit-palette", "__proto__");
evaluate("applyTheme()");
assert.equal(document.documentElement.dataset.palette, "classic");
assert.equal(document.documentElement.dataset.glass,"off");
evaluate('setGlass(true); applyTheme()');
assert.equal(document.documentElement.dataset.glass,"on");
assert.equal(values.get("orbit-glass"),"on");
evaluate('setPalette("rose"); setT("dark"); applyTheme()');
assert.equal(document.documentElement.dataset.glass,"on");
evaluate('setGlass(false); applyTheme()');
assert.equal(document.documentElement.dataset.glass,"off");
assert.equal(values.get("orbit-glass"),"off");
assert.equal(values.get("orbit-guest-v3"), "guest-record");
context.location={protocol:"https:"};
evaluate('setT("dark")');
assert.ok(document.cookie.includes(";Secure"));
assert.ok(document.cookie.includes(";SameSite=Lax"));
evaluate('setT("malicious")');
assert.equal(values.get("orbit-theme"),"dark");
context.location={protocol:"http:"};
evaluate('setPalette("classic")');
assert.equal(document.cookie.includes(";Secure"),false);
console.log("Theme preferences: all twelve variants, glass persistence, system mode, validation and isolated storage passed.");
