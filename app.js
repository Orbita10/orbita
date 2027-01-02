const CK = '<svg viewBox="0 0 12 12"><path d="M2.6 6.3 5 8.7l4.4-5"/></svg>',
  XI = '<svg viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
  CL = '<svg viewBox="0 0 16 16"><path d="m10 3-5 5 5 5"/></svg>',
  CR = '<svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>',
  LO = '<svg viewBox="0 0 24 24"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/></svg>',
  UI = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
const I = {
  flame:
    '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.4 1 2 2 2-.5-3 .5-5 1-8z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  tune: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  goals:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  month:
    '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  habits:
    '<svg viewBox="0 0 24 24"><path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
  sleep: '<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  insights: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18M7 15l4-4 3 3 5-6"/></svg>',
  theme:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/></svg>',
  clear: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
};
// Use a new, exclusively guest-owned key. Older Orbita builds could put signed-in
// snapshots in orbit-v2, so never auto-load or merge that legacy key.
const K = "orbit-guest-v3",
  LEGACY_GUEST_KEY = "orbit-v2",
  MON = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  MONG = MON,
  DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  DF = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  CATS = [
    ["Work", "var(--c0)"],
    ["Study", "var(--c1)"],
    ["Health", "var(--c2)"],
    ["Home", "var(--c3)"],
  ],
  MOODS = ["1", "2", "3", "4", "5"];
const pad = (n) => String(n).padStart(2, "0"),
  iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()),
  parse = (s) => {
    const [a, b, c] = s.split("-");
    return new Date(+a, +b - 1, +c);
  },
  esc = (s) =>
    s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let TODAY = iso(new Date()),
  S, guestRecovery = false, guestUnsaved = false,
  view = "today",
  day = TODAY,
  ym = day.slice(0, 7);
// Guest storage is durable but independent of accounts. The legacy key is kept
// untouched as a manual backup; it is not part of the active guest profile.
function loadGuest() {
  seed();
  guestRecovery = guestUnsaved = false;
  try {
    const raw = localStorage.getItem(K);
    if (raw !== null) {
      try { S = parsePlan(raw); }
      catch { guestRecovery = true; }
    } else if (!FB_CONFIG) installStarter();
  } catch { document.getElementById("warning").hidden = false; }
  if (!Number.isSafeInteger(S.ts) || S.ts > Date.now() + MAX_CLOCK_SKEW) S.ts = 1;
}
if (authPhase === "guest") loadGuest();
else seed();
function persist() {
  if (authPhase !== "guest" || user) return;
  guestUnsaved = true;
  if (guestRecovery) return;
  try {
    const raw = JSON.stringify(S);
    parsePlan(raw);
    localStorage.setItem(K, raw);
    guestUnsaved = false;
    const warning = document.getElementById("warning");
    if (warning) warning.hidden = true;
  } catch {
    const warning = document.getElementById("warning");
    if (warning) warning.hidden = false;
  }
}
function save() {
  if (!dataAvailable()) return;
  const undo = document.getElementById("toast");
  if (undo?._s && undo._after !== JSON.stringify(S)) {
    undo.className = "";
    undo._s = null;
  }
  const now = Date.now();
  S.ts = Math.max(now, Number.isSafeInteger(S.ts) && S.ts <= now + MAX_CLOCK_SKEW ? S.ts + 1 : 0);
  persist();
  push();
}

function downloadBackup(raw, name) {
  const url = URL.createObjectURL(new Blob([raw], {type:"application/json"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function hasLegacyGuestBackup() {
  if (user || authPhase !== "guest") return false;
  try { return localStorage.getItem(LEGACY_GUEST_KEY) !== null; } catch { return false; }
}

function seed() {
  S = { tasks: {}, habits: [], hab: {}, notes: {}, mood: {}, id: 100, ts: 0 };
}
const pct = (k) => insightDay(k).rate;
const $ = (id) => document.getElementById(id);
function mCal() {
  const [y, m] = ym.split("-").map(Number),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    n = new Date(y, m, 0).getDate();
  let cells = DOW.map((d) => `<div class="dw">${d}</div>`).join(""),
    tot = 0, dn = 0, sum = 0, cnt = 0, best = null, st = 0, bs = 0;
  const end = Math.ceil((n + off) / 7) * 7 - off;
  for (let d = 1 - off; d <= end; d++) {
    const k = shift(ym + "-01", d - 1),
      adjacent = d < 1 || d > n,
      L = previewTasks(k),
      x = L.filter((t) => t.d).length,
      p = L.length ? x / L.length : 0;
    if (!adjacent && L.length) {
      tot += L.length;
      dn += x;
      sum += p;
      cnt++;
      if (!best || p > best[1]) best = [d, p];
      if (p >= 0.7) {
        st++;
        bs = Math.max(bs, st);
      } else st = 0;
    } else st = 0;
    const preview = L.slice(0, 2).map(t =>
      `<span class="k${t.c} ${t.d ? "finished" : ""}" title="${esc(t.t)}"><i class="kd"></i>${esc(t.t)}</span>`
    ).join("");
    const percent = Math.round(p * 100);
    cells += `<button class="cell${k === TODAY ? " now" : ""}${adjacent ? " adjacent" : ""}${p === 1 ? " complete" : ""}"
      data-a="go" data-k="${k}" aria-label="${k}, ${x} ${tr("of")} ${L.length} ${tr("tasks complete")}" ${k === TODAY ? 'aria-current="date"' : ""}>
      <span class="dateNum">${parse(k).getDate()}</span>
      ${L.length ? `<span class="preview">${preview}</span><small title="${percent}${tr("% complete")}">
      <span class="cellMeter"><i style="width:${percent}%"></i></span>${x}/${L.length}</small>` : ""}
    </button>`;
  }
  return `<div class="monthTotals">
      <div>${tr("Completed")}<b>${dn}/${tot}</b></div>
      <div>${tr("Average day")}<b>${cnt ? Math.round((sum / cnt) * 100) + "%" : "—"}</b></div>
      <div title="${tr("Consecutive days with at least 70% of tasks completed")}">${tr("Best streak")}<b>${bs}${tr(" d")}</b></div>
      <div>${tr("Best day")}<b>${best ? MON[m - 1].slice(0, 3) + " " + best[0] : "—"}</b></div>
    </div><div class="cal">${cells}</div>`;
}
let mv = (() => {
    try {
      const v = localStorage.getItem("orbit-mv");
      if (v == "week") return v;
      if (v == "custom") {
        localStorage.setItem("orbit-mv", "week");
        return "week";
      }
    } catch (e) {}
    return "cal";
  })(),
  pmv = 0,
  swp = false,
  ws = null,
  hr = "30",
  hsel = null;
const MVI = { cal: 0, week: 1 },
  wsOf = (k) => shift(k, -((parse(k).getDay() + 6) % 7)),
  WS = () => ws || (ws = wsOf(day));
const bl = (c) => (c == "inbox" ? (S.inbox = S.inbox || []) : (S.tasks[c] = S.tasks[c] || [])),
  bget = (c, i) => bl(c).find((t) => t.id == i);
function bdel(c, i) {
  const L = bl(c),
    x = L.findIndex((t) => t.id == i);
  if (x < 0) return null;
  const t = L.splice(x, 1)[0];
  if (t.rid && c != "inbox") (S.skip = S.skip || {})[t.rid + "|" + c] = 1;
  return t;
}
function bmove(c, i, to) {
  if (!to || to == c) return;
  const t = bdel(c, i);
  if (!t) return;
  delete t.rid;
  bl(to).push(t);
}
function mTitle() {
  const [y, m] = ym.split("-").map(Number);
  if (mv == "cal") return MON[m - 1] + " " + y;
  const a = parse(WS()),
    b = parse(shift(WS(), 6)),
    f = (d) => {
      const month = MON[d.getMonth()].slice(0, 3);
      return orbitLanguage === "en" ? month + " " + d.getDate() : d.getDate() + " " + month;
    },
    year = (d) => (orbitLanguage === "en" ? ", " : " ") + d.getFullYear();
  return f(a) + (a.getFullYear() !== b.getFullYear() ? year(a) : "") + " – " + f(b) + year(b);
}
function boardTask(t, k, next) {
  const a = `data-c="${k}" data-i="${t.id}"`;
  const move = (date, label, arrow) => date
    ? `<button data-a="bm" ${a} data-to="${date}" aria-label="${label}" title="${tr("Move to")} ${date}">${arrow}</button>` : "";
  return `<div class="pt k${t.c} ${t.d ? "dn" : ""}" draggable="true" ${a}>
    <button class="ck" data-a="bt" ${a} aria-label="${tr("Complete")} ${esc(t.t)}" aria-pressed="${!!t.d}">${t.d ? CK : ""}</button>
    ${validDate(k) ? `<button type="button" class="pn week-untimed-edit" data-do="weekEdit" data-c="${k}" data-id="${t.id}">${esc(t.t)}${taskExtras(t)}</button>` : `<span class="pn">${esc(t.t)}${taskExtras(t)}</span>`}
    <small><i class="kd"></i>${CATS[t.c][0]}${t.s ? `<time>${t.s}</time>` : ""}</small>
    <span class="pm">${k==="inbox"?move(next,tr("Move later"),CR):""}
    <button data-a="bx" ${a} aria-label="${tr("Delete")} ${esc(t.t)}" title="${tr("Delete")}">${XI}</button></span>
  </div>`;
}
function mBoard() { return weekTimeline(); }
function addBoardTask(input) {
  const title = input.value.trim(), k = input.dataset.c;
  if (!title) return input.focus();
  bl(k).push({ id: S.id++, t: title, c: 0, d: false });
  input.value = "";
  save();
  render();
  document.querySelector(`.bin[data-c="${k}"]`)?.focus();
}
function vMonth() {
  const body = mv == "cal" ? mCal() : mBoard(),
    sw = swp,
    ip = pmv;
  swp = false;
  pmv = MVI[mv];
  return `<div class="hd ${mv==="week"?"week-planner-head":""}"><div><h1>${mTitle()}</h1></div><div class="ctl"><div class="seg3" style="--i:${MVI[mv]};--from:${ip}" role="tablist" aria-label="${tr("Planner view")}">${[
    ["cal", tr("Calendar")],
    ["week", tr("Week")],
  ]
    .map(
      ([v, l]) =>
        `<button role="tab" aria-selected="${mv == v}" class="${mv == v ? "on" : ""}" data-a="mvv" data-v="${v}">${l}</button>`,
    )
    .join(
      "",
    )}</div><div class="nav">${mv == "cal" ? `<button data-a="mp" aria-label="${tr("Previous month")}">${CL}</button><button data-a="mn" aria-label="${tr("Next month")}">${CR}</button>` : `<button data-a="wp" aria-label="${tr("Previous")}">${CL}</button><button data-a="wt">${tr("This week")}</button><button data-a="wn" aria-label="${tr("Next")}">${CR}</button>`}</div></div>${mv==="week"?weekFocusButton():""}</div><div class="mvw ${sw ? "swap" : ""}">${body}</div>`;
}
function vHabits() {
  const o = hmo();
  if (!S.habits.some((h) => h.id == hsel)) hsel = S.habits[0]?.id ?? null;
  const header = `<div class="hd"><h1>${tr("Habits")}</h1><div class="nav"><button data-a="mp" aria-label="${tr("Previous month")}">${CL}</button><span>${MON[o.m - 1]} ${o.y}</span><button data-a="mn" aria-label="${tr("Next month")}">${CR}</button></div><button class="primary mint-action" id="hi" data-do="newHabit">${ic("plus")}${tr("Add habit")}</button></div>`;
  if (!S.habits.length)
    return header + `<section class="card habits-empty">${ic("habits")}<h2>${tr("Start with one habit")}</h2><p>${tr("Choose the days you want to practice. Each check-in updates your consistency chart.")}</p><button class="primary" data-do="newHabit">${ic("plus")}${tr("Add your first habit")}</button></section>`;
  const rows = S.habits.map((h) => {
    let dots = "";
    for (let d = 1; d <= o.n; d++) {
      const k = ym + "-" + pad(d),
        on = S.hab[h.id + "|" + k],
        scheduled = hSch(h, k),
        label = esc(h.n) + ", " + MON[o.m - 1] + " " + d,
        status = on ? tr("Done") : !scheduled ? tr("Not scheduled") : k > TODAY ? tr("Upcoming") : tr("Not done");
      dots += `<button class="hdot trackDot ${on ? "on" : ""} ${k == TODAY ? "now" : ""} ${scheduled ? "" : "off"}" data-a="hb" data-h="${h.id}" data-k="${k}" ${k > TODAY || !scheduled ? "disabled" : ""} aria-pressed="${!!on}" aria-label="${label}" title="${label} · ${status}${h.daily?" · "+habitQuantity(h,k)+" "+esc(h.unit):""}"><span>${d}</span></button>`;
    }
    return `<div class="hrow" style="--hc:${hcol(h)}"><div class="hm">${hmH(h)}</div><div class="hg" style="--n:${o.n}">${dots}</div><button class="x" data-a="dh" data-h="${h.id}" aria-label="${tr("Delete")} ${esc(h.n)}" title="${tr("Delete habit")}">${XI}</button></div>`;
  }).join("");
  return header + `<div id="hsum">${hsumH()}</div><section class="card radw" id="rad">${radH()}</section>
  <section class="card hl"><div class="pair"><h2>${tr("Monthly tracker")}</h2><span class="mu">${MON[o.m - 1]} ${o.y}</span></div>${rows}</section>`;
}
let lv = "";
let appearanceMotion, appearanceRevealUnavailable = false;
function motionAllowed() {
  return !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function stopAppearanceMotion() {
  // Finish any queued update once before starting another. No click is lost.
  const motion = appearanceMotion;
  if (!motion) return;
  try { motion.transition?.skipTransition(); } catch {}
  try { motion.apply(); } finally { motion.cleanup(); }
}
function changeAppearance(button, update) {
  // Take the origin before a pending update can replace the pressed element.
  const box = button?.isConnected && button.getBoundingClientRect();
  const root = document.documentElement;
  const interrupted = !!appearanceMotion;
  stopAppearanceMotion();
  // A new click interrupts the running reveal, and takes effect immediately.
  // No queue of captured frames, no lost or delayed final preference.
  if (interrupted || !motionAllowed() || !box || appearanceRevealUnavailable || typeof document.startViewTransition !== "function") {
    // Apply the final colors as a single style update on non-reveal paths.
    root.classList.add("theme-reveal");
    try { update(); void root.offsetWidth; }
    finally { root.classList.remove("theme-reveal"); }
    return;
  }
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y))) + 2;
  root.style.setProperty("--wipe-x", x+"px");
  root.style.setProperty("--wipe-y", y+"px");
  root.style.setProperty("--wipe-r", radius+"px");
  root.classList.add("theme-reveal");
  const previousTheme = root.dataset.theme;
  let applied = false;
  const motion = appearanceMotion = {
    apply() {
      if (applied) return;
      applied = true;
      update();
      // On the return to dark, shrink the old light snapshot into the control.
      root.classList.toggle("theme-reveal-in", previousTheme === "light" && root.dataset.theme === "dark");
      // Finish synchronous style calculations while color interpolation is disabled.
      void root.offsetWidth;
    },
    cleanup() {
      clearTimeout(motion.startTimer);
      clearTimeout(motion.finishTimer);
      if (appearanceMotion !== motion) return;
      appearanceMotion = null;
      root.classList.remove("theme-reveal", "theme-reveal-in");
      for (const key of ["--wipe-x","--wipe-y","--wipe-r"]) root.style.removeProperty(key);
    }
  };
  try {
    motion.transition = document.startViewTransition(() => motion.apply());
    // The browser's rendering pipeline may decline a snapshot (hidden tab, resize,
    // unsupported renderer). Its promise must never gate a setting change.
    const fallback = () => {
      if (appearanceMotion !== motion) return;
      // Do not ask a declined or stalled renderer to capture on every click.
      appearanceRevealUnavailable = true;
      stopAppearanceMotion();
    };
    motion.startTimer = setTimeout(fallback, 170);
    motion.transition.ready.then(() => {
      clearTimeout(motion.startTimer);
      if (appearanceMotion === motion) motion.finishTimer = setTimeout(fallback, 650);
    }, fallback);
    motion.transition.finished.then(motion.cleanup, fallback);
  } catch {
    appearanceRevealUnavailable = true;
    stopAppearanceMotion();
  }
}
matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", () => {
  if (!motionAllowed()) stopAppearanceMotion();
});
document.addEventListener?.("visibilitychange", () => {
  if (document.hidden) stopAppearanceMotion();
});
// Only the same day/board and same profile may animate between renders.
let renderedMotionContext = "";
function listMotionNodes() {
  const result = new Map();
  for (const row of document.querySelectorAll(".agenda .task, .mvw .pt, .week-block")) {
    const id = row.dataset.i || row.querySelector("[data-a=tg]")?.dataset.i;
    if (id) result.set("task:"+id, row);
  }
  for (const el of document.querySelectorAll(".agenda .group h3, .agenda .routines, .agenda .wdg, .agenda #quick")) {
    result.set("section:"+el.className+":"+el.id, el);
  }
  return result;
}
function listMotionBefore(context) {
  if (!motionAllowed() || renderedMotionContext !== context) return null;
  const nodes = listMotionNodes();
  if (!nodes.size || nodes.size > 120) return null;
  return new Map([...nodes].map(([key,el])=>[key,el.getBoundingClientRect()]));
}
function listMotionAfter(before) {
  if (!before || !motionAllowed()) return;
  const nodes = listMotionNodes();
  if (nodes.size > 120) return;
  // Measure all new positions before starting any transform.
  const moved = [...nodes].map(([key,el])=>[key,el,el.getBoundingClientRect()]);
  const changed = nodes.size !== before.size || [...nodes.keys()].some(key=>!before.has(key));
  for (const [key,el,box] of moved) {
    if (!el.animate || box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) continue;
    const old = before.get(key);
    if (old) {
      const dx=old.x-box.x, dy=old.y-box.y;
      if (Math.abs(dx)+Math.abs(dy) > 1 && Math.abs(dx)<innerWidth && Math.abs(dy)<innerHeight)
        el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"none"}],{duration:230,easing:"cubic-bezier(.2,.72,.24,1)"});
    } else if (changed && key.startsWith("task:")) {
      el.animate([{opacity:0,transform:"translateY(-5px)"},{opacity:1,transform:"none"}],{duration:190,easing:"ease-out"});
    }
  }
}
function resetProfileUI() {
  stopAppearanceMotion();
  renderedMotionContext = "";
  clearWeekDrag();
  clearWeekResize();
  setWeekFocus(false,false);
  const dialog = $("modal");
  if (dialog.open) dialog.close();
  dialog.replaceChildren();
  $("app").replaceChildren();
  $("side").replaceChildren();
  $("toast")?.remove();
  clearTimeout(toastT);
  document.querySelectorAll(".confetti").forEach(el => el.remove());
  view = "profile";
  day = TODAY;
  ym = TODAY.slice(0,7);
  resetDay();
  ws = hsel = hed = ED = null;
  pp = {};
  tlk = lv = "";
  sh = 7.5;
  sel = TODAY;
  sy = +TODAY.slice(0,4);
  sMo = ym;
  sm = "year";
  hr = "30";
  wed = sed = false;
  swp = false;
  window.scrollTo(0,0);
}
function render() {
  clearWeekResize();
  if (!dataAvailable()) view = "profile";
  if (weekFocus && (view!=="month" || mv!=="week")) setWeekFocus(false,false);
  const motionContext = profileEpoch+":"+view+":"+(view==="today" ? day : view==="month" && mv==="week" ? "week:"+WS() : "");
  const listBefore = listMotionBefore(motionContext);
  renderedMotionContext = motionContext;
  const quickDraft = $("quickTitle")?.dataset.k === day ? $("quickTitle").value : "",
    previous = document.activeElement?.dataset;
  const activeKey = previous?.a ?? previous?.do;
  const boardDrafts = Array.from(document.querySelectorAll(".bin"), el => [el.dataset.c, el.value]);
  const board = document.querySelector(".board"),
    scrollBoard = board?.scrollLeft;
  const weekScroll = document.querySelector(".week-scroll");
  const weekPosition = weekScroll ? {week:weekScroll.dataset.week,x:weekScroll.scrollLeft,y:weekScroll.scrollTop} : null;
  side();
  const A = $("app"),
    tw0 = document.querySelector(".tlw"),
    tws = tw0 ? tw0.scrollTop : null,
    o = document.querySelector(".sc"),
    x = o ? o.scrollLeft : 0,
    key = view + sy + sm,
    fresh = lv != key,
    viewChanged = A.dataset.v && A.dataset.v !== view && A.firstElementChild;
  lv = key;
  A.dataset.v = view;
  A.innerHTML =
    '<div class="pg">' +
    (view !== "theme" ? languageShortcut("mobile") : "") +
    (view == "today"
      ? vToday()
      : view == "month"
        ? vMonth()
        : view == "sleep"
          ? vSleep()
          : view == "theme"
            ? vTheme()
            : view == "profile"
              ? vProfile()
              : view == "insights"
              ? vInsights()
              : view == "goals"
                ? vGoals()
                : vHabits()) +
    "</div>";
  // Animate a new page, not the full DOM replacement on every edit.
  if (viewChanged) {
    A.firstElementChild.classList.add("motion-enter");
    document.querySelector(".side .nv.on")?.classList.add("motion-nav");
  }
  if (view === "today") initPlanet();
  if (view === "goals") initGoalCalendar();
  if (view === "month" && mv === "week") initWeekTimeline(weekPosition);
  if (view === "insights") initInsightTrend();
  if ($("quickTitle") && quickDraft && $("quickTitle").dataset.k === day)
    $("quickTitle").value = quickDraft;
  if (board && document.querySelector(".board"))
    document.querySelector(".board").scrollLeft = scrollBoard;
  for (const [k, title] of boardDrafts) {
    const input = document.querySelector(`.bin[data-c="${k}"]`);
    if (input) input.value = title;
  }
  if (activeKey && previous && !document.querySelector("dialog[open]")) {
    const match = Array.from(document.querySelectorAll("[data-a],[data-do]")).find((el) =>
      Object.keys(previous).every((k) => previous[k] === el.dataset[k]),
    );
    match?.focus({ preventScroll: true });
  }
  const tw1 = document.querySelector(".tlw");
  if (tw1) {
    const k = day + tv;
    tw1.scrollTop = tws != null && tlk == k ? tws : +tw1.dataset.auto;
    tlk = k;
  }
  if (view === "sleep") initSleepMap(x, fresh);
  listMotionAfter(listBefore);
  statusUpdate();
}
function shift(k, v) {
  const d = parse(k);
  d.setDate(d.getDate() + v);
  return iso(d);
}
function ymShift(v) {
  const [y, m] = ym.split("-").map(Number),
    d = new Date(y, m - 1 + v, 1);
  ym = d.getFullYear() + "-" + pad(d.getMonth() + 1);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a,
    D = b.dataset;
  if (!dataAvailable() && !["so", "gi", "retry", "v", "guestLocal", "recoverCloud", "deleteAccount", "copyGuestPlan", "startFresh"].includes(a)) return;
  if (a === "v" && !dataAvailable() && D.v !== "profile") return;
  if (a == "v") {
    view = D.v;
    ws = null;
    if (view == "sleep" && S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
    if (view == "today") day = TODAY;
    else ym = day.slice(0, 7);
  } else if (a == "tg") {
    const t = S.tasks[day]?.find((t) => t.id == D.i);
    if (!t) return;
    t.d = !t.d;
    if (
      t.d &&
      S.tasks[day].every((x) => x.d) &&
      S.habits.filter((h) => hSch(h, day)).every((h) => S.hab[h.id + "|" + day])
    )
      setTimeout(confetti, 60);
  } else if (a == "pv") day = shift(day, -1);
  else if (a == "nx") day = shift(day, 1);
  else if (a == "td") day = TODAY;
  else if (a == "md") S.mood[day] = S.mood[day] == D.i ? undefined : +D.i;
  else if (a == "hb") {
    const h=S.habits.find(h=>h.id===Number(D.h));
    if(view==="habits" && h?.daily){openHabitQuantity(h.id,D.k);return}
    toggleHabit(D.h,D.k);
    if (view == "habits") {
      save();
      hUpd(D.h, b);
      return;
    }
  } else if (a == "dh") {
    const sn = JSON.stringify(S), epoch = profileEpoch;
    b.closest(".hrow").classList.add("out");
    setTimeout(() => {
      if (epoch !== profileEpoch || !dataAvailable()) return;
      S.habits = S.habits.filter((h) => h.id != D.h);
      clearHabitLogs(D.h);
      save();
      render();
      toast(tr("Habit deleted"), sn);
    }, 170);
    return;
  } else if (a == "mp") ymShift(-1);
  else if (a == "mn") ymShift(1);
  else if (a == "stt") stt();
  else if (a == "sq") sh = +D.v;
  else if (a == "undo") {
    const t = $("toast");
    if (t._s) {
      S = JSON.parse(t._s);
      t._s = null;
    }
    t.className = "";
  } else if (a == "sd" || a == "sdp" || a == "sdn") {
    selectNight(a === "sd" ? D.k : shift(sel, a === "sdp" ? -1 : 1));
  } else if (a == "sm") sh = Math.max(0, sh - 0.5);
  else if (a == "sp") sh = Math.min(24, sh + 0.5);
  else if (a == "ss") {
    (S.sleep = S.sleep || {})[sel] = sh;
    const tt = (S.sleepT || {})[sel];
    if (tt) {
      const m = sMin(tt);
      if (m == null || Math.round(m / 30) / 2 != sh) delete S.sleepT[sel];
    }
    toast(tr("Sleep saved"));
  } else if (a == "sx") {
    const sn = JSON.stringify(S);
    if (S.sleep) delete S.sleep[sel];
    if (S.sleepT) delete S.sleepT[sel];
    toast(tr("Entry deleted"), sn);
  } else if (a === "sleepShape") {
    if (view === "sleep" && sm === "year" && ["circle", "square"].includes(D.v)) {
      sleepShape = D.v;
      try { localStorage.setItem("orbit-sleep-shape", sleepShape); } catch {}
      render();
    }
    return;
  } else if (a == "sv") {
    sm = D.v;
    sMo = sel.slice(0, 7);
    sy = +sel.slice(0, 4);
  } else if (a == "yp" || a == "yn") {
    const v = a == "yp" ? -1 : 1;
    if (sm == "year") sy += v;
    else {
      const [y, m] = sMo.split("-").map(Number),
        d = new Date(y, m - 1 + v, 1);
      sMo = d.getFullYear() + "-" + pad(d.getMonth() + 1);
    }
  } else if (a == "rx") {
    stopRepeat(+D.r, day);
  } else if (a == "cv") {
    const sn = JSON.stringify(S);
    const prev = shift(TODAY, -1);
    for (const t of [...bl(prev)]) if (!t.d && !t.rid && !t.mv) bmove(prev, t.id, TODAY);
    toast(tr("Moved to today"), sn);
  } else if (a == "cs") {
    (S.tasks[shift(TODAY, -1)] || []).forEach((t) => {
      t.mv = 1;
    });
  } else if (a == "ex") {
    downloadBackup(JSON.stringify(S), "orbita-backup-" + TODAY + ".json");
    return;
  } else if (a == "deleteAccount") {
    confirmAccountDeletion();
    return;
  } else if (a == "exportPersonal") {
    personalExport();
    return;
  } else if (a == "recoverCloud") {
    if (cloudRecovery && isCurrent(cloudRecovery.epoch, cloudRecovery.uid))
      downloadBackup(cloudRecovery.raw, "orbita-cloud-recovery-" + TODAY + ".json");
    return;
  } else if (a == "recoverGuest") {
    if (authPhase === "guest" && !user && guestRecovery) {
      try {
        const raw = localStorage.getItem(K);
        if (raw !== null) downloadBackup(raw, "orbita-guest-recovery-" + TODAY + ".json");
      } catch { toast(tr("Legacy backup is unavailable.")); }
    }
    return;
  } else if (a == "legacyBackup") {
    // Never automatically load legacy data; export is an explicit local action.
    if (!user && authPhase === "guest") {
      try {
        const raw = localStorage.getItem(LEGACY_GUEST_KEY);
        if (raw) downloadBackup(raw, "orbita-legacy-local-backup-" + TODAY + ".json");
      } catch { toast(tr("Legacy backup is unavailable.")); }
    }
    return;
  } else if (a == "legacyDelete") {
    if (!user && authPhase === "guest") form(
      tr("Remove previous local backup?"),
      ("<p>"+tr("This only removes the old browser backup. Your current guest data and Google account are unchanged. Download the backup first if you need it.")+"</p>"),
      tr("Remove backup"),
      () => {
        try {
          localStorage.removeItem(LEGACY_GUEST_KEY);
          modal.close();
          render();
          toast(tr("Old local backup removed"));
        } catch { error(tr("Could not remove the local backup.")); }
      }
    );
    return;
  } else if (a == "im") {
    $("fi").click();
    return;
  } else if (a == "gi") {
    signIn();
    return;
  } else if (a == "copyGuestPlan" || a == "startFresh") {
    void chooseGuestTransfer(a === "copyGuestPlan");
    return;
  } else if (a == "so") {
    void signOut();
    return;
  } else if (a == "guestLocal") {
    openGuest();
    return;
  } else if (a == "retry") {
    void retrySync();
    return;
  } else if (a == "discardSignOut") {
    form(tr("Sign out without saving?"), ("<p>"+tr("Unsaved changes will be lost. Export a backup first if you want to keep them.")+"</p>"), tr("Sign out"), () => { modal.close(); void signOut(true); });
    return;
  } else if (a == "pr") {
    S.refl = S.refl || {};
    const c = S.refl[ym] || "";
    S.refl[ym] = (c ? c + "\n\n" : "") + D.t + ":\n";
  } else if (a == "mvv") {
    pmv = MVI[mv];
    mv = D.v;
    swp = true;
    try {
      localStorage.setItem("orbit-mv", mv);
    } catch (x) {}
  } else if (a == "wp" || a == "wn") ws = shift(WS(), a == "wp" ? -7 : 7);
  else if (a == "wt") ws = wsOf(TODAY);
  else if (a == "bt") {
    const t = bget(D.c, D.i);
    if (t) t.d = !t.d;
  } else if (a == "bx") {
    const sn = JSON.stringify(S);
    bdel(D.c, D.i);
    toast(tr("Task deleted"), sn);
  } else if (a == "bm") bmove(D.c, D.i, D.to);
  else if (a == "hsel" || a == "hr") {
    if (a === "hsel") hsel = +D.h;
    else hr = D.v;
    refreshRadar(b);
    return;
  } else if (a == "hdt") {
    toggleHabit(D.h,TODAY);
  } else if (a == "gt") {
    const g = (S.goals || []).find((x) => x.id == D.g);
    if (g && (g.criteria?.mode === "manual" || !g.criteria && !linkedGoalStats().has(g.id))) {
      g.d = !g.d;
      if (g.d) {
        g.prev = g.p;
        g.p = 100;
      } else g.p = g.prev || 0;
    }
  } else if (a == "gx") {
    const sn = JSON.stringify(S);
    S.goals = (S.goals || []).filter((x) => x.id != D.g);
    for (const list of [...Object.values(S.tasks), S.inbox || []])
      for (const t of list) if (String(t.goalId) === D.g) delete t.goalId;
    toast(tr("Goal deleted"), sn);
  } else if (a == "tv") {
    tvp = TVI[tv];
    tv = D.v;
    try {
      localStorage.setItem("orbit-tv", tv);
    } catch (x) {}
  } else if (a == "te") {
    openEd(D.i);
    return;
  } else if (a == "ns") {
    openEd(null, +D.m);
    return;
  } else if (a == "tsh") {
    const t = (S.tasks[day] || []).find((x) => x.id == D.i);
    if (t && t.s) {
      const v = +D.v,
        a1 = mn(t.s) + v,
        b1 = mn(t.e) + v;
      if (a1 >= 0 && b1 <= 1439) {
        t.s = hm(a1);
        t.e = hm(b1);
      }
    }
  } else if (a == "hsc") hed = hed == +D.h ? null : +D.h;
  else if (a == "hdw") {
    const h = S.habits.find((x) => x.id == +D.h),
      i = +D.d;
    if (h) {
      let ds = h.days || [0, 1, 2, 3, 4, 5, 6];
      ds = ds.includes(i)
        ? ds.length > 1
          ? ds.filter((x) => x != i)
          : ds
        : [...ds, i].sort((x, y) => x - y);
      h.days = ds.length == 7 ? undefined : ds;
    }
  } else if (a == "go") {
    day = D.k;
    view = "today";
  } else if (a == "tm") {
    changeAppearance(b, () => { setT(D.t); applyTheme(); render(); });
    return;
  } else return;
  if (
    ![
      "v",
      "pv",
      "nx",
      "td",
      "go",
      "mp",
      "mn",
      "tv",
      "mvv",
      "wp",
      "wn",
      "wt",
      "tm",
      "hsc",
      "sd",
      "sv",
      "sdp",
      "sdn",
      "stt",
      "sm",
      "sp",
      "yp",
      "yn",
      "sq",
      "wed",
      "sed",
    ].includes(a)
  )
    save();
  if (["v", "pv", "nx", "td", "go"].includes(a)) {
    resetDay();
    window.scrollTo(0, 0);
  }
  render();
  // Reuse the existing feedback class; match the actual control, not its neighbours.
  if (["tg", "bt", "md", "hb", "hdt", "sd", "gt", "tv", "sq"].includes(a)) {
    const p = Array.from(document.querySelectorAll("#app [data-a]"))
      .find(el => Object.keys(D).every(k => el.dataset[k] === D[k]));
    if (p) p.classList.add("pop");
  }
  if (a == "pr") {
    const q = $("mr");
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  }
});
document.addEventListener("input", (e) => {
  if (!dataAvailable() || !document.contains(e.target)) return;
  if (e.target.id == "nt") {
    S.notes[day] = e.target.value;
    save();
  }
  if (e.target.id == "mr") {
    (S.refl = S.refl || {})[ym] = e.target.value;
    save();
  }
});
const SC = ["#eb2a28", "#226d50", "#30d969", "#65fbaa", "#efac31"],
  sq = (h) => (h < 6 ? 0 : h < 7 ? 1 : h < 8 ? 2 : h < 9 ? 3 : 4),
  nw = (n) => (n == 1 ? tr("night") : tr("nights"));
let sel = TODAY,
  sh = 7.5,
  sy = +TODAY.slice(0, 4),
  sm = "year",
  sMo = TODAY.slice(0, 7);
let sleepShape = "circle";
try { if (localStorage.getItem("orbit-sleep-shape") === "square") sleepShape = "square"; } catch {}
const sleepBins = ["&lt; 6 h", "6–&lt;7 h", "7–&lt;8 h", "8–&lt;9 h", "9+ h"];
const sleepAverage = hours =>
  hours.length ? fd(Math.round(hours.reduce((a, b) => a + b, 0) * 60 / hours.length)) : "—";
function nightLabel(k, hours) {
  const d = parse(k);
  const date = DOW[(d.getDay() + 6) % 7] + ", " + MON[d.getMonth()].slice(0, 3) + " " +
    d.getDate() + (k.slice(0, 4) === TODAY.slice(0, 4) ? "" : ", " + d.getFullYear());
  const time = S.sleepT?.[k];
  const range = time?.b && time?.w ? ` · ${esc(time.b)} – ${esc(time.w)}` : "";
  return date + " · " + (hours == null ? (k > TODAY ? tr("Upcoming") : tr("Not logged")) : hours + tr(" h") + range);
}

function nightButton(k, h, type, content = "") {
  const selected = k === sel;
  return `<button class="${type}${h != null ? " f" : ""}${selected ? " sel" : ""}"
    data-a="sd" data-k="${k}" data-chart="${type.split(" ")[0]}"
    ${k > TODAY ? "disabled" : ""} tabindex="${selected || type === "week-night" ? 0 : -1}"
    aria-pressed="${selected}" aria-label="${nightLabel(k, h)}"
    ${h != null ? 'style="--dot:' + SC[sq(h)] + '"' : ""}>${content}</button>`;
}

function sleepHistory(keys, SL, first) {
  if (sm === "month") {
    const ceiling = Math.max(12, ...keys.map(k => SL[k] || 0));
    return `<div class="sc"><div class="bars">${keys.map((k, i) => {
      const day = i + 1, h = SL[k];
      const bar = `<u style="height:${h == null ? "3px" : Math.max(1, h / ceiling * 80) + "%"}"></u>
        <small>${day === 1 || day % 5 === 0 || k === sel ? day : ""}</small>`;
      return nightButton(k, h, "bc", bar);
    }).join("")}</div></div>`;
  }
  const offset = (first.getDay() + 6) % 7,
    weeks = Math.ceil((offset + keys.length) / 7),
    months = {};
  MON.forEach((name,i) => {
    const days = Math.round((new Date(sy,i,1) - first) / 864e5);
    months[Math.floor((days + offset) / 7)] = name.slice(0,3);
  });
  const columns = Array.from({length:weeks},(_,w) => {
    const dots = Array.from({length:7},(_,d)=>{
      const k = keys[w * 7 + d - offset];
      return k ? nightButton(k,SL[k],"sd trackDot") : '<i aria-hidden="true"></i>';
    }).join("");
    return `<div class="sleep-year-week"><div class="sleep-year-month" aria-hidden="true"><span>${months[w] || ""}</span></div>${dots}</div>`;
  }).join("");
  return `<div class="sc sleep-year-chart" data-shape="${sleepShape}"><div class="sg sleep-year-grid" style="--w:${weeks}">${columns}</div></div>`;
}

function initSleepMap(scroll, fresh) {
  const chart = document.querySelector(".slp .sc"),
    panel = chart.closest(".slp"),
    tip = $("nightTip"),
    active = chart.querySelector(".sel") || chart.querySelector("button:enabled");
  if (active) active.tabIndex = 0;
  function hide() {
    tip.hidden = true;
  }
  function preview(el) {
    if (!el?.matches("button[data-chart]:enabled")) return;
    tip.textContent = el.getAttribute("aria-label");
    tip.hidden = false;
    const r = el.getBoundingClientRect(), p = panel.getBoundingClientRect(),
      x = r.left - p.left + r.width / 2 - tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(5, x), p.width - tip.offsetWidth - 6) + "px";
    tip.style.top = (r.top < tip.offsetHeight + 12 ? r.bottom - p.top + 6 : r.top - p.top - tip.offsetHeight - 6) + "px";
  }
  chart.onpointerover = event => {
    if (event.pointerType !== "touch") preview(event.target.closest("button"));
  };
  chart.onpointerout = chart.onfocusout = hide;
  chart.onfocusin = event => {
    if (event.target.matches(":focus-visible")) preview(event.target);
  };
  chart.onkeydown = event => { if (event.key === "Escape") hide(); };
  chart.scrollLeft = fresh ? 0 : scroll;
  if (active && (fresh || active.classList.contains("sel"))) {
    const box = chart.getBoundingClientRect(), rect = active.getBoundingClientRect();
    if (fresh || rect.left < box.left + 2 || rect.right > box.right - 2)
      chart.scrollLeft += rect.left - box.left - (chart.clientWidth - rect.width) / 2;
  }
  if (document.activeElement === active && active.matches(":focus-visible")) preview(active);
}

function sleepWeek(SL) {
  const days = Array.from({ length: 7 }, (_, i) => shift(TODAY, i - 6));
  const hours = days.map(k => SL[k]).filter(h => h != null);
  const ceiling = Math.max(10, ...hours);
  return `<section class="card sleep-week"><h2>${tr("Last 7 nights")}</h2>
    <div class="night-average">${hours.length
      ? `<b>${sleepAverage(hours)}</b>${tr("Average ·")} ${hours.length} ${tr("of 7 logged")}`
      : tr("Select a day below to log sleep and start your weekly trend.")}</div>
    <div class="week-plot">${days.map(k => {
      const h = SL[k], d = parse(k);
      return nightButton(k, h, "week-night", `<span>${h != null ? h : "–"}</span>
        <i style="height:${h == null ? "3px" : Math.max(1, h / ceiling * 65) + "%"}"></i>
        <small>${DOW[(d.getDay() + 6) % 7]}</small>`);
    }).join("")}</div></section>`;
}

function sleepEditor(SL) {
  const d = parse(sel), isToday = sel === TODAY, has = SL[sel] != null;
  const date = `${DOW[(d.getDay() + 6) % 7]}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}${d.getFullYear() == TODAY.slice(0,4) ? "" : ", " + d.getFullYear()}`;
  return `<section class="card sleep-editor">
    <div class="pair"><h2>${has ? tr("Edit sleep") : tr("Log sleep")}</h2>${isToday ? "" : ("<button class=\"link\" data-a=\"stt\" data-origin=\"editor\">"+tr("Back to today")+"</button>")}</div>
    <div class="night-choice"><button data-a="sdp" aria-label="${tr("Previous night")}">${CL}</button><b>${date}</b><button data-a="sdn" aria-label="${tr("Next night")}" ${isToday ? "disabled" : ""}>${CR}</button></div>
    <div class="night-step"><button data-a="sm" aria-label="${tr("Subtract 30 minutes")}" ${sh <= 0 ? "disabled" : ""}>${ic("minus")}</button><b aria-live="polite">${fd(Math.round(sh * 60))}</b>
      <button data-a="sp" aria-label="${tr("Add 30 minutes")}" ${sh >= 24 ? "disabled" : ""}>${ic("plus")}</button></div>
    <div class="night-presets">${[5, 6, 7, 8, 9].map(v => `<button aria-pressed="${sh == v}" data-a="sq" data-v="${v}">${v}${tr(" h")}</button>`).join("")}</div>
    <div class="night-actions"><button class="primary" data-a="ss">${has ? tr("Update sleep") : tr("Save sleep")}</button>
      ${has ? ("<button class=\"link danger\" data-a=\"sx\">"+tr("Delete entry")+"</button>") : ""}</div></section>`;
}

function vSleep() {
  const SL = S.sleep || {};
  const [year, month] = sMo.split("-").map(Number);
  const first = sm === "year" ? new Date(sy, 0, 1) : new Date(year, month - 1, 1);
  const end = sm === "year" ? new Date(sy + 1, 0, 1) : new Date(year, month, 1);
  const title = sm === "year" ? sy : MON[month - 1] + " " + year;
  const keys = Array.from({ length: Math.round((end - first) / 864e5) }, (_, i) =>
    iso(new Date(first.getFullYear(), first.getMonth(), i + 1)));
  const hours = keys.map(k => SL[k]).filter(h => h != null);
  const count = hours.length, dist = [0, 0, 0, 0, 0];
  for (const h of hours) dist[sq(h)]++;
  let streak = 0, k = SL[TODAY] >= 7 ? TODAY : shift(TODAY, -1);
  while (SL[k] >= 7) {
    streak++;
    k = shift(k, -1);
  }
  return `<div class="hd"><div><h1>${tr("Sleep")}</h1></div>
    <div class="nav"><button aria-pressed="${sm === "year"}" class="${sm === "year" ? "on" : ""}" data-a="sv" data-v="year">${tr("Year")}</button>
    <button aria-pressed="${sm === "month"}" class="${sm === "month" ? "on" : ""}" data-a="sv" data-v="month">${tr("Month")}</button>
    <button data-a="yp" aria-label="${tr("Previous")} ${tr(sm === "year" ? "Year" : "Month")}">${CL}</button><button data-a="stt">${tr("Today")}</button><button data-a="yn" aria-label="${tr("Next")} ${tr(sm === "year" ? "Year" : "Month")}">${CR}</button></div></div>
    <section class="slp${sm === "year" ? " sleep-year" : ""}"><div class="sleep-metrics">
      <div class="sleep-period">${ic("sleep")}<h2>${title}</h2><span>${count} ${nw(count)} ${tr("logged")}</span></div>
      <div><span>${tr("Average sleep")}</span><b>${sleepAverage(hours)}</b></div>
      <div><span>${tr("Nights ≥ 7 h")}</span><b>${count ? `${hours.filter(h => h >= 7).length}<small> / ${count}</small>` : "—"}</b></div>
      <div><span title="${tr("Current streak of nights with at least 7 hours of sleep")}">${tr("7+ h streak")}</span><b>${streak}<small> ${nw(streak)}</small></b></div></div>
      ${sm === "year" ? `<div class="sleep-shape" role="group" aria-label="${tr("Day marker style")}">
        ${[["circle","Circles"],["square","Squares"]].map(([v,label])=>`<button type="button" data-a="sleepShape" data-v="${v}" aria-pressed="${sleepShape===v}"><i class="${v}" aria-hidden="true"></i>${tr(label)}</button>`).join("")}
      </div>` : ""}
      ${sleepHistory(keys, SL, first)}
      <div id="nightTip" aria-hidden="true" hidden></div>
      <div class="sleep-key">${keys.includes(sel) ? selLine(SL) :
        `<div class="sline">${first > parse(TODAY) ? tr("Upcoming nights") : tr("Select a night to view or log sleep.")}</div>`}
      <div class="lg" aria-label="${tr("Hours slept")}">${sleepBins.map((l,i) => `<span><i style="background:${SC[i]}"></i>${l.replaceAll(" h",tr(" h"))}</span>`).join("")}</div></div>
    </section>
    <div class="sleep-tools">${sleepEditor(SL)}${sleepWeek(SL)}
      <section class="card sleep-dist"><h2>${tr("Distribution")}</h2><span>${title} · ${count} ${nw(count)}</span>
        ${dist.map((value,i) => `<div class="night-band"><span>${sleepBins[i].replaceAll(" h",tr(" h"))}</span>
          <div class="meter"><u style="width:${count ? value / count * 100 : 0}%;background:${SC[i]}"></u></div><b>${value}</b></div>`).join("")}
      </section>
    </div>`;
}

function ensure(k) {
  const R = S.rec || [];
  if (!R.length) return;
  const L = (S.tasks[k] = S.tasks[k] || []),
    dw = (parse(k).getDay() + 6) % 7;
  R.forEach((r) => {
    if (k < r.start || (S.skip || {})[r.id + "|" + k] || L.some((t) => t.rid == r.id)) return;
    if (r.r == "w" && dw > 4) return;
    if (r.r == "wk" && dw != r.dow) return;
    L.push({ id: S.id++, t: r.t, c: r.c, d: false, rid: r.id, ...(r.s ? { s: r.s, e: r.e } : {}), ...(r.steps?.length ? { steps: taskStepReset(r.steps) } : {}) });
  });
}
function streakN() {
  let n = 0,
    d = TODAY;
  if (!(pct(d) >= 0.7)) d = shift(d, -1);
  while (pct(d) >= 0.7) {
    n++;
    d = shift(d, -1);
  }
  return n;
}
function carryBanner() {
  if (day != TODAY) return "";
  const n = (S.tasks[shift(TODAY, -1)] || []).filter((t) => !t.d && !t.rid && !t.mv).length;
  return n
    ? `<div class="card cv"><span>${n} ${tr("unfinished from yesterday")}</span><span><button class="chip mint-action" data-a="cv">${tr("Move to today")}</button> <button class="chip" data-a="cs">${tr("Dismiss")}</button></span></div>`
    : "";
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const cs = ["var(--ac)", "var(--tx)", "var(--mu)", "var(--ac)", "var(--c2)", "var(--c3)"],
    w = document.createElement("div");
  w.className = "cf";
  for (let i = 0; i < 48; i++) {
    const e = document.createElement("i");
    e.style.cssText = `left:${50 + (Math.random() - 0.5) * 20}%;background:${cs[i % 6]};--x:${(Math.random() - 0.5) * 110}vw;--y:${-25 - Math.random() * 35}vh;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.15}s`;
    w.appendChild(e);
  }
  document.body.appendChild(w);
  setTimeout(() => w.remove(), 1900);
}
// Only tasks the user created or kept belong in their activity record.
function insightTasks(k) {
  return (S.tasks[k] || []).filter((t) => !t.sample);
}

function insightDay(k) {
  const tasks = insightTasks(k),
    total = tasks.length,
    done = tasks.filter((t) => t.d).length;
  return { k, tasks, total, done, rate: total ? done / total : null };
}

function vInsights() {
  const month = MON[+ym.slice(5) - 1] + " " + ym.slice(0, 4);
  const recent = Array.from({ length: 7 }, (_, i) => insightDay(shift(TODAY, -i)));
  const total = recent.reduce((n, d) => n + d.total, 0);
  const done = recent.reduce((n, d) => n + d.done, 0);
  const best = recent.filter((d) => d.total).sort((a, b) => b.rate - a.rate)[0];
  const bestDay = best && MON[parse(best.k).getMonth()].slice(0, 3) + " " + parse(best.k).getDate();
  return `<header class="hd"><h1>${tr("Insights")}</h1><div class="nav ins-nav">
    <button data-a="mp" aria-label="${tr("Previous month")}">${CL}</button>
    <strong aria-live="polite">${month}</strong>
    <button data-a="mn" aria-label="${tr("Next month")}">${CR}</button>
  </div></header>
  <div class="insights">
    <section class="card ins-recent">
      <h2>${tr("Last 7 days")}</h2>
      ${total ? `<dl>
        <div><dt>${tr("Tasks done")}</dt><dd>${done}<small> / ${total}</small></dd></div>
        <div><dt>${tr("Current streak")}</dt><dd>${streakN()}<small>${tr(" d")}</small></dd></div>
        <div><dt>${tr("Best day")}</dt><dd>${bestDay}<small> · ${Math.round(best.rate * 100)}%</small></dd></div>
      </dl>
      <p>${tr("Each day with at least 70% of tasks complete counts toward the streak.")}</p>`
      : `<p>${tr("No tasks in the last seven days. Plan a task on Today to start tracking your week.")}</p>`}
    </section>
    ${insMonth()}
    ${insSleep()}
  </div>`;
}

function insSleep() {
  const short = [], long = [];
  for (const [k, h] of Object.entries(S.sleep || {})) {
    if (k > TODAY || h == null) continue;
    const rate = pct(k);
    if (rate != null) (h >= 7 ? long : short).push(rate);
  }
  const ready = short.length >= 3 && long.length >= 3;
  const row = (label, values, color) => {
    const n = values.length;
    const average = ready ? Math.round(values.reduce((a, b) => a + b, 0) / n * 100) : null;
    return `<div class="ins-pair"><span>${label}</span>
      <small>${n} ${countLabel(n,"day","days")}</small>
      ${ready ? `<div class="meter"><u style="width:${average}%;background:var(${color})"></u></div><b>${average}%</b>` : ""}
    </div>`;
  };
  return `<section class="card ins-sleep">
    <div class="ins-title"><h2>${tr("Sleep &amp; task completion")}</h2><span>${tr("All time")}</span></div>
    ${row(tr("Under 7 h"), short, "--k1")}${row(tr("7 h or more"), long, "--mint")}
    <p>${ready ? tr("Average daily completion on days with both records. These differences don’t establish cause and effect.") : tr("A comparison needs at least three days in each group with both sleep and tasks logged.")}</p>
  </section>`;
}

if ("serviceWorker" in navigator && location.protocol != "file:")
  navigator.serviceWorker.register("sw.js").catch(() => {});
let tv = (() => {
    try {
      const v = localStorage.getItem("orbit-tv");
      if (v == "timeline") return v;
    } catch (e) {}
    return "list";
  })(),
  tvp = 0,
  pp = {},
  tlk = "",
  wed = false,
  sed = false,
  hed = null,
  ED = null;
const hSch = (h, k) =>
    (!h.start || k >= h.start) && (!h.days || h.days.includes((parse(k).getDay() + 6) % 7)),
  sMin = (t) => (t && t.b && t.w && t.b != t.w ? (((mn(t.w) - mn(t.b)) % 1440) + 1440) % 1440 : null);
const hcol = () => "var(--ac)";
function insMonth() {
  const [year, month] = ym.split("-").map(Number);
  const n = new Date(year, month, 0).getDate();
  const days = Array.from({ length: n }, (_, i) => insightDay(ym + "-" + pad(i + 1)));
  const total = days.reduce((x, d) => x + d.total, 0);
  if (!total) {
    const starter = days.find(({ k }) => S.tasks[k]?.some(t => t.sample));
    return `<section class="card ins-empty">
      ${ic("stats")}
      <h2>${tr("No tasks recorded for")} ${MON[month - 1]}</h2>
      <p>${starter ? tr("Keep the starter plan or add your own tasks on Today to include them here.") : tr("Add tasks to see completion trends, weekly totals and category breakdowns.")}</p>
      <button class="primary" data-a="go" data-k="${starter ? starter.k : ym === TODAY.slice(0,7) ? TODAY : ym + "-01"}">${starter ? tr("Review starter plan") : tr("Plan a day")} ${CR}</button>
    </section>`;
  }

  const done = days.reduce((x, d) => x + d.done, 0);
  const upcoming = days.reduce((x, d) => x + (d.k > TODAY ? d.total : 0), 0);
  const rate = Math.round(done / total * 100);
  const weeks = [], cats = CATS.map(() => ({ total: 0, done: 0 }));
  days.forEach((d, i) => {
    if (!i || parse(d.k).getDay() === 1) weeks.push({ start: i + 1, done: 0, total: 0 });
    const w = weeks[weeks.length - 1];
    w.end = i + 1;
    w.done += d.done;
    w.total += d.total;
    d.tasks.forEach(t => {
      cats[t.c].total++;
      if (t.d) cats[t.c].done++;
    });
  });
  const max = Math.max(...weeks.map(w => w.total));
  const name = MON[month - 1];
  return `<section class="card ins-main">
    <div class="ins-total">
      <h2>${name} ${tr("completion")}</h2>
      <div class="ins-dial">
        <svg viewBox="0 0 140 140" aria-hidden="true"><circle r="62" cx="70" cy="70"/><circle r="62" cx="70" cy="70" pathLength="100" stroke-dasharray="${100 * done / total} 100" stroke-linecap="${done ? "round" : "butt"}"/></svg>
        <strong>${rate}%</strong>
      </div>
      <div><b>${done} ${tr("of")} ${total}</b> ${countLabel(total,"task","tasks")} ${tr("done")}${upcoming ? `<small>${upcoming} ${tr("scheduled after today")}</small>` : ""}</div>
    </div>
    ${insTrend(days.filter(d => d.k <= TODAY && d.total), n, name)}
  </section>
  <section class="card ins-weeks">
    <div class="ins-title"><h2>${tr("By week")}</h2><span>${name}</span></div>
    <div class="ins-columns">${weeks.map(w => `<div>
      <b>${w.total ? `${w.done}<small> / ${w.total}</small>` : "—"}</b>
      <div class="ins-column"><div style="height:${w.total / max * 100}%"><i style="height:${w.total ? w.done / w.total * 100 : 0}%"></i></div></div>
      <span>${w.start}${w.start === w.end ? "" : "–" + w.end}</span>
    </div>`).join("")}</div>
    <div class="ins-key"><span>${tr("Completed")}</span><span>${tr("Remaining")}</span></div>
  </section>
  <section class="card ins-cats">
    <div class="ins-title"><h2>${tr("By category")}</h2><span>${tr("Done / planned")}</span></div>
    ${cats.map(({ done, total }, i) => `<div class="ins-category k${i}">
      <span>${CATS[i][0]}</span>
      <div class="meter"><u style="background:var(--kc);width:${total ? done / total * 100 : 0}%"></u></div>
      <b>${total ? `${done}<small> / ${total}</small>` : "—"}</b>
    </div>`).join("")}
  </section>`;
}

// Broken lines keep days with no tasks distinct from days with zero completed.
function insTrend(days, n, month) {
  if (days.length < 2)
    return `<div class="ins-trend ins-wait"><h2>${tr("Daily trend")}</h2>
      <p>${days.length ? tr("Add tasks on a second day to compare daily completion.") : tr("Your trend will appear after two days with tasks. Future plans are excluded.")}</p></div>`;
  const paths = [];
  days.forEach((d, i) => {
    d.day = parse(d.k).getDate();
    d.x = (d.day - 1) * 100 / (n - 1);
    const join = i && d.day === days[i - 1].day + 1;
    paths.push(`${join ? "L" : "M"}${d.x} ${100 - d.rate * 100}`);
  });
  const recent = days[days.length - 1];
  const label = d => `${month.slice(0, 3)} ${d.day} · ${d.done} ${tr("of")} ${d.total} ${tr("done")} · ${Math.round(d.rate * 100)}%`;
  return `<div class="ins-trend">
    <div class="ins-title"><h2>${tr("Daily trend")}</h2><span>${days.length} ${tr("days with tasks")}</span></div>
    <div class="ins-plot" role="group" aria-label="${tr("Daily task completion. Use left and right arrows to explore dates.")}">
      ${[100, 75, 50, 25, 0].map(v => `<div class="ins-grid" style="bottom:${v}%"><small>${v}%</small></div>`).join("")}
      ${[1, 6, 11, 16, 21, n].map(d => `<small class="ins-tick" style="left:${(d - 1) / (n - 1) * 100}%">${d}</small>`).join("")}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${paths.join(" ")}" vector-effect="non-scaling-stroke"/></svg>
      ${days.map(d => `<button class="ins-point" style="left:${d.x}%;--rate:${100 * d.rate}%" aria-label="${label(d)}" aria-pressed="${d === recent}" tabindex="${d === recent ? 0 : -1}"></button>`).join("")}
    </div>
    <div class="ins-readout">
      <div class="ins-caption">${label(recent)}</div>
      <div>
        <button aria-label="${tr("Previous day with tasks")}">${CL}</button>
        <button aria-label="${tr("Next day with tasks")}" disabled>${CR}</button>
      </div>
    </div>
  </div>`;
}

function initInsightTrend() {
  const points = Array.from(document.querySelectorAll(".ins-point"));
  if (!points.length) return;
  const caption = document.querySelector(".ins-caption");
  const [prev, next] = document.querySelectorAll(".ins-readout button");
  let current = points.length - 1;
  function select(point) {
    current = points.indexOf(point);
    prev.disabled = current === 0;
    next.disabled = current === points.length - 1;
    for (const p of points) {
      p.tabIndex = p === point ? 0 : -1;
      p.setAttribute("aria-pressed", String(p === point));
    }
    caption.textContent = point.getAttribute("aria-label");
  }
  prev.onclick = () => select(points[current - 1]);
  next.onclick = () => select(points[current + 1]);
  points.forEach((point, i) => {
    point.onclick = point.onfocus = () => select(point);
    point.onpointerenter = e => {
      if (e.pointerType === "mouse" && !points.includes(document.activeElement)) select(point);
    };
    point.onkeydown = e => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: points.length - 1 }[e.key];
      if (next == null) return;
      e.preventDefault();
      points[next]?.focus({preventScroll: true});
    };
  });
}
function hRate(h) {
  let c = 0,
    n = 0;
  if (hr == "M") {
    const o = hmo();
    c = hCnt(h, o);
    n = hDen(h, o);
  } else {
    for (let i = 0; i < +hr; i++) {
      const k = shift(TODAY, -i);
      if (hSch(h, k)) {
        n++;
        if (S.hab[h.id + "|" + k]) c++;
      }
    }
  }
  return { c, n, r: n ? c / n : 0, p: n ? Math.round((c / n) * 100) : 0 };
}
function hDates(id) {
  return Object.keys(S.hab)
    .filter((k) => k.split("|")[0] == id)
    .map((k) => k.split("|")[1])
    .sort();
}
function hBest(id) {
  const h = S.habits.find((x) => x.id == id),
    ks = hDates(id);
  if (!h || !ks.length) return 0;
  let b = 0, r = 0, previous = null;
  for (const d of ks) {
    if (d > TODAY) break;
    if (!hSch(h, d) || !S.hab[id + "|" + d]) continue;
    if (previous) {
      // At least one scheduled day occurs in every seven days. Never walk
      // empty years from an imported or maliciously dated record.
      if (shift(previous, 7) < d) r = 0;
      else for (let k = shift(previous, 1); k < d; k = shift(k, 1))
        if (hSch(h, k)) { r = 0; break; }
    }
    b = Math.max(b, ++r);
    previous = d;
  }
  return b;
}
// Keep the plotted coordinates in the rendered SVG. Only animate between matching axes.
function habitPlot(hs, rates) {
  const axes = hs.map((h) => h.id).join(","),
    old = document.querySelector("#rad .habit-shape"),
    previous = old?.dataset.axes === axes && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? old.getAttribute("points").split(" ") : [],
    tween = (property, from, to) => from && from !== to
      ? `<animate attributeName="${property}" from="${from}" to="${to}" dur="220ms"/>` : "";
  const points = hs.map((h, i) => {
    const angle = i * 2 * Math.PI / hs.length - Math.PI / 2,
      x = Math.cos(angle), y = Math.sin(angle),
      at = (unit, ratio) => (100 + 100 * unit * ratio).toFixed(2);
    return { x, y, end: [at(x, 1), at(y, 1)], value: [at(x, rates[i].r), at(y, rates[i].r)] };
  });
  const coords = points.map((p) => p.value.join(",")).join(" ");
  const grid = [25, 50, 75, 100].map((r) => `<circle r="${r}" cx="100" cy="100"/>`).join("");
  const axesHTML = hs.map((h, i) => {
    const {x, y, end, value} = points[i],
      selected = h.id == hsel,
      r = rates[i],
      before = previous[i]?.split(","),
      today = !!S.hab[h.id + "|" + TODAY],
      pct = r.n ? r.p + "%" : "—",
      label = esc(h.n),
      count = r.n ? `${r.c} ${tr("of")} ${r.n} ${tr("scheduled")} ${countLabel(r.n,"day","days")}` : tr("No scheduled days"),
      sx = Math.abs(x) < 0.3 ? 0 : Math.sign(x),
      sy = Math.abs(y) > 0.65 ? Math.sign(y) : 0,
      align = sx < 0 ? "right" : sx > 0 ? "left" : "center";
    return `<div class="habit-axis ${selected ? "selected" : ""}">
      <svg viewBox="0 0 200 200" aria-hidden="true" data-a="hsel" data-h="${h.id}">
        <line class="h-spoke" x1="100" y1="100" x2="${end[0]}" y2="${end[1]}"/>
        <line class="h-hit" x1="${100+x*14}" y1="${100+y*14}" x2="${end[0]}" y2="${end[1]}"/>
        <circle class="h-point ${today ? "filled" : ""}" cx="${value[0]}" cy="${value[1]}" r="4">
          ${tween("cx", before?.[0], value[0])}${tween("cy", before?.[1], value[1])}
        </circle>
      </svg>
      <button class="h-label" data-a="hsel" data-h="${h.id}" data-slot="axis" aria-pressed="${selected}" aria-label="${label}, ${count}, ${pct}" style="left:${50+56*x}%;top:${50+56*y}%;text-align:${align};--dx:${50*(sx-1)}%;--dy:${50*(sy-1)}%">
        <span>${label}</span><b>${pct}</b>
      </button>
      <span role="tooltip" class="habit-tip ${y < 0 ? "below" : ""}"><b>${label}</b>${count}${r.n ? " · " + pct : ""}</span>
    </div>`;
  }).join("");
  return `<div class="habit-plot" aria-label="${tr("Habit consistency radar")}" role="group">
    <svg class="h-rings" viewBox="0 0 200 200" aria-hidden="true">
      <circle r="106" cx="100" cy="100" stroke-dasharray="1 5.66"/>${grid}
      <polygon class="habit-shape" data-axes="${axes}" points="${coords}">${tween("points", previous.join(" "), coords)}</polygon>
    </svg>${axesHTML}</div>`;
}
function radH() {
  const all = S.habits,
    idx = all.findIndex((x) => x.id == hsel),
    first = Math.floor(idx / 9) * 9,
    hs = all.slice(first, first + 9),
    rates = hs.map(hRate),
    h = all[idx],
    r = rates[idx - first],
    rl = hr === "M" ? MON[hmo().m - 1] : `${tr("Last")} ${hr} ${tr("days")}`;
  const chips = [["7", tr("7 days")], ["30", tr("30 days")], ["M", tr("Month")]]
    .map(([v, l]) => `<button data-a="hr" data-v="${v}" aria-pressed="${hr === v}">${l}</button>`).join("");
  const dates = hDates(h.id),
    last = dates.at(-1),
    on = !!S.hab[h.id + "|" + TODAY],
    ranked = hs.map((x,i) => [rates[i], x.n]).filter(([rate]) => rate.n).sort((a,b) => a[0].p-b[0].p),
    low = ranked[0], high = ranked.at(-1);
  const l7 = [6,5,4,3,2,1,0].map((i) => {
    const k = shift(TODAY, -i),
      done = S.hab[h.id + "|" + k],
      rest = !hSch(h, k),
      title = k + (done ? tr(" · Done") : rest ? tr(" · Not scheduled") : tr(" · Not done"));
    return `<span class="${done ? "on" : rest ? "rest" : ""}" title="${title}" aria-label="${title}">${weekdayShort(DOW[(parse(k).getDay()+6)%7])}</span>`;
  }).join("");
  const arrow = (step, title, icon) =>
    `<button class="icon" data-a="hsel" data-slot="${title}" data-h="${all[(idx+step+all.length)%all.length].id}" aria-label="${title} ${tr("habit")}">${icon}</button>`;
  return `<div class="habit-chart">
    <div class="rhd"><h2>${tr("Consistency")}</h2><div class="habit-range">${chips}</div></div>
    ${habitPlot(hs,rates)}
    <div class="h-key"><span>${tr("Done today")}</span><span>${tr("Not done today")}</span>${all.length > 9 ? `<span>${first+1}–${first+hs.length} ${tr("of")} ${all.length}</span>` : ""}<span>${tr("Rings at 25%, 50%, 75%, 100%")}</span></div>
    </div>
    <div class="hdet">
      <div class="pair"><h2>${esc(h.n)}</h2>${all.length > 1 ? arrow(-1,tr("Previous"),CL)+arrow(1,tr("Next"),CR) : ""}</div>
      <div class="pc"><b>${r.n ? r.p+"%" : "—"}</b><span class="mu">${rl}<br>${r.n ? `${r.c} ${tr("of")} ${r.n} ${tr("scheduled")} ${countLabel(r.n,"day","days")}` : tr("No scheduled days")}</span></div>
      <div class="l7" aria-label="${tr("Last 7 days")}">${l7}</div>
      <dl class="habit-facts">
        <div><dt>${tr("Current streak")}</dt><dd>${ic("flame")}${hCur(h.id)}${tr(" d")}</dd></div>
        <div><dt>${tr("Best streak")}</dt><dd>${hBest(h.id)}${tr(" d")}</dd></div>
        <div><dt>${tr("Total days")}</dt><dd>${dates.length}</dd></div>
        <div><dt>${tr("Last done")}</dt><dd>${!last ? "—" : last === TODAY ? tr("Today") : MON[+last.slice(5,7)-1].slice(0,3)+" "+ +last.slice(8)}</dd></div>
      </dl>
      ${h.daily?habitQuantityButton(h,TODAY):""}
      <button class="primary${!on && hSch(h,TODAY) ? " mint-action" : ""}" data-a="hdt" data-h="${h.id}" ${!on && !hSch(h,TODAY) ? "disabled" : ""}>${on ? tr("Undo today") : hSch(h,TODAY) ? tr("Mark done today") : tr("Rest day")}</button>
    </div>
    ${high && high[0].p !== low[0].p ? `<p class="habit-extremes">${tr("Highest completion ·")} <b>${esc(high[1])} ${high[0].p}%</b> <span>${tr("Lowest ·")} <b>${esc(low[1])} ${low[0].p}%</b></span></p>` : ""}`;
}
function refreshRadar(trigger) {
  $("rad").innerHTML = radH();
  const slot = trigger.dataset.slot;
  const selector = trigger.dataset.a === "hr" ? '[data-a="hr"][aria-pressed="true"]'
    : slot === tr("Previous") || slot === tr("Next") ? `[data-slot="${slot}"]`
    : '.h-label[aria-pressed="true"]';
  $("rad").querySelector(selector)?.focus({ preventScroll: true });
}
function dueTxt(g) {
  if (!g.due) return tr("No deadline");
  const days = Math.round((parse(g.due) - parse(TODAY)) / 864e5);
  const date = MON[+g.due.slice(5, 7) - 1].slice(0, 3) + " " + +g.due.slice(8)
    + (g.due.slice(0, 4) === TODAY.slice(0, 4) ? "" : ", " + g.due.slice(0, 4));
  if (g.d) return tr("Deadline") + ": " + date;
  const unit = countLabel(Math.abs(days),"day","days");
  return days === 0 ? tr("Due today") : date + " · " +
    (days < 0 ? `${-days} ${unit} ${tr("overdue")}` : `${days} ${unit} ${tr("left")}`);
}
function goalBasis(g) {
  const c=g.criteria;
  if(!c)return "";
  if(c.mode==="manual")return tr("Manual progress");
  if(c.mode==="mixed"){
    const n=c.items.length;
    return n+" "+(orbitLanguage==="ru"?(n===1?"условие":n>=2&&n<=4?"условия":"условий"):orbitLanguage==="en"&&n===1?"condition":tr("conditions"));
  }
  if(c.mode==="tasks")return tr("Selected tasks")+(g.linked.missing?" · "+g.linked.missing+" "+tr("missing tasks"):"");
  if(c.mode==="number")return c.label;
  const source=(c.mode==="repeat"?S.rec||[]:S.habits).find(t=>t.id===c.source);
  return (source?(source.n||source.t):tr("Source removed"))+" · "+formatControlDate(c.start)+" – "+formatControlDate(g.due);
}
function goalConditionLabel(c) {
  if(c.mode==="tasks")return tr("Selected tasks");
  if(c.mode==="number")return c.label;
  const source=(c.mode==="repeat"?S.rec||[]:S.habits).find(t=>t.id===c.source);
  return source?(source.n||source.t):tr("Source removed");
}
function goalConditionsMarkup(g) {
  const parts=g.linked.parts||[{item:g.criteria,...g.linked}];
  return `<div class="goal-conditions" role="group" aria-label="${tr("Goal conditions")}">${parts.map(p=>{
    const c=p.item,percent=Math.min(100,p.done/p.total*100),unit=c.unit||tr(c.mode==="tasks"?"tasks":"repetitions");
    const elapsed=c.start?Math.max(0,Math.min(1,(Math.round((parse(TODAY)-parse(c.start))/864e5)+1)/(Math.round((parse(g.due)-parse(c.start))/864e5)+1))):null;
    const expected=elapsed==null?null:p.total*elapsed;
    const pace=expected==null||p.done>=p.total?"":p.done+0.0001>=expected?tr("On pace"):tr("Behind pace");
    return `<div class="goal-condition"><div><span>${esc(goalConditionLabel(c))}${p.missing?` <small>· ${tr("Source or task missing")}</small>`:""}</span><b>${p.done}/${p.total} ${esc(unit)}</b></div>
      <div class="goal-condition-track" role="progressbar" aria-label="${esc(goalConditionLabel(c))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.done>=p.total?100:Math.min(99,Math.round(percent))}"><i style="width:${percent}%"></i>${elapsed==null?"":`<em style="left:${elapsed*100}%"></em>`}</div>
      ${pace?`<small class="${p.done+0.0001>=expected?"pace-ok":"pace-behind"}">${pace} · ${tr("Expected by today")}: ${Math.min(p.total,Math.ceil(expected-0.000001))} ${esc(unit)}</small>`:""}</div>`;
  }).join("")}</div>`;
}
function goalCard(g) {
  const state = g.d ? "done" : g.due && g.due < TODAY ? "late" : g.p > 0 ? "started" : "planned";
  const status = {done: tr("Completed"), late: tr("Overdue"), started: tr("In progress"), planned: tr("Planned")}[state];
  return `<article class="gl ${state} ${g.d ? "dn" : ""}" style="--progress:${g.p}">
    <div class="goalMain">
      <span class="goalState">${status}</span>
      <h3 class="gt">${esc(g.t)}</h3>
      ${g.criteria ? `<span class="goal-basis">${esc(goalBasis(g))}</span>` : ""}
    </div>
    <div class="goalGauge" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="28"/>
        <circle class="goalArc" cx="32" cy="32" r="28" pathLength="100"/>
      </svg>
      <b>${g.p}%</b>
    </div>
    ${g.linked && g.criteria ? goalConditionsMarkup(g) : g.linked ? `<div class="goal-linked-meter" role="progressbar" aria-label="${tr("Linked task progress")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.p}"><span><b>${g.linked.done}/${g.linked.total}</b> ${tr(g.criteria && ["habit","repeat"].includes(g.criteria.mode) ? "repetitions completed" : "linked tasks completed")}</span><span class="goal-auto-label">${tr("Automatic")}</span><div class="goal-linked-track"><i style="width:${g.p}%"></i></div></div>` : `<input type="range" class="gr" min="0" max="100" step="5" value="${g.p}" data-g="${g.id}" aria-label="${tr("Progress,")} ${esc(g.t)}" aria-valuetext="${g.p}%">`}
    <div class="goalFoot">
      <span>${ic("month")}${dueTxt(g)}</span>
      ${g.linked ? `<span class="goal-linked-hint">${tr(g.criteria?"Reach every condition to finish":"Complete linked tasks to advance")}</span>` : `<button class="goalToggle" data-a="gt" data-g="${g.id}" aria-label="${g.d ? tr("Reopen") : tr("Complete")} ${esc(g.t)}">${ic(g.d ? "habits" : "today")}${g.d ? tr("Reopen") : tr("Complete")}</button>`}
      <button type="button" class="goalToggle" data-do="editGoal" data-g="${g.id}">${tr("Edit")}</button>
      <button class="icon" data-a="gx" data-g="${g.id}" title="${tr("Delete goal")}" aria-label="${tr("Delete")} ${esc(g.t)}">${XI}</button>
    </div>
  </article>`;
}
function goalResults(filter, query, sort) {
  const term = query.trim().toLowerCase();
  const goals = effectiveGoals().filter(g => g.t.toLowerCase().includes(term));
  if (sort === "deadline") goals.sort((a,b) => (a.due || "z").localeCompare(b.due || "z"));
  if (sort === "progress") goals.sort((a,b) => b.p - a.p);
  const group = (complete, title) => {
    const shown = goals.filter(g => !!g.d === complete);
    if (!shown.length) return "";
    return `<section class="goalGroup"><h2>${title}<span>${shown.length}</span></h2>
      <div class="goalGrid">${shown.map(goalCard).join("")}</div></section>`;
  };
  const html = (filter === "done" ? "" : group(false, tr("Active goals")))
    + (filter === "active" ? "" : group(true, tr("Completed")));
  if (html) return html;
  const reset = term || filter === "done";
  const heading = term ? tr("No matching goals") : filter === "done" ? tr("No completed goals yet") :
    goals.length ? tr("All goals complete") : tr("What would you like to achieve?");
  return `<div class="goalEmpty">${ic("goals")}<h2>${heading}</h2>
    <button class="link" data-do="${reset ? "clearGoals" : "focusGoal"}">${reset ? tr("Show all goals") : tr("Set a new goal")} ${CR}</button></div>`;
}
function vGoals() {
  const active = effectiveGoals().filter(g => !g.d),
    avg = active.length ? Math.round(active.reduce((sum,g) => sum + g.p,0) / active.length) : null,
    [y, m] = ym.split("-").map(Number);
  // Keep a draft and the current view across progress or reflection updates only.
  const query = $("goalSearch")?.value || "",
    sort = $("goalSort")?.value || "added",
    filter = document.querySelector("[data-filter-goal][aria-pressed=true]")?.dataset.filterGoal || "active",
    title = $("gi")?.value || "",
    due = $("gd")?.value || "";
  return `<div class="hd goalHead">
    <h1>${tr("Goals")}</h1>
    <div class="switch" role="group" aria-label="${tr("Goal status")}">${[["active",tr("Active")],["all",tr("All")],["done",tr("Completed")]].map(([v,name]) =>
      `<button data-filter-goal="${v}" aria-pressed="${filter === v}">${name}</button>`).join("")}</div>
    <label>${ic("search")}<input type="search" aria-label="${tr("Search goals")}" id="goalSearch" placeholder="${tr("Search goals")}" value="${esc(query)}"></label>
    <select id="goalSort" aria-label="${tr("Sort goals")}">${[["added",tr("Date added")],["deadline",tr("Deadline")],["progress",tr("Progress")]].map(([v,name]) =>
      `<option value="${v}" ${sort === v ? "selected" : ""}>${name}</option>`).join("")}</select>
  </div>
  <div class="goal-workspace"><div class="goal-workspace-main">
  ${avg == null ? "" : `<div class="goalAverage">${tr("Average across active goals")} <b>${avg}%</b></div>`}
  <div id="goalResults">${goalResults(filter,query,sort)}</div></div>
  <aside class="goal-workspace-side">
  <div class="add goalForm"><h2>${tr("New goal")}</h2><p>${tr("Choose a clear outcome, then track progress.")}</p>
    <input id="gi" maxlength="1000" value="${esc(title)}" placeholder="${tr("What’s your next goal?")}" aria-label="${tr("Goal name")}" autocomplete="off">
    <button type="button" id="gd" value="${due}" popovertarget="goalPicker" aria-haspopup="dialog">${ic("month")}<span>${due ? formatControlDate(due) : tr("Target date")}</span></button>
    <div id="goalPicker" popover="auto" role="dialog" aria-label="${tr("Choose target date")}"></div>
    <button class="primary mint-action" data-do="newGoal">${ic("plus")}${tr("Configure goal")}</button>
  </div>
  <section class="refl">
    <div class="pair"><h2>${tr("Monthly reflection")}</h2><div class="nav">
      <button data-a="mp" aria-label="${tr("Previous month")}">${CL}</button><strong>${MON[m-1]} ${y}</strong><button data-a="mn" aria-label="${tr("Next month")}">${CR}</button>
    </div></div>
    <div class="chips">${[tr("What went well"), tr("What got in the way"), tr("What I learned"), tr("Plan for next month")].map((t) => `<button class="chip" data-a="pr" data-t="${t}">+ ${t}</button>`).join("")}</div>
    <textarea id="mr" aria-label="${tr("Reflection for")} ${MON[m-1]} ${y}" placeholder="${tr("What’s worth remembering from")} ${MON[m-1]}?">${esc((S.refl || {})[ym] || "")}</textarea>
    <span class="mu sv">${tr("Saved automatically")}</span>
  </section></aside></div>`;
}
document.addEventListener("dragstart", (e) => {
  const t = e.target.closest && e.target.closest(".pt");
  if (!t) return;
  e.dataTransfer.setData("text/plain", t.dataset.c + "|" + t.dataset.i);
  e.dataTransfer.effectAllowed = "move";
  t.classList.add("dragging");
  t.closest(".mvw").classList.add("moving");
});
function clearBoardDrag() {
  document.querySelectorAll(".mvw.moving,.pt.dragging,.dcol.over").forEach(el =>
    el.classList.remove("dragging","over","moving"));
}
document.addEventListener("dragend", clearBoardDrag);
document.addEventListener("dragover", (e) => {
  const c = e.target.closest && e.target.closest(".dcol");
  document.querySelectorAll(".over").forEach((x) => x !== c && x.classList.remove("over"));
  if (!c || !document.querySelector(".pt.dragging")) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  c.classList.add("over");
});
document.addEventListener("drop", (e) => {
  if (!dataAvailable()) return;
  const c = e.target.closest && e.target.closest(".dcol");
  if (!c || !document.querySelector(".pt.dragging")) return;
  e.preventDefault();
  clearBoardDrag();
  const [f, i] = (e.dataTransfer.getData("text/plain") || "|").split("|");
  if ((f == "inbox" || validDate(f)) && /^\d+$/.test(i)) {
    bmove(f, i, c.dataset.c);
    save();
    render();
  }
});
document.addEventListener("keydown", (e) => {
  const t = e.target;
  if (!dataAvailable() || e.key != "Enter" || !t.classList) return;
  if (t.classList.contains("bin")) {
    addBoardTask(t);
  } else if (t.id == "gi") {
    if (e.isComposing) return;
    openGoalConfig();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (dataAvailable() && t.classList && t.classList.contains("gr")) {
    const g = (S.goals || []).find((x) => x.id == t.dataset.g);
    if (g && (g.criteria?.mode === "manual" || !g.criteria && !linkedGoalStats().has(g.id))) {
      g.p = +t.value;
      g.d = g.p == 100;
      t.setAttribute("aria-valuetext", g.p + "%");
      const card = t.closest(".gl");
      card.style.setProperty("--progress", g.p);
      card.querySelector(".goalGauge b").textContent = g.p + "%";
      save();
    }
  }
});
document.addEventListener("change", (e) => {
  if (!dataAvailable()) return;
  if (e.target.classList && e.target.classList.contains("gr")) {
    const id = e.target.dataset.g;
    render();
    const control = document.querySelector(`.gr[data-g="${id}"]`) || document.querySelector("[data-filter-goal][aria-pressed=true]");
    control?.focus({preventScroll: true});
  }
});

const mn = (t) => {
    const a = t.split(":");
    return +a[0] * 60 + +a[1];
  },
  hm = (n) => pad(Math.floor(n / 60) % 24) + ":" + pad(n % 60),
  nowM = () => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  };
const wGoal = () => (S.cfg && S.cfg.water) || 2000,
  sGoal = () => (S.cfg && S.cfg.sleep) || 8,
  fv = (ml) => (ml >= 1000 ? Math.round(ml / 10) / 100 + tr(" L") : ml + tr(" ml")),
  fd = (m) =>
    m < 60 ? m + tr(" min") : Math.floor(m / 60) + tr(" h") + (m % 60 ? " " + (m % 60) + tr(" min") : "");
function tState(t) {
  if (t.d) return "done";
  if (!t.s) return "";
  if (day != TODAY) return day < TODAY ? "late" : "up";
  const n = nowM();
  return n >= mn(t.e || t.s) ? "late" : n >= mn(t.s) ? "live" : "up";
}
function tlH(sc) {
  const ph = 60;
  let lo = 7 * 60,
    hi = 21 * 60;
  const it = sc.map((t) => {
    const s = mn(t.s);
    let e = t.e ? mn(t.e) : s + 60;
    if (e <= s) e = Math.min(s + 30, 1440);
    return { t, s, e, c: 0, n: 1 };
  });
  it.forEach((x) => {
    lo = Math.min(lo, Math.floor(x.s / 60) * 60);
    hi = Math.max(hi, Math.ceil(x.e / 60) * 60);
  });
  hi = Math.min(hi, 1440);
  let grp = [],
    end = -1;
  const fl = () => {
    const cols = [];
    grp.forEach((x) => {
      let c = 0;
      while (cols[c] != null && cols[c] > x.s) c++;
      cols[c] = Math.max(x.e, x.s + 26);
      x.c = c;
    });
    grp.forEach((x) => (x.n = cols.length));
  };
  it.forEach((x) => {
    if (grp.length && x.s >= end) {
      fl();
      grp = [];
      end = -1;
    }
    grp.push(x);
    end = Math.max(end, x.e, x.s + 26);
  });
  if (grp.length) fl();
  const n = (hi - lo) / 60,
    nm = nowM(),
    H = (i) => pad(lo / 60 + i);
  const hours = [...Array(n)].map((_, i) => `<div class="th"><span>${H(i)}:00</span></div>`).join("");
  const slots = [...Array(n)]
    .map(
      (_, i) =>
        `<button class="slot" style="top:${i * ph}px;height:${ph}px" data-a="ns" data-m="${lo + i * 60}" tabindex="-1" aria-label="${tr("Add task at")} ${H(i)}:00">+ ${H(i)}:00</button>`,
    )
    .join("");
  const blocks = it
    .map((x) => {
      const t = x.t,
        st = tState(t),
        h = ((x.e - x.s) / 60) * ph;
      return `<div class="tb k${t.c} ${st} ${h < 46 ? "sm" : ""}" style="top:${((x.s - lo) / 60) * ph}px;height:${Math.max(h, 26)}px;left:calc(${x.c}*100%/${x.n} + 2px);width:calc(100%/${x.n} - 4px)"><button class="ck" data-a="tg" data-i="${t.id}" aria-label="${tr("Toggle")} ${esc(t.t)}">${t.d ? CK : ""}</button><button class="tbk" data-a="te" data-i="${t.id}" title="${esc(t.t)}"><span class="tn"><i class="kd k${t.c}"></i><span>${esc(t.t)}</span>${st == "live" ? ("<b class=\"nowp\">"+tr("Now")+"</b>") : ""}</span><span class="tt2">${t.s}–${t.e || hm(x.e)}</span></button><span class="pm"><button class="up" data-a="tsh" data-i="${t.id}" data-v="-30" aria-label="${tr("30 minutes earlier")}">${CL}</button><button class="dw" data-a="tsh" data-i="${t.id}" data-v="30" aria-label="${tr("30 minutes later")}">${CR}</button></span></div>`;
    })
    .join("");
  const nl =
      day == TODAY && nm >= lo && nm <= hi
        ? `<div class="nl" style="top:${((nm - lo) / 60) * ph}px"></div>`
        : "",
    auto =
      day == TODAY
        ? Math.max(0, ((nm - lo) / 60) * ph - 100)
        : it.length
          ? Math.max(0, ((it[0].s - lo) / 60) * ph - 40)
          : 0;
  return `<div class="tlw" data-auto="${Math.round(auto)}"><div class="tl" style="--ph:${ph}px;--n:${n}"><div class="hrs">${hours}</div><div class="lane">${slots}${blocks}${nl}</div></div></div>`;
}
function streakW() {
  const R = S.habits
    .map((h) => ({ h, cur: hCur(h.id), best: hBest(h.id), n: hDates(h.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.cur - a.cur || b.best - a.best || b.n - a.n);
  if (!R.length)
    return `<div class="card wdg"><div class="wh"><h3>${tr("Streak")}</h3></div><div class="fl cold">${I.flame}<div><div class="nm">${tr("No streak yet")}</div><div class="mu">${tr("Complete a habit on consecutive scheduled days to start one.")}</div></div></div></div>`;
  const t = R[0],
    on = t.cur > 0,
    l7 = [6, 5, 4, 3, 2, 1, 0]
      .map((i) => {
        const k = shift(TODAY, -i),
          sc = hSch(t.h, k),
          dn = S.hab[t.h.id + "|" + k];
        return `<span class="${dn ? "on" : !sc ? "rest" : "miss"}" title="${k}${sc ? "" : tr(", not scheduled")}">${weekdayShort(DOW[(parse(k).getDay() + 6) % 7])}</span>`;
      })
      .join("");
  const others = R.slice(1)
    .filter((x) => x.cur > 0)
    .slice(0, 2);
  return `<div class="card wdg"><div class="wh"><h3>${tr("Streak")}</h3></div><div class="fl ${on ? "" : "cold"}">${I.flame}<div style="min-width:0"><div class="stn">${t.cur}<span class="mu" style="font-size:14px;font-weight:500"> ${countLabel(t.cur,"day","days")}</span></div><div class="nm">${esc(t.h.n)}</div><div class="mu">${on ? "" : tr("Streak ended. ")}${tr("Longest:")} ${t.best} ${countLabel(t.best,"day","days")}</div></div></div><div class="l7" style="margin:14px 0 0" aria-label="${tr("Last 7 days")}">${l7}</div>${others.map((x) => `<div class="srow"><span>${esc(x.h.n)}</span><span>${x.cur}${tr(" d")}</span></div>`).join("")}</div>`;
}
const QL = ["Short", "Light", "Good", "Great", "Long"];
const englishLabels = [MON.slice(), DOW.slice(), DF.slice(), CATS.map(c => c[0]), QL.slice(), moods.slice()];
function refreshLanguageLabels(){
  [MON,DOW,DF,QL,moods].forEach((list,i)=>{const source=englishLabels[[0,1,2,4,5][i]];source.forEach((label,j)=>list[j]=tr(label));});
  CATS.forEach((cat,i)=>cat[0]=tr(englishLabels[3][i]));
  QL[1]=orbitLanguage === "en" ? "Light" : tr("Light sleep");
}
refreshLanguageLabels();
function stt() {
  sel = TODAY;
  sy = +TODAY.slice(0, 4);
  sMo = TODAY.slice(0, 7);
  if (S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
}
function selectNight(k) {
  if (k > TODAY) return;
  sel = k;
  sy = +k.slice(0, 4);
  sMo = k.slice(0, 7);
  if (S.sleep?.[sel] != null) sh = S.sleep[sel];
}
function selLine(SL) {
  const h = SL[sel];
  return `<div class="sline" aria-live="polite"><i style="background:${h != null ? SC[sq(h)] : "transparent"}"></i>
    ${nightLabel(sel, h)}${h != null ? `<span>${QL[sq(h)]}</span>` : ""}</div>`;
}
function hmo() {
  const [y, m] = ym.split("-").map(Number),
    n = new Date(y, m, 0).getDate(),
    c = TODAY.slice(0, 7);
  return { y, m, n, lim: ym == c ? +TODAY.slice(8) : ym < c ? n : 0 };
}
function hCnt(h, o) {
  let c = 0;
  for (let d = 1; d <= o.lim; d++) {
    const k = o.y + "-" + pad(o.m) + "-" + pad(d);
    if (hSch(h, k) && S.hab[h.id + "|" + k]) c++;
  }
  return c;
}
function hDen(h, o) {
  let n = 0;
  for (let d = 1; d <= o.lim; d++) if (hSch(h, o.y + "-" + pad(o.m) + "-" + pad(d))) n++;
  return n;
}
function hCur(id) {
  const h = S.habits.find((x) => x.id == id);
  if (!h) return 0;
  let n = 0,
    d = TODAY;
  for (let i = 0; i < 800; i++) {
    if (h.start && h.start > d) break;
    if (hSch(h, d)) {
      if (S.hab[id + "|" + d]) n++;
      else if (d != TODAY) break;
    }
    d = shift(d, -1);
  }
  return n;
}
function hLab(h) {
  const d = h.days;
  if (!d || d.length == 7) return tr("Every day");
  if (d.join() == "0,1,2,3,4") return tr("Weekdays");
  if (d.join() == "5,6") return tr("Weekends");
  return d.map((i) => DOW[i]).join(", ");
}
function hmH(h) {
  const o = hmo(),
    s = hCur(h.id);
  return `<span class="nm"><button data-do="habit" data-id="${h.id}">${esc(h.n)}</button></span><span class="st"><b>${hCnt(h, o)}</b> ${tr("of")} ${hDen(h, o)} ${countLabel(hDen(h,o),"day","days")}${s > 1 ? ", " + s + tr("-day streak") : ""}</span><button class="hsch" data-a="hsc" data-h="${h.id}" aria-expanded="${hed == h.id}">${hLab(h)}</button>${hed == h.id ? `<span class="hdays">${DOW.map((x, i) => `<button class="chip" data-a="hdw" data-h="${h.id}" data-d="${i}" aria-pressed="${!h.days || h.days.includes(i)}">${x}</button>`).join("")}</span>` : ""}`;
}
function hsumH() {
  const o = hmo();
  let t = 0,
    p = 0,
    td = 0,
    bs = 0;
  S.habits.forEach((h) => {
    t += hDen(h, o);
    p += hCnt(h, o);
    if (hSch(h, TODAY) && S.hab[h.id + "|" + TODAY]) td++;
    bs = Math.max(bs, hCur(h.id));
  });
  const due = S.habits.filter((h) => hSch(h, TODAY)).length;
  return `<span>${tr("Done today")} <b>${td}/${due}</b></span>
    <span>${MON[o.m-1]} <b>${t ? Math.round((p/t)*100)+"%" : "—"}</b></span>
    <span>${tr("Longest active streak")} <b>${bs}${tr(" d")}</b></span>`;
}
function hUpd(id, b) {
  const on = b.classList.toggle("on");
  b.setAttribute("aria-pressed", on);
  if (b.animate && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    b.animate([{transform:"scale(.87)"},{transform:"scale(1.05)", offset:.64},{transform:"none"}],
      {duration:230,easing:"cubic-bezier(.2,.7,.25,1)"});
  b.title = b.getAttribute("aria-label") + (on ? tr(" · Done") : tr(" · Not done"));
  b.closest(".hrow").querySelector(".hm").innerHTML = hmH(S.habits.find((x) => x.id == id));
  hsel = +id;
  $("hsum").innerHTML = hsumH();
  $("rad").innerHTML = radH();
}
let toastT;
function toast(msg, snap) {
  let t = $("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.innerHTML = esc(msg) + (snap ? ("<button data-a=\"undo\">"+tr("Undo")+"</button>") : "");
  t._s = snap || null;
  t._after = JSON.stringify(S);
  queueMicrotask(() => (t._after = JSON.stringify(S)));
  const replacing = t.classList.contains("show");
  t.className = "show";
  if (replacing && motionAllowed() && t.animate) {
    t.getAnimations?.().forEach(animation => animation.cancel());
    t.animate([{opacity:.55,transform:"translate(-50%, 5px)"},{opacity:1,transform:"translate(-50%, 0)"}],{duration:180,easing:"ease-out"});
  }
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.className = ""), 5000);
}
function clockText() {
  return new Date().toTimeString().slice(0, 8);
}
function tick() {
  const t = iso(new Date());
  const marker = document.querySelector(".week-now");
  if (marker && t === TODAY) {
    marker.style.top = nowM() / 1440 * 100 + "%";
    marker.querySelector("span").textContent = hm(nowM());
  }
  if (t == TODAY) {
    if (
      view == "today" &&
      day == TODAY &&
      !typing() &&
      !document.querySelector("dialog[open]") &&
      (S.tasks[TODAY] || []).some((x) => x.s)
    )
      render();
    return;
  }
  const w = day == TODAY,
    ws = sel == TODAY;
  TODAY = t;
  if (w) day = t;
  if (ws) stt();
  render();
}
let clockTimer,
  lastMinute = Math.floor(Date.now() / 60000);
function updateClock() {
  const now = Date.now();
  const minute = Math.floor(now / 60000);
  if (minute !== lastMinute) {
    lastMinute = minute;
    tick();
  }
  const clock = $("localTime");
  if (clock) clock.textContent = clockText();
  clockTimer = setTimeout(updateClock, 1000 - (now % 1000));
}
document.addEventListener("visibilitychange", () => {
  clearTimeout(clockTimer);
  if (!document.hidden) updateClock();
});
updateClock();
document.addEventListener("keydown", (e) => {
  if (!dataAvailable()) return;
  if (document.querySelector("dialog[open]") || typing() || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (view == "today") {
    if (k == "ArrowLeft") day = shift(day, -1);
    else if (k == "ArrowRight") day = shift(day, 1);
    else if (k.toLowerCase() == "t") day = TODAY;
    else if (k.toLowerCase() == "n") {
      e.preventDefault();
      openEd();
      return;
    } else return;
    resetDay();
    render();
  } else if (view == "sleep") {
    const chart = e.target.closest(".slp [data-chart]");
    if (chart && k.startsWith("Arrow")) {
      const delta = chart.matches(".sd")
        ? { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
        : { ArrowLeft: -1, ArrowRight: 1 };
      if (!delta[k]) return;
      e.preventDefault();
      const next = shift(chart.dataset.k, delta[k]);
      if (next <= TODAY) {
        selectNight(next);
        render();
        document.querySelector(".slp .sel")?.focus({ preventScroll: true });
      }
    } else if (k == "ArrowLeft" || k == "ArrowRight") {
      e.preventDefault();
      selectNight(shift(sel, k == "ArrowLeft" ? -1 : 1));
      render();
    } else if (k == "t" || k == "T") {
      stt();
      render();
    }
  }
});
