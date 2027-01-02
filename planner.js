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
  conflict: "M12 3 22 20H2L12 3ZM12 9v4M12 16h.01",
  expand: "M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5",
  contract: "M3 8h5V3M21 8h-5V3M16 21v-5h5M3 16h5v5",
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
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-5 5-5 15 0 20M12 2c5 5 5 15 0 20",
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
    `<button class="nv ${view === v ? "on" : ""}" data-a="v" data-v="${v}" ${view === v ? 'aria-current="page"' : ""}>${ic(i || v)}<span class="nav-label-text">${l}</span></button>`;
  if (!dataAvailable()) {
    $("side").innerHTML = `<div class="brand"><img src="assets/orbita-mark.svg" alt="">Orbita</div>${languageShortcut("desktop")}<div class="sp"></div><div class="sideEnd">${acct()}</div>`;
    return;
  }
  $("side").innerHTML = `<div class="brand"><img src="assets/orbita-mark.svg" alt="">Orbita</div>
 ${view !== "theme" ? languageShortcut("desktop") : ""}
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

function rollingNumber(previous, current, up) {
  const before=String(previous), next=String(current);
  if (before===next || !motionAllowed()) return esc(next);
  let i=before.search(/\d/), j=next.search(/\d/);
  if (i<0 || j<0) return esc(next);
  const old=before.slice(i).match(/^[\d.,]+/)?.[0] || "";
  const number=next.slice(j).match(/^[\d.,]+/)?.[0] || "";
  let output=esc(next.slice(0,j));
  for (let k=0;k<number.length;k++) {
    const digit=number[k], prior=old[k];
    output += !/\d/.test(digit) || (digit===prior && old.length===number.length) ? esc(digit) :
      `<i class="rolling-digit ${up?"roll-up":"roll-down"}" aria-hidden="true" data-old="${/^[0-9]$/.test(prior||"")?prior:""}"><em>${digit}</em></i>`;
  }
  return output+esc(next.slice(j+number.length));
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
 </svg><strong aria-hidden="true">${rollingNumber(from+"%",p+"%",p>from)}</strong><span>${p === 100 ? tr("Day complete") : tr("Daily progress")}</span></div>
 <div class="metrics">${metric("today", a, tasks.length, "task")}${metric("habits", b, habits.length, "habit")}</div></section>`;
}
// Goal progress is derived (not persisted) so unlinking restores manual history.
function goalTaskChoices() {
  return [...Object.entries(S.tasks).flatMap(([date,tasks])=>tasks.map(t=>({...t,date}))),
    ...(S.inbox||[]).map(t=>({...t,date:""}))];
}
function habitQuantity(h,k) {
  return (S.habQty||{})[h.id+"|"+k] || 0;
}
function logHabitQuantity(h,k,value) {
  const key=h.id+"|"+k;
  if(value>0) (S.habQty??={})[key]=value; else if(S.habQty) delete S.habQty[key];
  if(S.habQty && !Object.keys(S.habQty).length) delete S.habQty;
  if(value>=h.daily) S.hab[key]=1; else delete S.hab[key];
}
function toggleHabit(id,k) {
  const h=S.habits.find(h=>h.id===Number(id)), key=id+"|"+k;
  if(!h||!validDate(k)||k>TODAY||!hSch(h,k)) return;
  if(h.daily) logHabitQuantity(h,k,S.hab[key]?0:h.daily);
  else S.hab[key]?delete S.hab[key]:(S.hab[key]=1);
}
function habitQuantityButton(h,k) {
  if(!h.daily||k>TODAY) return "";
  return `<button type="button" class="habit-quantity chip" data-do="habitQuantity" data-id="${h.id}" data-k="${k}" aria-label="${tr("Log amount")}: ${esc(h.n)}">${habitQuantity(h,k)}/${h.daily} ${esc(h.unit)} ${ic("plus")}</button>`;
}
function goalCount(g) {
  const c=g.criteria;
  if (!c || c.mode==="manual") return null;
  if(c.mode==="mixed"){
    const parts=c.items.map(item=>({item,...goalCount({...g,criteria:item})}));
    const fraction=parts.reduce((s,p)=>s+Math.min(1,p.done/p.total),0)/parts.length;
    return {total:100,done:100*fraction,parts,complete:parts.every(p=>p.done>=p.total)};
  }
  if(c.mode==="number") return {total:c.target,done:c.current};
  if (c.mode==="tasks") {
    const byId=new Map(goalTaskChoices().map(t=>[t.id,t]));
    return {total:c.ids.length,done:c.ids.filter(id=>{
      const t=byId.get(id);return t?.d && (!t.date || t.date<=TODAY);
    }).length,missing:c.ids.filter(id=>!byId.has(id)).length};
  }
  const within=k=>k>=c.start && k<=g.due && k<=TODAY;
  if(c.mode==="quantity"){
    const habit=S.habits.find(h=>h.id===c.source && h.unit===c.unit);
    let amount=0;
    if(habit) for(const [key,value] of Object.entries(S.habQty||{})){
      const [id,date]=key.split("|");if(Number(id)===c.source&&within(date))amount+=value;
    }
    return {total:c.target,done:amount,missing:!habit};
  }
  const dates=new Set();
  if (c.mode==="habit") {
    for(const [key,done] of Object.entries(S.hab)){
      const [id,date]=key.split("|");
      if(done && Number(id)===c.source && within(date)) dates.add(date);
    }
  } else {
    for(const [date,tasks] of Object.entries(S.tasks))
      if(within(date)&&tasks.some(t=>t.rid===c.source&&t.d)) dates.add(date);
  }
  return {total:c.target,done:dates.size};
}
function linkedGoalStats() {
  const result = new Map();
  for (const list of [...Object.values(S.tasks), S.inbox || []]) for (const t of list) {
    if (t.goalId == null) continue;
    const row = result.get(t.goalId) || { total: 0, done: 0 };
    row.total++; if (t.d) row.done++;
    result.set(t.goalId, row);
  }
  return result;
}
function effectiveGoals() {
  const counts = linkedGoalStats();
  return (S.goals || []).map(g => {
    const linked = g.criteria ? goalCount(g) : counts.get(g.id);
    if(!linked)return g;
    const done=linked.complete??linked.done>=linked.total;
    return {...g,p:done?100:Math.min(99,Math.round(100*linked.done/linked.total)),d:done,linked};
  });
}
function taskStepReset(steps) {
  return steps?.length ? steps.map(step => ({ t: step.t, d: false })) : undefined;
}
function taskExtrasLabel(t) {
  const steps=t.steps||[], goal=(S.goals||[]).find(g=>g.id===t.goalId);
  return (steps.length ? `, ${tr("Checklist progress")}: ${steps.filter(s=>s.d).length}/${steps.length}` : "")+
    (goal ? `, ${tr("Linked goal")}: ${esc(goal.t)}` : "");
}
function taskExtras(t) {
  const steps = t.steps || [], goal = (S.goals || []).find(g => g.id === t.goalId);
  if (!steps.length && !goal) return "";
  return `<span class="task-extras">${steps.length ? `<span class="task-extra" title="${tr("Checklist progress")}" aria-label="${tr("Checklist progress")}: ${steps.filter(s=>s.d).length}/${steps.length}">${ic("today")} ${steps.filter(s=>s.d).length}/${steps.length}</span>` : ""}${goal ? `<span class="task-extra task-goal-link" title="${esc(goal.t)}" aria-label="${tr("Linked goal")}: ${esc(goal.t)}">${ic("goals")}</span>` : ""}</span>`;
}
function taskLine(t) {
  const st = tState(t);
  return `<div class="task ${t.d ? "dn" : st === "live" ? "live" : ""}"><button class="ck" data-a="tg" data-i="${t.id}" aria-pressed="${!!t.d}" aria-label="${tr("Complete")} ${esc(t.t)}">${t.d ? CK : ""}</button>
 <button class="taskName" data-a="te" data-i="${t.id}" aria-label="${tr("Edit")} ${esc(t.t)}${t.s ? `, ${t.s} to ${t.e}` : ""}${taskExtrasLabel(t)}">
 <small>${t.s ? `<time>${t.s}</time><time>${t.e}</time>` : ic("clock")}</small>
 <span>${st === "live" ? ("<b>"+tr("Now")+"</b>") : ""}${esc(t.t)} ${t.rid ? ic("habits") : ""}${taskExtras(t)}</span></button>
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
  // Today is list-only; retain tlH and its editing controls for the future calendar.
  const content = group(
      tr("Morning"), "rise", sc.filter((t) => t.s < "12:00"),
    ) + group(
      tr("Afternoon"), "sun", sc.filter((t) => t.s >= "12:00" && t.s < "17:00"),
    ) + group(
      tr("Evening"), "sleep", sc.filter((t) => t.s >= "17:00"),
    );
  const remaining = tasks.filter((t) => !t.d).length;
  return `<section class="card tasks"><div class="pair"><h2>${tr("Day plan")}</h2><span class="remaining">${tasks.length ? remaining ? remaining + tr(" left") : tr("All done") : ""}</span>
 <button type="button" class="chip smart-entry-link" data-do="smartEntry" aria-haspopup="dialog">${ic("star")}${tr("Smart task")}</button>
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
 <section class="hydration${before !== ml ? " motion-water-changed" : ""}">
   <h2>${ic("drop")}${tr("Water")}</h2>
   <div class="reading"><b role="img" aria-label="${esc(fv(ml))}">${rollingNumber(fv(before),fv(ml),ml>before)}</b> / ${fv(goal)}</div>
   <div class="glasses" data-day="${day}" data-ml="${ml}">${Array.from({ length: 8 }, (_, i) => {
     const amount = Math.round(((i + 1) * goal) / 8),
       old = level(before, i),
       fill = level(ml, i);
     return `<button data-do="amount" data-ml="${amount}" title="${tr("Set to")} ${amount} ${tr("ml")}" aria-label="${tr("Set water to")} ${amount} ${tr("ml")}">
       <svg viewBox="0 0 24 30" aria-hidden="true"><path d="M2.5 3h19l-2.7 24H5.2z" fill="var(--cup)"/>
       <path class="liquid${old === fill ? "" : " changed"}" style="--from:${100 - old * 100}%;--to:${100 - fill * 100}%" d="M4 6h16l-2.3 19.5H6.3z"/></svg></button>`;
   }).join("")}</div>
   <div class="water-adjust">${iconBtn("less", tr("Remove 250 ml"), "minus", ml ? "" : "disabled")}<span>${tr("250 ml")}</span>${iconBtn("more", tr("Add 250 ml"), "plus")}</div>
   <svg class="tide" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" style="--level:${water}%;--wave-phase:-${(performance.now()/1000).toFixed(3)}s">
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
   <button data-do="habit" data-id="${h.id}">${esc(h.n)}</button><small>${h.daily?habitQuantityButton(h,day):s ? ic("flame") + " " + s + tr("d") : hLab(h)}</small>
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

// Expanded week is a temporary viewing mode, not a saved preference.
let weekFocus = false, weekPageScroll = 0;
function weekFocusContent() {
  return ic(weekFocus ? "contract" : "expand") +
    `<span>${tr(weekFocus ? "Exit full screen" : "Full screen")}</span>`;
}
function weekFocusButton() {
  return `<button type="button" class="week-focus-toggle" data-do="weekFocus" aria-pressed="${weekFocus}" aria-label="${tr("Full screen timeline")}" title="${weekFocus ? tr("Exit full screen")+" (Esc)" : tr("Full screen")}" aria-controls="app">${weekFocusContent()}</button>`;
}
function setWeekFocus(enabled, restore=true) {
  if (enabled && (!dataAvailable() || view!=="month" || mv!=="week")) return;
  if (weekFocus===enabled) return;
  clearWeekResize();
  const scroll=document.querySelector(".week-scroll");
  const position=scroll ? {x:scroll.scrollLeft,y:scroll.scrollTop} : null;
  if (enabled) weekPageScroll=window.scrollY;
  weekFocus=enabled;
  document.documentElement.classList.toggle("week-focus",enabled);
  const button=document.querySelector(".week-focus-toggle");
  if (button) {
    button.innerHTML=weekFocusContent();
    button.setAttribute("aria-pressed",String(enabled));
    button.title=enabled ? tr("Exit full screen")+" (Esc)" : tr("Full screen");
    if (restore) button.focus({preventScroll:true});
  }
  if (position) {scroll.scrollLeft=position.x;scroll.scrollTop=position.y;}
  if (!enabled && restore) window.scrollTo(0,weekPageScroll);
  if (!enabled) weekPageScroll=0;
}
document.addEventListener("keydown",e=>{
  // Escape first belongs to task/search dialogs and native ongoing drags.
  if(e.key!=="Escape") return;
  if(weekResize) {
    e.preventDefault();
    clearWeekResize();
    return;
  }
  if(!weekFocus || weekDrag || document.querySelector("dialog[open], .pt.dragging")) return;
  e.preventDefault();
  setWeekFocus(false);
});
// True schedule conflicts use actual end times, not visual minimum card heights.
function weekHasConflict(tasks, start, end, exclude) {
  return start<end && tasks.some(t=>t.id!==exclude && t.s && t.e && t.s<t.e && start<mn(t.e) && mn(t.s)<end);
}
function attachTaskConflictWarning(from,id) {
  const date=$("date"), start=$("es"), end=$("ee");
  if(!date||!start||!end) return;
  const fields=end.closest(".fields"), form=fields?.closest("form");
  if(!fields||!form) return;
  const warning=document.createElement("p");
  warning.className="task-conflict-warning";
  warning.setAttribute("role","status");
  warning.hidden=true;
  const icon=document.createElement("span");
  icon.setAttribute("aria-hidden","true");
  icon.innerHTML=ic("conflict");
  const message=document.createElement("span");
  warning.append(icon,message);
  fields.after(warning);
  const update=()=>{
    if(!warning.isConnected) return;
    const k=date.value,s=start.value,e=end.value||(s?hm(Math.min(1439,mn(s)+60)):"");
    const conflict=validDate(k)&&s&&e&&s<e&&weekHasConflict(previewTasks(k),mn(s),mn(e),k===from&&id!=null?Number(id):undefined);
    warning.hidden=!conflict;
    message.textContent=conflict?tr("This time overlaps another task. You can still save."):"";
  };
  for(const input of [date,start,end]) {
    input.addEventListener("input",update);
    input.addEventListener("change",update);
  }
  form.addEventListener("click",e=>{
    if(e.target.closest?.('[data-do="untimed"]')) setTimeout(update,0);
  });
  update();
}
// The weekly calendar uses one physical time scale across all seven columns.
function weekLayout(tasks) {
  const items = tasks.filter(t=>t.s && t.e && t.s<t.e)
    .map(t=>({t,s:mn(t.s),e:mn(t.e),lane:0,lanes:1}))
    .sort((a,b)=>a.s-b.s || b.e-a.e);
  let priorEnd=-1;
  items.forEach((x,i)=>{
    x.conflict=priorEnd>x.s || (items[i+1]?.s??Infinity)<x.e;
    priorEnd=Math.max(priorEnd,x.e);
  });
  let group=[], end=-1;
  const flush=()=>{
    const occupied=[];
    for (const x of group) {
      let i=occupied.findIndex(e=>e<=x.s);
      if(i===-1) i=occupied.length;
      occupied[i]=Math.max(x.e,x.s+26);
      x.lane=i;
    }
    for(const x of group) x.lanes=occupied.length;
    group=[];
  };
  for(const x of items) {
    if(group.length && x.s>=end) { flush(); end=-1; }
    group.push(x);
    end=Math.max(end,x.e,x.s+26);
  }
  if(group.length) flush();
  return items;
}
function weekTimeline() {
  const W=WS(), dates=Array.from({length:7},(_,i)=>shift(W,i));
  const lists=dates.map(k=>{ensure(k);return S.tasks[k]||[];});
  const timed=lists.flatMap(list=>list.filter(t=>t.s && t.e)),
    total=lists.reduce((sum,list)=>sum+list.length,0),
    done=lists.reduce((sum,list)=>sum+list.filter(t=>t.d).length,0),
    duration=timed.reduce((sum,t)=>sum+mn(t.e)-mn(t.s),0);
  const add=k=>`<div class="boardAdd"><input class="bin" maxlength="140" data-c="${k}" placeholder="${tr("Add task")}" aria-label="${tr("Add task to")} ${k}" autocomplete="off"><button data-do="boardAdd" data-c="${k}" aria-label="${tr("Add task to")} ${k}">${ic("plus")}</button></div>`;
  const heads=dates.map((k,i)=>`<div class="week-head ${k===TODAY?"now":""}"><button class="week-date" data-a="go" data-k="${k}" ${k===TODAY?'aria-current="date"':""} aria-label="${tr("Open")} ${k}"><span>${DOW[i].slice(0,3)}</span><b>${parse(k).getDate()}</b></button><small>${lists[i].filter(t=>t.s&&t.e).length ? fd(lists[i].reduce((sum,t)=>sum+(t.s&&t.e?mn(t.e)-mn(t.s):0),0)) : "—"}</small><button class="week-plus" data-do="weekNew" data-c="${k}" data-m="540" aria-label="${tr("Add task to")} ${k}" title="${tr("Add task to")} ${k}">${ic("plus")}</button></div>`).join("");
  const untimed=dates.map((k,i)=>`<section class="week-untimed dcol ${k===TODAY?"now":""}" data-c="${k}" aria-label="${tr("Anytime")} ${k}">${add(k)}<div class="dl">${lists[i].filter(t=>!t.s || !t.e).map(t=>boardTask(t,k)).join("")}</div></section>`).join("");
  const labels=Array.from({length:24},(_,h)=>`<div>${hm(h*60)}</div>`).join("");
  const lanes=dates.map((k,i)=>{
    const slots=Array.from({length:24},(_,h)=>`<button type="button" class="week-slot" tabindex="-1" data-do="weekNew" data-c="${k}" data-m="${h*60}" aria-label="${tr("Add task at")} ${k}, ${hm(h*60)}"><span aria-hidden="true">+${hm(h*60)}</span></button>`).join("");
    const blocks=weekLayout(lists[i]).map(x=>{
      const t=x.t, short=x.e-x.s<44 || (x.lanes>1 && x.e-x.s<60), key=`data-c="${k}" data-i="${t.id}"`, title=esc(t.t);
      const warning=x.conflict?" · "+tr("Time conflict"):"";
      return `<article class="week-block k${t.c} ${t.d?"dn":""} ${short?"compact":""} ${x.conflict?"conflict":""}" draggable="true" ${key} style="top:${x.s/14.4}%;height:${(x.e-x.s)/14.4}%;left:calc(${100*x.lane/x.lanes}% + 3px);width:calc(${100/x.lanes}% - 6px)"><button class="ck" data-a="bt" ${key} aria-pressed="${!!t.d}" aria-label="${tr("Toggle")} ${title}">${t.d?CK:""}</button><button class="week-block-edit" type="button" data-do="weekEdit" data-c="${k}" data-id="${t.id}" title="${title} · ${t.s}–${t.e}${warning}" aria-label="${tr("Edit task")}: ${title}, ${k}, ${t.s}–${t.e}${warning}${taskExtrasLabel(t)}"><strong><span class="week-conflict-mark" aria-hidden="true">${ic("conflict")}</span>${title}${taskExtras(t)}</strong><small>${x.lanes>1?t.s:t.s+"–"+t.e}</small></button><button type="button" class="week-resize-handle" ${key} aria-label="${tr("Resize end time")}: ${title}, ${t.e}. ${tr("Drag or use Up and Down arrows.")}" title="${tr("Resize end time")}"></button></article>`;
    }).join("");
    const marker=k===TODAY?`<div class="week-now" aria-hidden="true" style="top:${nowM()/14.4}%"><span>${hm(nowM())}</span></div>`:"";
    return `<div class="week-lane ${k===TODAY?"now":""}" data-week-date="${k}">${slots}${blocks}${marker}<div class="week-drop-preview" hidden></div></div>`;
  }).join("");
  const backlog = S.inbox?.length ? `<section class="dcol backlog" data-c="inbox"><h2>${tr("Backlog (")}${S.inbox.length})</h2>${add("inbox")}<div class="dl">${S.inbox.map(t=>boardTask(t,"inbox",W)).join("")}</div></section>` : "";
  return `<section class="week-card card">
    <div class="week-summary"><div><h2>${tr("Time blocks")}</h2><p>${tr("Plan your week hour by hour")}</p></div><div class="week-count"><span><b>${fd(duration)}</b> ${tr("planned")}</span><span><b>${done}/${total}</b> ${tr("done")}</span></div><span class="week-scroll-hint">${tr("Swipe sideways to see the entire week")} ↔</span></div>
    <div class="week-scroll" data-week="${W}" role="region" aria-label="${tr("Weekly planner")}" tabindex="0">
      <div class="week-grid"><div class="week-corner" aria-hidden="true">${ic("clock")}</div>${heads}
      <div class="week-axis week-any">${tr("Anytime")}</div>${untimed}
      <div class="week-axis week-hours" aria-hidden="true">${labels}</div>${lanes}</div>
    </div>
    <div class="week-footer"><div class="week-legend">${CATS.map(([label],i)=>`<span class="k${i}"><i class="kd"></i>${label}</span>`).join("")}<span class="week-conflict-legend">${ic("conflict")}${tr("Time conflict")}</span></div><span>${tr("Click to add. Drag to move, pull the bottom edge to resize.")}</span></div>
  </section>${backlog}`;
}
function initWeekTimeline(position) {
  const scroll=document.querySelector(".week-scroll");
  if(!scroll) return;
  const same=position?.week===scroll.dataset.week;
  if(same) {scroll.scrollLeft=position.x;scroll.scrollTop=position.y;return;}
  const lane=scroll.querySelector(".week-lane");
  const head=scroll.querySelector(".week-head");
  if(!lane||!head) return;
  const entries=[...scroll.querySelectorAll(".week-block")];
  const earliest=entries.reduce((n,x)=>Math.min(n,parseFloat(x.style.top)*14.4),420);
  scroll.scrollTop=Math.max(0,Math.round(lane.clientHeight*(earliest-60)/1440));
  const today=scroll.querySelector(".week-lane.now");
  if(today && scroll.scrollWidth>scroll.clientWidth) scroll.scrollLeft=Math.max(0,today.offsetLeft-scroll.clientWidth/2+today.clientWidth/2);
}
let weekDrag=null;
function clearWeekDrag() {
  weekDrag=null;
  document.querySelectorAll(".week-block.week-dragging").forEach(el=>el.classList.remove("week-dragging"));
  document.querySelectorAll(".week-drop-preview").forEach(el=>el.hidden=true);
}
function weekDropTime(e,lane,duration,offset) {
  const box=lane.getBoundingClientRect(), raw=(e.clientY-box.top)/box.height*1440-offset;
  return Math.max(0,Math.min(Math.floor((1439-duration)/15)*15,Math.round(raw/15)*15));
}
document.addEventListener("dragstart",e=>{
  const block=e.target.closest?.(".week-block");
  if(!block||!dataAvailable()) return;
  if(weekResize || e.target.closest?.(".week-resize-handle")) { e.preventDefault(); return; }
  const {c,i}=block.dataset,t=S.tasks[c]?.find(t=>t.id==i);
  if(!t?.s||!t.e) return;
  const lane=block.closest(".week-lane"),box=lane.getBoundingClientRect();
  weekDrag={c,i,epoch:profileEpoch,offset:Math.max(0,Math.min(mn(t.e)-mn(t.s),(e.clientY-box.top)/box.height*1440-mn(t.s)))};
  e.dataTransfer.effectAllowed="move";
  e.dataTransfer.setData("text/plain","Orbita weekly task");
  block.classList.add("week-dragging");
});
document.addEventListener("dragend",clearWeekDrag);
function activeWeekDrag(){
  if(!dataAvailable()) return null;
  if(weekDrag?.epoch===profileEpoch) return weekDrag;
  const board=document.querySelector(".pt.dragging");
  return board ? {c:board.dataset.c,i:board.dataset.i,offset:0,epoch:profileEpoch} : null;
}
function weekDragTarget(e){
  const lane=e.target.closest?.(".week-lane"), source=activeWeekDrag();
  if(!lane||!source||!validDate(lane.dataset.weekDate)) return null;
  const t=(source.c==="inbox"?S.inbox:S.tasks[source.c])?.find(t=>t.id==source.i);
  if(!t) return null;
  const duration=t.s&&t.e?mn(t.e)-mn(t.s):60;
  if(!Number.isFinite(duration)||duration<=0||duration>1439) return null;
  const start=weekDropTime(e,lane,duration,source.offset);
  return {lane,source,t,start,duration};
}
document.addEventListener("dragover",e=>{
  const target=weekDragTarget(e);
  for(const preview of document.querySelectorAll(".week-drop-preview")) preview.hidden=preview.parentElement!==target?.lane;
  if(!target) return;
  e.preventDefault();
  e.dataTransfer.dropEffect="move";
  const {lane,start,duration}=target,preview=lane.querySelector(".week-drop-preview");
  preview.style.top=start/14.4+"%";
  preview.style.height=duration/14.4+"%";
  preview.textContent=hm(start)+"–"+hm(start+duration);
});
document.addEventListener("dragleave",e=>{
  const lane=e.target.closest?.(".week-lane");
  if(lane&&!(e.relatedTarget instanceof Node && lane.contains(e.relatedTarget))) lane.querySelector(".week-drop-preview").hidden=true;
});
document.addEventListener("drop",e=>{
  const target=weekDragTarget(e);
  if(!target) return;
  e.preventDefault();
  const {lane,source,t,start,duration}=target,to=lane.dataset.weekDate;
  const s=hm(start),end=hm(start+duration);
  clearWeekDrag();clearBoardDrag();
  if(source.c===to && t.s===s && t.e===end) return;
  const snap=JSON.stringify(S);
  if(source.c!==to) bmove(source.c,source.i,to);
  t.s=s;t.e=end;delete t.sample;
  save();render();toast(tr("Task rescheduled"),snap);
});

// A resize is UI-only until released. It updates one occurrence and never rewrites its recurrence.
let weekResize=null, weekResizeClickGuard=null;
function weekEndOnGrid(start, raw) {
  // The existing timed-task format ends at 23:59, not 24:00.
  const minimum=Math.min(1439,Math.ceil((start+15)/15)*15);
  return Math.max(minimum,Math.min(1439,Math.round(raw/15)*15));
}
function weekProposedEnd(state,raw) {
  const end=weekEndOnGrid(state.start,raw);
  // A pre-existing sub-15-minute block may be expanded, but shrinking it must not expand it.
  return raw<state.end && end>state.end ? state.end : end;
}
function clearWeekResize(release=true) {
  const state=weekResize;
  if(!state) return;
  weekResize=null;
  cancelAnimationFrame(state.frame);
  const {block,handle,pointer}=state;
  if(state.moved) weekResizeClickGuard={c:state.c,i:state.i,until:performance.now()+350};
  block.style.height=state.height;
  block.draggable=true;
  block.classList.remove("week-resizing");
  block.classList.toggle("conflict",state.conflict);
  delete block.dataset.resizeLabel;
  if(release && handle.hasPointerCapture?.(pointer)) handle.releasePointerCapture(pointer);
}
function weekResizeSource(handle) {
  const block=handle.closest(".week-block"), lane=block?.closest(".week-lane");
  if(!block||!lane||!dataAvailable()||view!=="month"||mv!=="week") return null;
  const {c,i}=block.dataset,t=S.tasks[c]?.find(t=>String(t.id)===i);
  if(!t?.s||!t.e||t.s>=t.e) return null;
  return {block,lane,c,i,t,start:mn(t.s),end:mn(t.e),epoch:profileEpoch,handle};
}
function weekResizeCurrent(state) {
  return state.epoch===profileEpoch && dataAvailable() && view==="month" && mv==="week" &&
    S.tasks[state.c]?.find(t=>String(t.id)===state.i)===state.t &&
    mn(state.t.s||"")===state.start && mn(state.t.e||"")===state.end;
}
function commitWeekResize(state,end) {
  if(!weekResizeCurrent(state)||end===state.end||end<=state.start||end>1439) return;
  const snap=JSON.stringify(S);
  state.t.e=hm(end);
  delete state.t.sample;
  save();
  render();
  toast(tr("Task duration updated"),snap);
  document.querySelector(`.week-resize-handle[data-c="${state.c}"][data-i="${state.i}"]`)?.focus({preventScroll:true});
}
function weekPointerMinute(lane,y) {
  const rect=lane.getBoundingClientRect();
  return (y-rect.top)/rect.height*1440;
}
function paintWeekResize(state) {
  const raw=weekPointerMinute(state.lane,state.y)-state.offset;
  if(!Number.isFinite(raw)) return;
  state.next=weekProposedEnd(state,raw);
  state.block.style.height=(state.next-state.start)/14.4+"%";
  state.block.dataset.resizeLabel=hm(state.start)+"–"+hm(state.next);
  state.block.classList.toggle("conflict",weekHasConflict(S.tasks[state.c]||[],state.start,state.next,state.t.id));
}
function weekResizeFrame() {
  const state=weekResize;
  if(!state) return;
  state.frame=0;
  if(!state.block.isConnected||!weekResizeCurrent(state)) {clearWeekResize();return;}
  if(!state.moved) return;
  const scroll=state.lane.closest(".week-scroll"), rect=scroll.getBoundingClientRect();
  // Sticky labels still permit scrolling when a held pointer reaches an edge.
  const threshold=42, top=rect.top+62;
  let speed=0;
  if(state.y>rect.bottom-threshold) speed=Math.min(14,Math.max(2,(state.y-rect.bottom+threshold)/3));
  else if(state.y<top+threshold) speed=-Math.min(14,Math.max(2,(top+threshold-state.y)/3));
  if(speed) scroll.scrollTop+=speed;
  paintWeekResize(state);
  if(speed && (speed<0?scroll.scrollTop>0:scroll.scrollTop+scroll.clientHeight<scroll.scrollHeight-1))
    state.frame=requestAnimationFrame(weekResizeFrame);
}
document.addEventListener("pointerdown",e=>{
  const handle=e.target.closest?.(".week-resize-handle");
  if(!handle||e.button!==0||!e.isPrimary||weekResize||weekDrag||document.querySelector(".pt.dragging")) return;
  const source=weekResizeSource(handle);
  if(!source) return;
  if(e.pointerType==="mouse") e.preventDefault();
  const {block,lane}=source;
  handle.focus({preventScroll:true});
  // Stop native drag from the draggable parent while pointer capture owns the grip.
  block.draggable=false;
  weekResize={...source,pointer:e.pointerId,startY:e.clientY,y:e.clientY,moved:false,next:source.end,
    offset:weekPointerMinute(lane,e.clientY)-source.end,height:block.style.height,conflict:block.classList.contains("conflict"),frame:0};
  block.classList.add("week-resizing");
  try {handle.setPointerCapture(e.pointerId);} catch {}
},true);
document.addEventListener("pointermove",e=>{
  const state=weekResize;
  if(!state||state.pointer!==e.pointerId) return;
  if(!state.block.isConnected||!weekResizeCurrent(state)) {clearWeekResize();return;}
  if(e.pointerType==="mouse") e.preventDefault();
  state.y=e.clientY;
  if(Math.abs(state.y-state.startY)>=3) state.moved=true;
  if(!state.moved) return;
  paintWeekResize(state);
  if(!state.frame) state.frame=requestAnimationFrame(weekResizeFrame);
},{capture:true,passive:false});
document.addEventListener("pointerup",e=>{
  const state=weekResize;
  if(!state||state.pointer!==e.pointerId) return;
  if(e.pointerType==="mouse") e.preventDefault();
  if(weekResizeCurrent(state)&&state.moved) {
    state.y=e.clientY;
    paintWeekResize(state);
  }
  clearWeekResize(false); // pointerup releases capture automatically.
  const apply=()=>{
    if(state.moved) commitWeekResize(state,state.next);
    else if(weekResizeCurrent(state)&&!document.querySelector("dialog[open]")) {
      openEd(state.i,null,null,state.c);
      $("ee")?.focus({preventScroll:true});
    }
  };
  // Let the browser finish the touch sequence before replacing the captured node.
  if(e.pointerType==="touch") setTimeout(apply,0); else apply();
},true);
for(const event of ["pointercancel","lostpointercapture"]) document.addEventListener(event,e=>{
  if(weekResize?.pointer===e.pointerId) clearWeekResize();
},true);
document.addEventListener("keydown",e=>{
  const handle=e.target.closest?.(".week-resize-handle");
  if(!handle||!["ArrowUp","ArrowDown"].includes(e.key)) return;
  const state=weekResizeSource(handle);
  if(!state) return;
  e.preventDefault();
  const raw=e.key==="ArrowDown"?Math.ceil((state.end+1)/15)*15:Math.floor((state.end-1)/15)*15;
  commitWeekResize(state,weekProposedEnd(state,raw));
});
document.addEventListener("click",e=>{
  const handle=e.target.closest?.(".week-resize-handle");
  if(!handle) return;
  e.preventDefault();
  const guard=weekResizeClickGuard;
  if(document.querySelector("dialog[open]") || (guard && guard.c===handle.dataset.c && guard.i===handle.dataset.i && performance.now()<guard.until)) return;
  const state=weekResizeSource(handle);
  if(state) {
    openEd(state.i,null,null,state.c);
    $("ee")?.focus({preventScroll:true});
  }
});

window.addEventListener("blur",()=>clearWeekResize());
window.addEventListener("resize",()=>clearWeekResize());
