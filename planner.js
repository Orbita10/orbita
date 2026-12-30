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
function side() {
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
  const nav = ([v, l, i]) =>
    `<button class="nv ${view === v ? "on" : ""}" data-a="v" data-v="${v}" ${view === v ? 'aria-current="page"' : ""}>${ic(i || v)}${l}</button>`;
  $("side").innerHTML = `<div class="brand"><img src="assets/orbit.svg" alt="">Orbit</div>
 ${[
   ["today", "Today"],
   ["month", "Planner"],
   ["habits", "Habits"],
   ["goals", "Goals"],
   ["sleep", "Sleep"],
   ["insights", "Insights", "stats"],
 ]
   .map(nav)
   .join("")}
 <section class="miniCal"><div class="pair"><strong>${MON[date]} ${first.getFullYear()}</strong><button data-do="prevMonth" aria-label="Earlier month">${CL}</button><button data-do="nextMonth" aria-label="Later month">${CR}</button></div>
 <div class="dates">${DOW.map((d) => `<span>${d[0]}</span>`).join("")}${calendar}</div></section>
 <div class="sp"></div><div class="sideEnd">${acct()}${nav(["theme", "Settings", "gear"])}${iconBtn("mode", "Switch color theme", document.documentElement.dataset.theme == "light" ? "sleep" : "sun")}</div>`;
  if ($("acctbox")) $("acctbox").innerHTML = acct();
}
function dashboardScene(hour = new Date().getHours()) {
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 10) return "morning";
  if (hour < 17) return "day";
  return "dusk";
}
function progress(tasks, habits) {
  const a = tasks.filter((t) => t.d).length,
    b = habits.filter((h) => S.hab[h.id + "|" + day]).length;
  const total = tasks.length + habits.length,
    p = total ? Math.round((100 * (a + b)) / total) : 0;
  const from = pp[day] ?? p;
  pp[day] = p;
  return `<section class="panorama" data-scene="${dashboardScene()}"><div class="dial" role="progressbar" aria-label="Daily progress" aria-valuenow="${p}">
 <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="fill" cx="50" cy="50" r="44" pathLength="100" style="--p:${p};--old:${from};opacity:${p ? 1 : 0}"/></svg><strong>${p}%</strong></div>
 <div><h2>${p == 100 ? "Day complete" : "Daily progress"}</h2><div class="metrics"><span>${ic("today")}${a} of ${tasks.length} tasks</span><span>${ic("habits")}${b} of ${habits.length} habits</span></div></div></section>`;
}
function taskLine(t) {
  const st = tState(t);
  return `<div class="task ${t.d ? "dn" : ""}"><button class="ck" data-a="tg" data-i="${t.id}" aria-pressed="${!!t.d}" aria-label="Complete ${esc(t.t)}">${t.d ? CK : ""}</button>
 <button class="taskName" data-a="te" data-i="${t.id}"><span>${esc(t.t)} ${t.rid ? ic("habits") : ""}</span>
 ${t.s ? `<small>${ic("clock")}${t.s} – ${t.e} ${st == "live" ? "<b>Now</b>" : ""}</small>` : ""}</button>
 <span class="tag k${t.c}">${CATS[t.c][0]}</span>
 ${iconBtn("options", "Task options", "more", `data-id="${t.id}"`)}</div>`;
}
function taskList(tasks) {
  const shown = tasks.filter((t) => (filter == "all" || t.c == filter) && (!hideDone || !t.d));
  const sc = shown.filter((t) => t.s).sort((a, b) => mn(a.s) - mn(b.s)),
    un = shown.filter((t) => !t.s);
  const group = (title, icon, items) =>
    items.length
      ? `<div class="group"><h3>${ic(icon)}${title}</h3>${items.map(taskLine).join("")}</div>`
      : "";
  const filtered = filter != "all" || hideDone;
  const content =
    tv == "timeline"
      ? tlH(sc)
      : group(
          "Morning",
          "rise",
          sc.filter((t) => t.s < "12:00"),
        ) +
        group(
          "Afternoon",
          "sun",
          sc.filter((t) => t.s >= "12:00" && t.s < "17:00"),
        ) +
        group(
          "Evening",
          "sleep",
          sc.filter((t) => t.s >= "17:00"),
        );
  return `<section class="card tasks"><div class="pair"><h2>Tasks</h2><div class="switch">${[
    ["list", "List"],
    ["timeline", "Timeline"],
  ]
    .map(([v, l]) => `<button data-a="tv" data-v="${v}" aria-pressed="${tv == v}">${ic(v)}${l}</button>`)
    .join("")}</div>
 ${iconBtn("filter", "Filter tasks", "tune", `aria-pressed="${filtered}"`)}</div>
 ${S.starter ? `<div class="starter">Starter plan<button data-do="keep">Keep</button><button data-do="remove">Clear examples</button></div>` : ""}
 ${filtered ? `<button class="chip reset" data-do="reset">${filter == "all" ? "All categories" : CATS[filter][0]}${hideDone ? " · Incomplete" : ""} ${ic("close")}</button>` : ""}
 ${content}${group("Anytime", "clock", un)}
 ${!shown.length ? `<p class="empty">${filtered ? "No tasks match these filters." : "Your plan is open. Add a task or pick a time on the timeline."}</p>` : ""}
 <form id="quick"><button type="button" data-do="quickEditor" aria-label="Add task" title="Add task" aria-haspopup="dialog">${ic("plus")}</button><input aria-label="Quick add task" id="quickTitle" data-k="${day}" maxlength="140" placeholder="Add a task" autocomplete="off" required><button type="submit">Add</button></form>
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
    cur = S.mood[day];
  return `<section class="card wellness"><div class="pair"><h2>Daily check-in</h2>${iconBtn("wellness", "Daily targets and history", "tune")}</div>
 <div class="pair subhead">${ic("smile")}Mood</div>
 <div class="faces">${moods.map((m, i) => `<button data-a="md" data-i="${i}" aria-pressed="${cur === i}">${face(i)}${m}</button>`).join("")}</div>
 <div class="pair subhead">${ic("drop")}Water<small>${fv(ml)} / ${fv(goal)}</small></div>
 <div class="waterline">${iconBtn("less", "Remove 250 ml", "minus", ml ? "" : "disabled")}
 <div class="glasses">${Array.from({ length: 8 }, (_, i) => {
   const amount = Math.round(((i + 1) * goal) / 8),
     level = Math.min(1, Math.max(0, (ml * 8) / goal - i));
   return `<button data-do="amount" data-ml="${amount}" title="Set to ${amount} ml" aria-label="Set water to ${amount} ml"><svg viewBox="0 0 24 28"><path fill="var(--cup)" d="M3 3h18l-2.5 22h-13z"/><path fill="#5aabeb" stroke="none" d="M5 24H19L${19 + level * 2} ${24 - level * 20}H${5 - level * 2}Z"/></svg></button>`;
 }).join("")}</div>${iconBtn("more", "Add 250 ml", "plus")}</div>
 <div class="pair subhead">${ic("sleep")}Sleep<small>${h != null ? fd(mins) + " / " + sGoal() + " h" : ""}</small><button class="link" data-do="sleepLog">${h == null ? "Log sleep" : "Edit"} ${CR}</button></div></section>`;
}
function habitsToday(hs) {
  return `<section class="card routines"><div class="pair"><h2>Habits</h2>${iconBtn("newHabit", "Add habit", "plus")}</div>
 ${
   hs
     .map((h) => {
       const done = !!S.hab[h.id + "|" + day],
         s = hCur(h.id);
       return `<div class="routine ${done ? "dn" : ""}"><button class="ck" data-a="hb" data-h="${h.id}" data-k="${day}" aria-label="Complete ${esc(h.n)}" aria-pressed="${done}">${done ? CK : ""}</button><button data-do="habit" data-id="${h.id}">${esc(h.n)}</button><small>${s ? ic("flame") + " " + s + "d" : hLab(h)}</small></div>`;
     })
     .join("") || '<button class="link" data-do="newHabit">Add a habit to this day</button>'
 }</section>`;
}
function vToday() {
  ensure(day);
  const tasks = S.tasks[day] || [],
    hs = S.habits.filter((h) => hSch(h, day)),
    d = parse(day);
  return `<header class="dayhead"><h1>${day === TODAY ? "Today" : day === shift(TODAY, 1) ? "Tomorrow" : day === shift(TODAY, -1) ? "Yesterday" : "Day plan"}</h1>
 <div class="jump"><button data-a="pv" aria-label="Previous day">${CL}</button><button data-do="date">${DF[(d.getDay() + 6) % 7]}, ${MON[d.getMonth()]} ${d.getDate()}${day.slice(0, 4) != TODAY.slice(0, 4) ? ", " + d.getFullYear() : ""}</button><button data-a="nx" aria-label="Next day">${CR}</button></div>
 <div class="sp"></div><time class="localClock" id="localTime" title="Local time">${clockText()}</time>
 ${iconBtn("search", "Search Orbit (Ctrl + K)", "search")}<button class="primary" data-do="new">${ic("plus")}Add task</button></header>
 ${progress(tasks, hs)}${carryBanner()}
 <div class="layout"><div>${taskList(tasks)}
 <section class="card notes"><div class="pair"><h2>Daily note</h2>${ic("note")}</div><textarea id="nt" aria-label="Daily note" placeholder="Write a note for this day…">${esc(S.notes[day] || "")}</textarea></section></div>
 <aside>${checkin()}${habitsToday(hs)}${S.habits.some((h) => hDates(h.id).length) ? streakW() : ""}</aside></div>`;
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
