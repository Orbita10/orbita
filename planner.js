// Daily planner and navigation
function installStarter() {
  if (window.FB_CONFIG) return;
  S.starter = TODAY;
  S.tasks[TODAY] = [
    ["Plan the day", 0, "08:30", "09:00"],
    ["Deep work session", 0, "09:00", "10:30"],
    ["Take a walk", 2, "12:30", "13:00"],
    ["Read for 20 minutes", 1, "18:00", "18:20"],
    ["Plan meals for tomorrow", 3],
  ].map(([t, c, s, e]) => ({ id: S.id++, t, c, s, e, d: false, sample: true }));
  S.habits = ["Stretch", "Meditate", "Journal"].map((n) => ({
    id: S.id++,
    n,
    start: TODAY,
    sample: true,
  }));
  persist();
}
const paths = {
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  search: "M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5",
  timeline: "M5 3v18M10 6h11v4H10zM10 14h8v4h-8z",
  down: "m6 9 6 6 6-6",
  more: "M4 12h.1M12 12h.1M20 12h.1",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  rise: "M2 18h20M5 21h14M6 17a6 6 0 0 1 12 0M12 4v3M3 9l2 2M21 9l-2 2",
  drop: "M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13ZM8.5 15a3.5 3.5 0 0 0 2 3",
  smile: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M9 9h.1M15 9h.1",
  gear: "M10 2h4l.6 2.5 2 .9L19 4.3l2.7 3-1.4 2.3.6 1.8 2 1.2-1 3.8-2.5.2-1.5 1.8.2 2.2-3.7 1.7L13 20.5h-2l-1.4 1.8-3.7-1.7.2-2.2-1.5-1.8-2.5-.2-1-3.8 2-1.2.6-1.8-1.4-2.3 2.7-3 2.4 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0",
  note: "M5 3h14v13l-5 5H5zM14 21v-5h5M9 8h6M9 12h4",
  stats: "M4 20V12M12 20V4M20 20V8",
  star: "M12 2l3 6.6 7 .9-5.1 5 1.4 7-6.3-3.4-6.3 3.4 1.4-7-5.1-5 7-.9z",
  close: "M6 6l12 12M18 6 6 18",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};
const ic = (name) =>
  paths[name]
    ? `<svg viewBox="0 0 24 24" aria-hidden="true" class="i-${name}"><path d="${paths[name]}"/></svg>`
    : I[name];
const iconBtn = (action, label, icon, extra = "") =>
  `<button type="button" class="icon" data-do="${action}" aria-label="${label}" title="${label}" ${extra}>${ic(icon)}</button>`;
let miniMonth = "",
  filter = "all",
  hideDone = false;
function resetDay() {
  miniMonth = "";
  filter = "all";
  hideDone = false;
}
function miniCalendar() {
  const m = miniMonth || (view == "month" && mv == "cal" ? ym : day.slice(0, 7)),
    first = parse(m + "-01"),
    offset = (first.getDay() + 6) % 7;
  const date = first.getMonth(),
    last = new Date(first.getFullYear(), date + 1, 0).getDate();
  const calendar = Array.from({ length: Math.ceil((offset + last) / 7) * 7 }, (_, i) => {
    const k = shift(m + "-01", i - offset),
      d = parse(k);
    return `<button data-a="go" data-k="${k}" class="${d.getMonth() != date ? "outside" : ""} ${day === k ? "picked" : ""} ${k == TODAY ? "current" : ""}" aria-label="${k}" ${k === TODAY ? 'aria-current="date"' : ""}>${d.getDate()}</button>`;
  }).join("");
  return `<section class="miniCal"><div class="pair"><strong aria-live="polite">${MON[date]} ${first.getFullYear()}</strong><button data-do="prevMonth" aria-label="${tr("Earlier month")}">${CL}</button><button data-do="nextMonth" aria-label="${tr("Later month")}">${CR}</button></div>
 <div class="dates">${DOW.map((d) => `<span>${weekdayShort(d)}</span>`).join("")}${calendar}</div></section>`;
}
function side() {
  const nav = ([v, l, i]) =>
    `<button class="nv ${view === v ? "on" : ""}" data-a="v" data-v="${v}" ${view === v ? 'aria-current="page"' : ""}>${ic(i || v)}${l}</button>`;
  if (!dataAvailable()) {
    $("side").innerHTML = `<div class="brand"><img src="assets/orbita-mark.svg" alt="">Orbita</div><div class="sp"></div><div class="sideEnd">${acct()}</div>`;
    return;
  }
  $("side").innerHTML = `<div class="brand"><img src="assets/orbita-mark.svg" alt="">Orbita</div>
 <div class="nav-label">${tr("Plan")}</div>
 ${[
   ["today", tr("Today")],
   ["month", tr("Planner")],
 ].map(nav).join("")}
 <div class="nav-label">${tr("Track")}</div>
 ${[
   ["habits", tr("Habits")],
   ["goals", tr("Goals")],
   ["sleep", tr("Sleep")],
   ["insights", tr("Insights"), "stats"],
 ]
   .map(nav)
   .join("")}
 ${miniCalendar()}
 <div class="sp"></div><div class="sideEnd">${acct()}${nav(["theme", tr("Settings"), "gear"])}${iconBtn("mode", tr("Switch color theme"), document.documentElement.dataset.theme == "light" ? "sleep" : "sun")}</div>`;
}
// One lightweight SVG: an event horizon, a tilted accretion disk and flowing light.
function planetMarkup(id = "planet") {
  const phase = -performance.now() / 1000;
  return `<svg class="planet-model" viewBox="0 0 300 300" aria-hidden="true" focusable="false" style="--orbit-phase:${phase}s" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${id}-halo"><stop offset=".40" stop-color="var(--orbit-glow)" stop-opacity=".06"/><stop offset=".59" stop-color="var(--orbit-glow)" stop-opacity=".24"/><stop offset="1" stop-color="var(--orbit-glow)" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-core" cx="45%" cy="35%" r="68%"><stop stop-color="#15151b"/><stop offset=".72" stop-color="#050509"/><stop offset="1" stop-color="#000"/></radialGradient>
    <linearGradient id="${id}-rim" x1="0" y1="1" x2="1" y2="0"><stop stop-color="var(--orbit-glow)" stop-opacity=".14"/><stop offset=".42" stop-color="var(--orbit-glow)"/><stop offset=".75" stop-color="#fff9ec"/><stop offset="1" stop-color="var(--orbit-glow)" stop-opacity=".20"/></linearGradient>
    <radialGradient id="${id}-disk"><stop offset=".13" stop-color="var(--orbit-glow)" stop-opacity=".0"/><stop offset=".49" stop-color="var(--orbit-glow)" stop-opacity=".63"/><stop offset=".68" stop-color="var(--orbit-glow)" stop-opacity=".22"/><stop offset="1" stop-color="var(--orbit-glow)" stop-opacity="0"/></radialGradient>
    <filter id="${id}-soft" x="-25%" y="-80%" width="150%" height="260%"><feGaussianBlur stdDeviation="4"/></filter>
    <linearGradient id="${id}-stream"><stop stop-color="var(--orbit-glow)" stop-opacity="0"/><stop offset=".38" stop-color="var(--orbit-glow)" stop-opacity=".75"/><stop offset=".57" stop-color="#fff9ec"/><stop offset=".83" stop-color="var(--orbit-glow)" stop-opacity=".5"/><stop offset="1" stop-color="var(--orbit-glow)" stop-opacity="0"/></linearGradient>
  </defs>
  <circle cx="150" cy="150" r="119" fill="url(#${id}-halo)"/>
  <g transform="rotate(25 150 150)">
    <ellipse cx="150" cy="150" rx="146" ry="37" fill="url(#${id}-disk)"/>
    <ellipse class="orbit-track" cx="150" cy="150" rx="143" ry="34" pathLength="100"/>
    <ellipse class="orbit-track orbit-flow flow-outer" cx="150" cy="150" rx="128" ry="29" pathLength="100"/>
    <ellipse class="orbit-track orbit-flow flow-middle" cx="150" cy="150" rx="108" ry="23" pathLength="100"/>
  </g>
  <circle cx="150" cy="150" r="66" fill="url(#${id}-core)"/>
  <circle cx="150" cy="150" r="68" fill="none" stroke="var(--orbit-glow)" stroke-width="10" opacity=".38" filter="url(#${id}-soft)"/>
  <circle cx="150" cy="150" r="67" fill="none" stroke="url(#${id}-rim)" stroke-width="3.5" opacity=".92"/>
  <circle cx="150" cy="150" r="63" fill="none" stroke="url(#${id}-rim)" stroke-width="1.4"/>
  <g transform="rotate(25 150 150)">
    <path d="M5 150 A145 36 0 0 0 295 150" fill="none" stroke="var(--orbit-glow)" stroke-width="17" opacity=".36" filter="url(#${id}-soft)"/>
    <path d="M10 150 A140 30 0 0 0 290 150" fill="none" stroke="url(#${id}-stream)" stroke-width="6" opacity=".28"/>
    <path d="M8 150 A142 26 0 0 0 292 150" fill="none" stroke="url(#${id}-stream)" stroke-width="3" stroke-linecap="round"/>
    <path class="orbit-track orbit-flow flow-inner" d="M14 150 A136 33 0 0 0 286 150" pathLength="100"/>
    <path class="orbit-track orbit-flow flow-middle" d="M25 150 A125 18 0 0 0 275 150" pathLength="100"/>
    <path class="orbit-track orbit-flow flow-outer" d="M4 150 A146 41 0 0 0 296 150" pathLength="100"/>
  </g>
</svg>`;
}

// The same SVG settles into its actual card rectangle. Never block input or restart on rerender.
let planetIntroduced = false;
function initPlanet() {
  const svg = document.querySelector(".overview .planet-model");
  if (!svg || planetIntroduced || document.hidden) return;
  planetIntroduced = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !svg.animate) return;
  const box = svg.getBoundingClientRect();
  if (!box.width || box.bottom < 0 || box.top > innerHeight) return;
  const overlay = document.createElement("div");
  overlay.className = "planet-intro";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = '<div class="planet-intro-shade"></div>' + planetMarkup("intro-planet");
  const visual = overlay.querySelector(".planet-model");
  const shade = overlay.firstElementChild;
  visual.style.cssText += `;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;--orbit-glow:${getComputedStyle(svg).getPropertyValue("--orbit-glow")}`;
  const x = innerWidth / 2 - box.left - box.width / 2;
  const y = innerHeight / 2 - box.top - box.height / 2;
  const scale = Math.max(1.5, Math.min(innerWidth, innerHeight) * .88 / box.width);
  document.body.append(overlay);
  document.body.classList.add("planet-arriving");
  const options = {duration: 1750, fill: "forwards"};
  shade.animate([{opacity:1, offset:0},{opacity:1, offset:.24},{opacity:0}], {...options,easing:"ease-in-out"});
  const travel = visual.animate([
    { transform:`translate(${x - 25}px,${y + 10}px) scale(${scale * 1.24}) rotate(-12deg)`, offset:0, easing:"ease-out" },
    { transform:`translate(${x}px,${y}px) scale(${scale}) rotate(-4deg)`, offset:.28, easing:"cubic-bezier(.22,.78,.18,1)" },
    { transform:"none", offset:1 }
  ], options);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finish = () => {
    overlay.remove();
    document.body.classList.remove("planet-arriving");
    for (const event of ["resize","pointerdown","keydown","scroll"]) window.removeEventListener(event, finish, true);
    document.removeEventListener("visibilitychange", finish);
    motion.removeEventListener("change", finish);
  };
  travel.onfinish = finish;
  for (const event of ["resize","pointerdown","keydown","scroll"]) window.addEventListener(event, finish, {capture:true,passive:true,once:true});
  document.addEventListener("visibilitychange", finish, {once:true});
  motion.addEventListener("change", finish, {once:true});
}

function progress(tasks, habits) {
  const a = tasks.filter((t) => t.d).length,
    b = habits.filter((h) => S.hab[h.id + "|" + day]).length;
  const total = tasks.length + habits.length,
    p = total ? Math.round((100 * (a + b)) / total) : 0;
  const from = pp[day] ?? p;
  pp[day] = p;
  const metric = (icon, done, count, label) =>
    `<span>${ic(icon)} <b>${done}/${count}</b> ${countLabel(count,label,label+"s")}</span>`;
  return `<section class="progress-card">${planetMarkup()}
 <div class="dial" role="progressbar" aria-label="${tr("Daily progress")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" style="--p:${p};--old:${from}">
 <svg viewBox="0 0 200 200" aria-hidden="true">
   <circle cx="100" cy="100" r="87"/>
   <circle class="fill" cx="100" cy="100" r="87" pathLength="100"/>
 </svg><strong>${p}%</strong><span>${p === 100 ? tr("Day complete") : tr("Daily progress")}</span></div>
 <div class="metrics">${metric("today", a, tasks.length, "task")}${metric("habits", b, habits.length, "habit")}</div></section>`;
}
function taskLine(t) {
  const st = tState(t);
  return `<div class="task ${t.d ? "dn" : st === "live" ? "live" : ""}"><button class="ck" data-a="tg" data-i="${t.id}" aria-pressed="${!!t.d}" aria-label="${tr("Complete")} ${esc(t.t)}">${t.d ? CK : ""}</button>
 <button class="taskName" data-a="te" data-i="${t.id}" aria-label="${tr("Edit")} ${esc(t.t)}${t.s ? `, ${t.s} to ${t.e}` : ""}">
 <small>${t.s ? `<time>${t.s}</time><time>${t.e}</time>` : ic("clock")}</small>
 <span>${st === "live" ? ("<b>"+tr("Now")+"</b>") : ""}${esc(t.t)} ${t.rid ? ic("habits") : ""}</span></button>
 <span class="tag k${t.c}">${CATS[t.c][0]}</span>
 ${iconBtn("options", tr("Task options"), "more", `data-id="${t.id}"`)}</div>`;
}
function taskList(tasks) {
  const shown = tasks.filter((t) => (filter == "all" || t.c == filter) && (!hideDone || !t.d));
  const sc = shown.filter((t) => t.s).sort((a, b) => mn(a.s) - mn(b.s)),
    un = shown.filter((t) => !t.s);
  const group = (title, icon, items) =>
    items.length
      ? `<div class="group"><h3 class="period-${icon}">${ic(icon)}${title}</h3>${items.map(taskLine).join("")}</div>`
      : "";
  const filtered = filter != "all" || hideDone;
  const content =
    tv == "timeline"
      ? tlH(sc)
      : group(
          tr("Morning"),
          "rise",
          sc.filter((t) => t.s < "12:00"),
        ) +
        group(
          tr("Afternoon"),
          "sun",
          sc.filter((t) => t.s >= "12:00" && t.s < "17:00"),
        ) +
        group(
          tr("Evening"),
          "sleep",
          sc.filter((t) => t.s >= "17:00"),
        );
  const remaining = tasks.filter((t) => !t.d).length;
  return `<section class="card tasks"><div class="pair"><h2>${tr("Day plan")}</h2><span class="remaining">${tasks.length ? remaining ? remaining + tr(" left") : tr("All done") : ""}</span><div class="switch">${[
    ["list", tr("List")],
    ["timeline", tr("Timeline")],
  ]
    .map(([v, l]) => `<button data-a="tv" data-v="${v}" aria-pressed="${tv == v}">${ic(v)}${l}</button>`)
    .join("")}</div>
 ${iconBtn("filter", tr("Filter tasks"), "tune", `aria-pressed="${filtered}"`)}</div>
 ${S.starter ? `<div class="starter">${tr("Starter plan")}<button data-do="keep">${tr("Keep")}</button><button data-do="remove">${tr("Clear examples")}</button></div>` : ""}
 ${filtered ? `<button class="chip reset" data-do="reset">${filter == "all" ? tr("All categories") : CATS[filter][0]}${hideDone ? tr(" · Incomplete") : ""} ${ic("close")}</button>` : ""}
 ${content}${group(tr("Anytime"), "clock", un)}
 ${!shown.length ? `<div class="open-day">${ic(filtered ? "tune" : "rise")}<h3>${filtered ? tr("No matching tasks") : tr("Your day is open")}</h3><button class="link" data-do="${filtered ? "reset" : "new"}">${filtered ? tr("Clear filters") : tr("Plan your first task")} ${CR}</button></div>` : ""}
 <form id="quick"><button type="button" data-do="quickEditor" aria-label="${tr("Add task")}" title="${tr("Add task")}" aria-haspopup="dialog">${ic("plus")}</button><input aria-label="${tr("Quick add task")}" id="quickTitle" data-k="${day}" maxlength="140" placeholder="${tr("Add a task")}" autocomplete="off" required><button type="submit">${tr("Add")}</button></form>
 </section>`;
}
const moods = ["Awful", "Low", "Okay", "Good", "Great"];
function face(i) {
  const mouths = [
    "M10 21q6-8 12 0",
    "M11 21q5-4 10 0",
    "M11 20h10",
    "M10 18q6 7 12 0",
    "M10 18Q16 20 22 18C21 25 11 25 10 18Z",
  ];
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15.5" fill="var(--face)" stroke="none"/><path d="${i == 4 ? "M8.5 13q2-4 4 0m7 0q2-4 4 0" : "M11 12v1m10-1v1"}" stroke-width="2.4"/><path d="${mouths[i]}" fill="${i == 4 ? "currentColor" : "none"}"/></svg>`;
}
function checkin() {
  const ml = S.water?.[day] || 0,
    goal = wGoal(),
    h = S.sleep?.[day],
    mins = sMin(S.sleepT?.[day]) ?? Math.round(h * 60),
    cur = S.mood[day],
    previous = document.querySelector(".glasses");
  // The page is re-rendered after each check-in. Animate only glasses that changed on this day.
  const level = (value, i) => Math.min(1, Math.max(0, (value * 8) / goal - i));
  const before = previous?.dataset.day === day ? Number(previous.dataset.ml) : ml;
  const water = Math.min(100, (ml / goal) * 100);
  return `<section class="wellness">
 <div class="mood-tile"><div class="pair"><h2>${tr("How are you feeling?")}</h2>${iconBtn("wellness", tr("Daily targets and history"), "tune")}</div>
 <div class="faces" role="group" aria-label="${tr("Mood")}">${moods.map((m, i) => `<button data-a="md" data-i="${i}" aria-pressed="${cur === i}">${face(i)}${m}</button>`).join("")}</div></div>
 <section class="hydration">
   <h2>${ic("drop")}${tr("Water")}</h2>
   <div class="reading"><b>${fv(ml)}</b> / ${fv(goal)}</div>
   <div class="glasses" data-day="${day}" data-ml="${ml}">${Array.from({ length: 8 }, (_, i) => {
     const amount = Math.round(((i + 1) * goal) / 8),
       old = level(before, i),
       fill = level(ml, i);
     return `<button data-do="amount" data-ml="${amount}" title="${tr("Set to")} ${amount} ${tr("ml")}" aria-label="${tr("Set water to")} ${amount} ${tr("ml")}">
       <svg viewBox="0 0 24 30" aria-hidden="true"><path d="M2.5 3h19l-2.7 24H5.2z" fill="var(--cup)"/>
       <path class="liquid${old === fill ? "" : " changed"}" style="--from:${100 - old * 100}%;--to:${100 - fill * 100}%" d="M4 6h16l-2.3 19.5H6.3z"/></svg></button>`;
   }).join("")}</div>
   <div class="water-adjust">${iconBtn("less", tr("Remove 250 ml"), "minus", ml ? "" : "disabled")}<span>${tr("250 ml")}</span>${iconBtn("more", tr("Add 250 ml"), "plus")}</div>
   <svg class="tide" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" style="--level:${water}%">
     <path d="M0 64 Q60 29 145 53 T300 24V105H0Z"/><path d="M0 58 Q70 85 158 51 T300 36V105H0Z"/>
     <path d="M0 74 Q50 97 165 62 T300 56V105H0Z"/>
   </svg>
 </section>
 <section class="rest-tile">
   <h2>${ic("sleep")}${tr("Sleep")}</h2>
   <div class="reading"><b>${h == null ? "—" : fd(mins)}</b><span>${h == null ? tr("Not logged") : S.sleepT?.[day]?.b && S.sleepT?.[day]?.w ? esc(S.sleepT[day].b) + " – " + esc(S.sleepT[day].w) : tr("Sleep recorded")}</span></div>
   <div class="sleep-target">
     <div class="sleep-target-label"><span>${tr("Daily target")}</span><strong>${sGoal()}${tr(" h")}</strong></div>
     <div class="sleep-meter" role="progressbar" aria-label="${tr("Sleep target")}" aria-valuemin="0" aria-valuemax="${Math.round(sGoal() * 60)}" aria-valuenow="${h == null ? 0 : Math.min(mins, Math.round(sGoal() * 60))}" aria-valuetext="${h == null ? tr("Not logged") : fd(mins) + tr(" recorded")}">
       <span style="width:${h == null ? 0 : Math.max(0, Math.min(100, mins / (sGoal() * 60) * 100))}%"></span>
     </div>
   </div>
   <button class="link${h == null ? "" : " mint-action"}" data-do="sleepLog">${h == null ? tr("Log sleep") : tr("Edit sleep")} ${CR}</button>
 </section></section>`;
}
function habitsToday(hs) {
  const week = Array.from({length: 7}, (_, i) => shift(day, i - 6));
  return `<section class="card routines"><div class="pair"><h2>${tr("Habits")}</h2>${iconBtn("newHabit", tr("Add habit"), "plus")}</div>
 ${hs.length ? `<div class="week-labels" aria-hidden="true">${week.map(k => `<span>${weekdayShort(DOW[(parse(k).getDay() + 6) % 7])}</span>`).join("")}</div>` : ""}
 ${hs.map((h) => {
   const done = !!S.hab[h.id + "|" + day],
     s = hCur(h.id);
   const history = week.map(k => {
     const logged = !!S.hab[h.id + "|" + k];
     const state = logged ? "done" : hSch(h,k) ? "open" : "off";
     const label = k + (logged ? tr(", completed") : state === "off" ? tr(", not scheduled") : tr(", not checked"));
     return `<span class="${state}" role="img" aria-label="${label}" title="${label}"></span>`;
   }).join("");
   return `<div class="routine ${done ? "dn" : ""}"><button class="ck" data-a="hb" data-h="${h.id}" data-k="${day}" aria-label="${tr("Complete")} ${esc(h.n)}" aria-pressed="${done}">${done ? CK : ""}</button>
   <button data-do="habit" data-id="${h.id}">${esc(h.n)}</button><small>${s ? ic("flame") + " " + s + tr("d") : hLab(h)}</small>
   <div class="habit-week">${history}</div></div>`;
 }).join("") || ("<button class=\"link\" data-do=\"newHabit\">"+tr("Add a habit to this day")+"</button>")}
 </section>`;
}
function vToday() {
  ensure(day);
  const tasks = S.tasks[day] || [],
    hs = S.habits.filter((h) => hSch(h, day)),
    d = parse(day);
  const date = new Intl.DateTimeFormat(orbitLanguage,{month:"long",day:"numeric",...(day.slice(0,4) === TODAY.slice(0,4) ? {} : {year:"numeric"})}).format(d);
  return `<header class="dayhead">
   <h1>${DF[(d.getDay() + 6) % 7]}, <span>${date}</span></h1>
   <div class="jump"><button data-a="pv" aria-label="${tr("Previous day")}">${CL}</button>
     <button popovertarget="dayPicker" aria-label="${tr("Open calendar")}">${ic("month")}</button>
     <button data-a="nx" aria-label="${tr("Next day")}">${CR}</button>
   </div>
   <div id="dayPicker" popover>${miniCalendar()}<div class="pair"><button class="link" data-do="today">${tr("Today")}</button><button class="link" data-do="date">${tr("Go to date")} ${CR}</button></div></div>
   <div class="sp"></div><time class="localClock" id="localTime" title="${tr("Local time")}">${clockText()}</time>
   ${iconBtn("search", tr("Search Orbita (Ctrl + K)"), "search")}<button class="primary mint-action" data-do="new">${ic("plus")}${tr("Add task")}</button>
 </header>
 ${carryBanner()}
 <div class="layout">
   <div class="overview">${progress(tasks, hs)}${checkin()}
   <section class="notes"><div class="pair">${ic("note")}<h2>${tr("Daily note")}</h2></div><textarea id="nt" aria-label="${tr("Daily note")}" placeholder="${tr("Write a note for this day…")}">${esc(S.notes[day] || "")}</textarea></section></div>
   <div class="agenda">${taskList(tasks)}${habitsToday(hs)}${S.habits.some((h) => hDates(h.id).length) ? streakW() : ""}</div>
 </div>`;
}
// Calendar previews show recurring tasks without adding future records to storage.
function previewTasks(k) {
  const list = S.tasks[k] || [],
    dow = (parse(k).getDay() + 6) % 7;
  return list.concat(
    (S.rec || []).filter(
      (r) =>
        k >= r.start &&
        !S.skip?.[r.id + "|" + k] &&
        !list.some((t) => t.rid === r.id) &&
        (r.r === "d" || (r.r === "w" && dow < 5) || (r.r === "wk" && r.dow === dow)),
    ),
  );
}
