// Local language switching only. No network or account data is used.
const language = document.getElementById("language");
const titles = { en:"Privacy and legal information", ru:"Приватность и правовая информация", uz:"Maxfiylik va huquqiy ma’lumot" };
try {
  const saved = localStorage.getItem("orbit-language");
  if (Object.hasOwn(titles,saved)) language.value = saved;
} catch {}
function renderLegal() {
  const l = Object.hasOwn(titles,language.value) ? language.value : "en";
  document.documentElement.lang = l;
  document.title = "Orbita — " + titles[l];
  for (const element of document.querySelectorAll("[data-locale]")) element.hidden = element.dataset.locale !== l;
}
language.addEventListener("change", () => {
  renderLegal();
  // Same device language preference as the main planner. No account or record changes.
  try { localStorage.setItem("orbit-language",document.documentElement.lang); } catch {}
});
renderLegal();
