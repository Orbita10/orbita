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
const K = "orbit-v2",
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
  S,
  view = "today",
  day = TODAY,
  ym = day.slice(0, 7);
try {
  S = JSON.parse(localStorage.getItem(K));
} catch (e) {}
if (!S || !S.tasks) {
  seed();
  installStarter();
}
if (S.ts == null) S.ts = 1;
function persist() {
  try {
    localStorage.setItem(K, JSON.stringify(S));
  } catch (e) {
    document.getElementById("warning").hidden = false;
  }
}
function save() {
  const undo = document.getElementById("toast");
  if (undo?._s && undo._after !== JSON.stringify(S)) {
    undo.className = "";
    undo._s = null;
  }
  S.ts = Date.now();
  persist();
  push();
}

function seed() {
  S = { tasks: {}, habits: [], hab: {}, notes: {}, mood: {}, id: 100, ts: 0 };
}
const pct = (k) => {
  const L = S.tasks[k] || [];
  return L.length ? L.filter((t) => t.d).length / L.length : null;
};
const $ = (id) => document.getElementById(id);
function mCal() {
  const [y, m] = ym.split("-").map(Number),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    n = new Date(y, m, 0).getDate();
  let cells = DOW.map((d) => `<div class="dw">${d}</div>`).join("") + "<i></i>".repeat(off),
    tot = 0,
    dn = 0,
    sum = 0,
    cnt = 0,
    best = null,
    st = 0,
    bs = 0;
  for (let d = 1; d <= n; d++) {
    const k = y + "-" + pad(m) + "-" + pad(d),
      L = previewTasks(k),
      x = L.filter((t) => t.d).length,
      p = L.length ? x / L.length : null;
    if (L.length) {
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
    cells += `<button class="cell ${k == TODAY ? "now" : ""}" data-a="go" data-k="${k}" aria-label="${k}, ${x} of ${L.length} tasks complete" style="--p:${p == null ? 0 : Math.round(p * 28)}%">${d}<span class="preview">${L.slice(
      0,
      2,
    )
      .map((t) => `<span title="${esc(t.t)}"><i class="kd k${t.c}"></i>${esc(t.t)}</span>`)
      .join(
        "",
      )}</span><small>${p == null ? "" : x + "/" + L.length + " · " + Math.round(p * 100) + "%"}</small></button>`;
  }
  return `<div class="card"><div class="cal">${cells}</div></div>
 <div class="stats"><div class="card"><span class="mu">Completed</span><b>${dn}/${tot}</b></div><div class="card"><span class="mu">Average day</span><b>${cnt ? Math.round((sum / cnt) * 100) : 0}%</b></div><div class="card"><span class="mu">Best streak</span><b>${bs} d</b></div><div class="card"><span class="mu">Best day</span><b>${best ? MON[m - 1].slice(0, 3) + " " + best[0] : "—"}</b></div></div>`;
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
  bcat = 0,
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
    f = (d) => MON[d.getMonth()].slice(0, 3) + " " + d.getDate();
  return f(a) + " – " + f(b) + ", " + b.getFullYear();
}
function mBoard() {
  const W = WS(),
    cols = Array.from({ length: 7 }, (_, i) => shift(W, i));
  // Keep any previously saved backlog available until it has been scheduled.
  if (S.inbox?.length) cols.unshift("inbox");
  let tot = 0,
    dn = 0,
    busy = null;
  const H = cols
    .map((k) => {
      const inb = k == "inbox";
      if (!inb) ensure(k);
      const L = inb ? S.inbox || [] : S.tasks[k] || [],
        x = L.filter((t) => t.d).length,
        d = inb ? null : parse(k);
      if (!inb) {
        tot += L.length;
        dn += x;
        if (L.length && (!busy || L.length > busy[1])) busy = [k, L.length];
      }
      const pv = inb ? null : shift(k, -1),
        nx = inb ? W : shift(k, 1);
      const items = L.map((t) => {
        const a = `data-c="${k}" data-i="${t.id}"`;
        return `<div class="pt ${t.d ? "dn" : ""}" draggable="true" ${a}><button class="ck" data-a="bt" ${a} aria-label="Toggle">${t.d ? CK : ""}</button><span class="pn"><i class="kd k${t.c}"></i>${esc(t.t)}</span><span class="pm">${pv ? `<button data-a="bm" ${a} data-to="${pv}" aria-label="Move earlier">${CL}</button>` : ""}${nx ? `<button data-a="bm" ${a} data-to="${nx}" aria-label="Move later">${CR}</button>` : ""}<button data-a="bx" ${a} aria-label="Delete">${XI}</button></span></div>`;
      }).join("");
      const head = inb
        ? `<div class="dh"><div><b class="dt">Backlog</b><span class="mu">Not scheduled</span></div><span class="pill">${L.length}</span></div>`
        : `<button class="dh" data-a="go" data-k="${k}" aria-label="Open ${k}"><div><b class="dt">${d.getDate()}</b><span class="mu">${DOW[(d.getDay() + 6) % 7]}${k == TODAY ? ", today" : ""}</span></div><span class="pill">${L.length ? x + "/" + L.length : "0"}</span></button>`;
      return `<div class="dcol ${k == TODAY ? "now" : ""}" data-c="${k}">${head}<div class="dl">${items || '<div class="empty">Drop a task here</div>'}</div><input class="bin" data-c="${k}" placeholder="+ Add task" aria-label="Add task" autocomplete="off"></div>`;
    })
    .join("");
  const cfg = `<div class="g"><span class="lb">${tot} planned, ${dn} done${busy ? ", busiest: " + DOW[(parse(busy[0]).getDay() + 6) % 7] : ""}</span></div>`;
  return `<div class="card btool">${cfg}<div class="g"><span class="lb">New tasks go to</span><select id="bcat" aria-label="Category">${CATS.map((c, i) => `<option value="${i}" data-k="${i}" ${bcat == i ? "selected" : ""}>${c[0]}</option>`).join("")}</select></div></div><div class="board ${mv == "week" ? "w7" : ""}">${H}</div>`;
}
function vMonth() {
  const body = mv == "cal" ? mCal() : mBoard(),
    sw = swp,
    ip = pmv;
  swp = false;
  pmv = MVI[mv];
  return `<div class="hd"><div><h1>${mTitle()}</h1></div><div class="ctl"><div class="seg3" style="--i:${MVI[mv]};--from:${ip}" role="tablist" aria-label="Planner view">${[
    ["cal", "Calendar"],
    ["week", "Week"],
  ]
    .map(
      ([v, l]) =>
        `<button role="tab" aria-selected="${mv == v}" class="${mv == v ? "on" : ""}" data-a="mvv" data-v="${v}">${l}</button>`,
    )
    .join(
      "",
    )}</div><div class="nav">${mv == "cal" ? `<button data-a="mp" aria-label="Previous month">${CL}</button><button data-a="mn" aria-label="Next month">${CR}</button>` : `<button data-a="wp" aria-label="Previous">${CL}</button><button data-a="wt">This week</button><button data-a="wn" aria-label="Next">${CR}</button>`}</div></div></div><div class="mvw ${sw ? "swap" : ""}">${body}</div>`;
}
function vHabits() {
  const o = hmo();
  const rows = S.habits
    .map((h) => {
      let dots = "";
      for (let d = 1; d <= o.n; d++) {
        const k = o.y + "-" + pad(o.m) + "-" + pad(d),
          on = S.hab[h.id + "|" + k];
        const scheduled = hSch(h, k),
          label = esc(h.n) + ", " + MON[o.m - 1] + " " + d;
        const status = on ? "Done" : !scheduled ? "Not scheduled" : k > TODAY ? "Upcoming" : "Not done";
        dots += `<button class="hdot trackDot ${on ? "on" : ""} ${k == TODAY ? "now" : ""}" data-a="hb" data-h="${h.id}" data-k="${k}" ${k > TODAY || !scheduled ? "disabled" : ""} aria-pressed="${!!on}" aria-label="${label}" title="${label} · ${status}"><span>${d}</span></button>`;
      }
      return `<div class="hrow" style="--hc:${hcol(h)}"><div class="hm">${hmH(h)}</div><div class="hg" style="--n:${o.n}">${dots}</div><button class="x" data-a="dh" data-h="${h.id}" aria-label="Delete habit" title="Delete habit">${XI}</button></div>`;
    })
    .join("");
  return `<div class="hd"><div><h1>Habits</h1><span>${MON[o.m - 1]} ${o.y}</span></div><div class="nav"><button data-a="mp" aria-label="Previous month">${CL}</button><button data-a="mn" aria-label="Next month">${CR}</button></div><button class="primary" id="hi" data-do="newHabit">${ic("plus")}Add habit</button></div>
 <div class="stats s3" id="hsum">${hsumH()}</div><div class="radw" id="rad">${radH()}</div><div class="card hl">${rows || '<p class="mu">No habits yet. Use Add habit to set up your first routine.</p>'}</div>`;
}
let lv = "";
function render() {
  const quickDraft = $("quickTitle")?.dataset.k === day ? $("quickTitle").value : "",
    previous = document.activeElement?.dataset;
  const activeKey = previous?.a ?? previous?.do;
  const board = document.querySelector(".board"),
    scrollBoard = board?.scrollLeft;
  side();
  const A = $("app"),
    tw0 = document.querySelector(".tlw"),
    tws = tw0 ? tw0.scrollTop : null,
    o = document.querySelector(".sc"),
    x = o ? o.scrollLeft : 0,
    key = view + sy + sm,
    fresh = lv != key;
  lv = key;
  A.dataset.v = view;
  A.innerHTML =
    '<div class="pg">' +
    (view == "today"
      ? vToday()
      : view == "month"
        ? vMonth()
        : view == "sleep"
          ? vSleep()
          : view == "theme"
            ? vTheme()
            : view == "insights"
              ? vInsights()
              : view == "goals"
                ? vGoals()
                : vHabits()) +
    "</div>";
  if (view === "goals") initGoalCalendar();
  if ($("quickTitle") && quickDraft && $("quickTitle").dataset.k === day)
    $("quickTitle").value = quickDraft;
  if (board && document.querySelector(".board"))
    document.querySelector(".board").scrollLeft = scrollBoard;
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
  const q = document.querySelector(".sc");
  if (q)
    q.scrollLeft = fresh
      ? Math.max(
          0,
          q.scrollWidth * Math.min(1, (parse(TODAY) - new Date(sy, 0, 1)) / 31536e6) - q.clientWidth / 2,
        )
      : x;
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
  if (a == "v") {
    view = D.v;
    ws = null;
    if (view == "sleep" && S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
    if (view == "today") day = TODAY;
    else ym = day.slice(0, 7);
  } else if (a == "tg") {
    const t = S.tasks[day].find((t) => t.id == D.i);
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
    const k = D.h + "|" + D.k;
    S.hab[k] ? delete S.hab[k] : (S.hab[k] = 1);
    if (view == "habits") {
      save();
      hUpd(D.h, b);
      return;
    }
  } else if (a == "dh") {
    const sn = JSON.stringify(S);
    b.closest(".hrow").classList.add("out");
    setTimeout(() => {
      S.habits = S.habits.filter((h) => h.id != D.h);
      Object.keys(S.hab).forEach((k) => {
        if (k.split("|")[0] == D.h) delete S.hab[k];
      });
      save();
      render();
      toast("Habit deleted", sn);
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
  } else if (a == "sd") {
    sel = D.k;
    if (S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
  } else if (a == "sdp" || a == "sdn") {
    const n = shift(sel, a == "sdp" ? -1 : 1);
    if (n <= TODAY) {
      sel = n;
      sy = +n.slice(0, 4);
      sMo = n.slice(0, 7);
      if (S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
    }
  } else if (a == "sm") sh = Math.max(0, sh - 0.5);
  else if (a == "sp") sh = Math.min(24, sh + 0.5);
  else if (a == "ss") {
    (S.sleep = S.sleep || {})[sel] = sh;
    const tt = (S.sleepT || {})[sel];
    if (tt) {
      const m = sMin(tt);
      if (m == null || Math.round(m / 30) / 2 != sh) delete S.sleepT[sel];
    }
    toast("Sleep saved");
  } else if (a == "sx") {
    const sn = JSON.stringify(S);
    if (S.sleep) delete S.sleep[sel];
    if (S.sleepT) delete S.sleepT[sel];
    toast("Entry deleted", sn);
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
    toast("Moved to today", sn);
  } else if (a == "cs") {
    (S.tasks[shift(TODAY, -1)] || []).forEach((t) => {
      t.mv = 1;
    });
  } else if (a == "ex") {
    const u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })),
      l = document.createElement("a");
    l.href = u;
    l.download = "orbit-backup-" + TODAY + ".json";
    document.body.appendChild(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    return;
  } else if (a == "im") {
    $("fi").click();
    return;
  } else if (a == "gi") {
    signIn();
    return;
  } else if (a == "so") {
    fb.Au.signOut(fb.auth);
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
    toast("Task deleted", sn);
  } else if (a == "bm") bmove(D.c, D.i, D.to);
  else if (a == "hsel") {
    hsel = +D.h;
    $("rad").innerHTML = radH();
    return;
  } else if (a == "hr") {
    hr = D.v;
    $("rad").innerHTML = radH();
    return;
  } else if (a == "hfocus") {
    const i = $("hi");
    if (i) i.click();
    return;
  } else if (a == "hdt") {
    const k = D.h + "|" + TODAY;
    S.hab[k] ? delete S.hab[k] : (S.hab[k] = 1);
  } else if (a == "gt") {
    const g = (S.goals || []).find((x) => x.id == D.g);
    if (g) {
      g.d = !g.d;
      if (g.d) {
        g.prev = g.p;
        g.p = 100;
      } else g.p = g.prev || 0;
    }
  } else if (a == "gx") {
    const sn = JSON.stringify(S);
    S.goals = (S.goals || []).filter((x) => x.id != D.g);
    toast("Goal deleted", sn);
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
    setT(D.t);
    applyTheme();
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
  if (a == "tg" || a == "md" || a == "hb") {
    const p = document.querySelector(
      '[data-a="' +
        a +
        '"]' +
        (D.i ? '[data-i="' + D.i + '"]' : "") +
        (D.h ? '[data-h="' + D.h + '"]' : "") +
        (D.k ? '[data-k="' + D.k + '"]' : ""),
    );
    if (p) p.classList.add("pop");
  }
  if (a == "pr") {
    const q = $("mr");
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id == "nt") {
    S.notes[day] = e.target.value;
    save();
  }
  if (e.target.id == "mr") {
    (S.refl = S.refl || {})[ym] = e.target.value;
    save();
  }
});
const SC = ["#ff897c", "#f2bf77", "#78c4bd", "#82aeff", "#bc9cf5"],
  sq = (h) => (h < 6 ? 0 : h < 7 ? 1 : h < 8 ? 2 : h < 9 ? 3 : 4),
  nw = (n) => (n == 1 ? "night" : "nights");
let sel = TODAY,
  sh = 7.5,
  sy = +TODAY.slice(0, 4),
  sm = "year",
  sMo = TODAY.slice(0, 7);
const LEG = () =>
  `<div class="lg"><span>Hours slept</span>${[
    ["< 6 h", 0],
    ["6 h", 1],
    ["7 h", 2],
    ["8 h", 3],
    ["9+ h", 4],
  ]
    .map((x) => `<i style="background:${SC[x[1]]}"></i>${x[0]}`)
    .join("")}</div>`;
function vSleep() {
  const SL = S.sleep || {};
  let cnt = 0,
    sum = 0,
    good = 0,
    card = "",
    dist = [0, 0, 0, 0, 0],
    ttl = "";
  const T = (h) => {
    if (h != null) {
      cnt++;
      sum += h;
      if (h >= 7) good++;
      dist[sq(h)]++;
    }
  };
  if (sm == "year") {
    const Y = sy,
      off = (new Date(Y, 0, 1).getDay() + 6) % 7,
      nd = Math.round((new Date(Y + 1, 0, 1) - new Date(Y, 0, 1)) / 864e5),
      wk = Math.ceil((off + nd) / 7);
    ttl = Y;
    let dots = "<i></i>".repeat(off),
      lab = "";
    for (let d = 0; d < nd; d++) {
      const dt = new Date(Y, 0, 1 + d),
        k = iso(dt),
        h = SL[k];
      if (dt.getDate() == 1)
        lab += `<span style="left:${((Math.floor((off + d) / 7) / wk) * 100).toFixed(3)}%">${MON[dt.getMonth()].slice(0, 3)}</span>`;
      T(h);
      const label =
        DOW[(dt.getDay() + 6) % 7] +
        ", " +
        MON[dt.getMonth()] +
        " " +
        dt.getDate() +
        " · " +
        (h != null ? h + " h" : k > TODAY ? "Upcoming" : "Not logged");
      dots += `<button class="sd trackDot ${h != null ? "f" : ""} ${k == sel ? "sel" : ""}" data-a="sd" data-k="${k}" ${k > TODAY ? "disabled" : ""} aria-pressed="${k == sel}" aria-label="${label}" ${h != null ? 'style="--dot:' + SC[sq(h)] + '"' : ""} title="${label}"></button>`;
    }
    card = `<div class="slp"><div class="sh"><b>${Y}</b><span>${cnt} ${nw(cnt)}</span></div>
      <div class="sleepMap"><div class="weekLabels" aria-hidden="true">${DOW.map((d, i) => `<span>${i % 2 ? "" : d}</span>`).join("")}</div>
      <div class="sc"><div class="sy" style="--w:${wk}"><div class="sl">${lab}</div><div class="sg">${dots}</div></div></div></div>${selLine(SL)}${LEG()}</div>`;
  } else {
    const [y, m] = sMo.split("-").map(Number),
      n = new Date(y, m, 0).getDate();
    let bars = "";
    ttl = MON[m - 1] + " " + y;
    for (let d = 1; d <= n; d++) {
      const k = y + "-" + pad(m) + "-" + pad(d),
        h = SL[k];
      T(h);
      bars += `<button class="bc ${k == sel ? "sel" : ""}" data-a="sd" data-k="${k}" ${k > TODAY ? "disabled" : ""} aria-pressed="${k == sel}" title="${k}${h != null ? ": " + h + " h" : ""}"><u style="${h != null ? "height:" + Math.round((Math.min(h, 12) / 12) * 82) + "%;background:" + SC[sq(h)] : "height:3px;background:var(--bd)"}"></u><small>${d == 1 || d % 5 == 0 ? d : ""}</small></button>`;
    }
    card = `<div class="slp"><div class="sh"><b class="m">${ttl}</b><span>${cnt} ${nw(cnt)}</span></div><div class="bars">${bars}</div>${selLine(SL)}${LEG()}</div>`;
  }
  let w = 0,
    wn = 0,
    sk = 0;
  for (let i = 0; i < 7; i++) {
    const h = SL[shift(TODAY, -i)];
    if (h != null) {
      w += h;
      wn++;
    }
  }
  {
    let d = TODAY;
    if (!(SL[d] >= 7)) d = shift(d, -1);
    while (SL[d] >= 7) {
      sk++;
      d = shift(d, -1);
    }
  }
  const d = parse(sel),
    has = SL[sel] != null,
    isT = sel == TODAY,
    DL = ["< 6 h", "6 h", "7 h", "8 h", "9+ h"];
  return `<div class="hd"><div><span class="mu">Sleep tracker</span><h1>Sleep</h1></div><div class="nav"><button class="${sm == "year" ? "on" : ""}" data-a="sv" data-v="year">Year</button><button class="${sm == "month" ? "on" : ""}" data-a="sv" data-v="month">Month</button><button data-a="yp" aria-label="Previous">${CL}</button><button data-a="stt">Today</button><button data-a="yn" aria-label="Next">${CR}</button></div></div>
 ${card}
 <div class="stats"><div class="card"><span class="mu">Average sleep</span><b>${cnt ? (sum / cnt).toFixed(1) + " h" : "—"}</b></div><div class="card"><span class="mu">Last 7 nights</span><b>${wn ? (w / wn).toFixed(1) + " h" : "—"}</b></div><div class="card"><span class="mu">Nights 7+ h</span><b>${good}</b></div><div class="card"><span class="mu">7+ h streak</span><b>${sk} d</b></div></div>
 <div class="two"><div class="card"><h3>${isT ? "Today" : "Selected night"}</h3><div class="stp"><button data-a="sdp" aria-label="Previous night">${CL}</button><span class="dl">${DF[(d.getDay() + 6) % 7]}, ${MON[d.getMonth()]} ${d.getDate()}</span><button data-a="sdn" aria-label="Next night" ${isT ? "disabled" : ""}>${CR}</button>${isT ? "" : '<button class="chip pri" data-a="stt">Back to today</button>'}</div>
 <div class="stp"><button data-a="sm" aria-label="Less">−</button><b>${sh} h</b><button data-a="sp" aria-label="More">+</button><span class="ql"><i style="background:${SC[sq(sh)]}"></i>${QL[sq(sh)]}</span></div>
 <div class="chips">${[5, 6, 7, 8, 9].map((v) => `<button class="chip ${sh == v ? "pri" : ""}" data-a="sq" data-v="${v}">${v} h</button>`).join("")}</div>
 <div class="stp"><button class="chip pri" data-a="ss">${has ? "Update" : "Save"}</button>${has ? '<button class="chip" data-a="sx">Delete entry</button>' : ""}</div></div>
 <div class="card"><h3>Distribution, ${ttl}</h3>${DL.map((l, i) => `<div class="br"><span>${l}</span><div class="meter"><u style="width:${cnt ? (dist[i] / cnt) * 100 : 0}%;background:${SC[i]}"></u></div><span>${dist[i]}</span></div>`).join("")}</div></div>`;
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
    L.push({ id: S.id++, t: r.t, c: r.c, d: false, rid: r.id, ...(r.s ? { s: r.s, e: r.e } : {}) });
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
    ? `<div class="card cv"><span>${n} unfinished from yesterday</span><span><button class="chip" data-a="cv">Move to today</button> <button class="chip" data-a="cs">Dismiss</button></span></div>`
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
function vInsights() {
  const SL = S.sleep || {},
    lo = [],
    hi = [];
  Object.keys(S.tasks).forEach((k) => {
    const p = pct(k),
      h = SL[k];
    if (p != null && h != null) (h >= 7 ? hi : lo).push(p);
  });
  const av = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 100) : null),
    a1 = av(lo),
    a2 = av(hi),
    ok = lo.length >= 3 && hi.length >= 3;
  let done = 0,
    tot = 0,
    bd = null;
  for (let i = 0; i < 7; i++) {
    const k = shift(TODAY, -i),
      p = pct(k);
    (S.tasks[k] || []).forEach((t) => {
      tot++;
      if (t.d) done++;
    });
    if (p != null && (!bd || p > bd[1])) bd = [k, p];
  }
  const bar = (l, v, c) =>
    `<div class="br"><span>${l}</span><div class="meter"><u style="width:${v || 0}%;background:${c}"></u></div><span>${v == null ? "—" : v + "%"}</span></div>`;
  const msg = ok
    ? a2 >= a1
      ? `On days you slept 7+ hours you finished ${a2 - a1} points more of your tasks.`
      : `You finish more on shorter-sleep days (${a1 - a2} points). Keep logging to see if it holds.`
    : "Log sleep and tasks for a few days (3+ nights under and over 7 h) and the comparison appears here.";
  return `<div class="hd"><div><span class="mu">Patterns in your data</span><h1>Insights</h1><span>${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</span></div><div class="nav"><button data-a="mp" aria-label="Previous month">${CL}</button><button data-a="mn" aria-label="Next month">${CR}</button></div></div>
 <div class="two"><div class="card"><h3>Sleep vs productivity</h3>${ok ? bar("< 7 h", a1, SC[0]) + bar("7+ h", a2, SC[2]) : ""}<p class="mu">${msg}</p></div>
 <div class="card"><h3>Last 7 days</h3><div class="insStats"><div class="card"><span class="mu">Done</span><b>${done}/${tot}</b></div><div class="card"><span class="mu">Streak</span><b>${streakN()} d</b></div></div><p class="mu">${bd ? "Best day: " + MON[+bd[0].slice(5, 7) - 1].slice(0, 3) + " " + +bd[0].slice(8) + " (" + Math.round(bd[1] * 100) + "%)" : "No tasks logged yet."}</p></div></div>${insMonth()}`;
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
  const [y, m] = ym.split("-").map(Number),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    n = new Date(y, m, 0).getDate(),
    wk = [],
    cat = [0, 0, 0, 0],
    ct = [0, 0, 0, 0];
  for (let d = 1; d <= n; d++) {
    const L = S.tasks[y + "-" + pad(m) + "-" + pad(d)] || [],
      w = Math.floor((off + d - 1) / 7);
    wk[w] = wk[w] || [0, 0];
    L.forEach((t) => {
      wk[w][1]++;
      ct[t.c]++;
      if (t.d) {
        wk[w][0]++;
        cat[t.c]++;
      }
    });
  }
  const bar = (l, a, b) =>
    `<div class="br"><span>${l}</span><div class="meter"><u style="width:${b ? (a / b) * 100 : 0}%"></u></div><span>${a}/${b}</span></div>`;
  return `<div class="two" style="margin-top:16px"><div class="card"><h3>By week, ${MON[m - 1]}</h3>${wk.map((w, i) => bar("Week " + (i + 1), w[0], w[1])).join("")}</div><div class="card"><h3>By category, ${MON[m - 1]}</h3>${CATS.map((c, i) => bar('<i class="kd k' + i + '"></i>' + c[0], cat[i], ct[i])).join("")}</div></div>`;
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
  let b = 0,
    r = 0,
    d = ks[0];
  while (d <= TODAY) {
    if (hSch(h, d)) {
      if (S.hab[id + "|" + d]) {
        r++;
        if (r > b) b = r;
      } else if (d != TODAY) r = 0;
    }
    d = shift(d, 1);
  }
  return b;
}
function radH() {
  const hs = S.habits.slice(0, 9),
    N = 9,
    cx = 260,
    cy = 214,
    R = 118,
    f1 = (v) => v.toFixed(1);
  if (!S.habits.some((h) => h.id == hsel)) hsel = hs[0] ? hs[0].id : null;
  const ang = (i) => ((-90 + 40 * i) * Math.PI) / 180,
    pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))],
    ring = (f) =>
      [...Array(N)]
        .map((_, i) =>
          pt(i, R * f)
            .map(f1)
            .join(","),
        )
        .join(" "),
    rs = hs.map(hRate),
    vp = rs.map((r, i) => pt(i, R * Math.max(0.05, r.r)));
  let g =
    [0.25, 0.5, 0.75, 1].map((f) => `<polygon class="rg" points="${ring(f)}"/>`).join("") +
    [...Array(N)]
      .map((_, i) => {
        const [x, y] = pt(i, R);
        return `<line class="rg" x1="${cx}" y1="${cy}" x2="${f1(x)}" y2="${f1(y)}"/>`;
      })
      .join("");
  if (hs.length >= 2)
    g += `<polygon class="rpl" points="${vp.map((p) => p.map(f1).join(",")).join(" ")}"/>`;
  for (let i = 0; i < N; i++) {
    const [lx, ly] = pt(i, R + 22),
      c = Math.cos(ang(i)),
      sn = Math.sin(ang(i)),
      an = c > 0.3 ? "start" : c < -0.3 ? "end" : "middle",
      y0 = ly + (sn < -0.5 ? -14 : sn > 0.5 ? 6 : -2),
      h = hs[i];
    if (h) {
      const r = rs[i],
        nm = h.n.length > 12 ? h.n.slice(0, 11) + "…" : h.n,
        on = !!S.hab[h.id + "|" + TODAY],
        [vx, vy] = vp[i];
      g += `<g class="ax ${h.id == hsel ? "sel" : ""}" data-a="hsel" data-h="${h.id}" tabindex="0" role="button" aria-label="${esc(h.n)}, ${r.p}%"><circle class="hit" cx="${f1(vx)}" cy="${f1(vy)}" r="16"/><circle class="vx ${on ? "dn" : ""}" cx="${f1(vx)}" cy="${f1(vy)}" r="5"/><text class="ln" x="${f1(lx)}" y="${f1(y0)}" text-anchor="${an}">${esc(nm)}</text><text class="lp" x="${f1(lx)}" y="${f1(y0 + 14)}" text-anchor="${an}">${r.p}%</text></g>`;
    } else
      g += `<g class="ax em" data-a="hfocus" tabindex="0" role="button" aria-label="Add habit"><text x="${f1(lx)}" y="${f1(y0 + 6)}" text-anchor="${an}">+ habit</text></g>`;
  }
  const o = hmo(),
    avg = rs.length ? Math.round(rs.reduce((a, r) => a + r.p, 0) / rs.length) : 0,
    rl = hr == "7" ? "Last 7 days" : hr == "30" ? "Last 30 days" : MON[o.m - 1];
  const chips = [
    ["7", "7 days"],
    ["30", "30 days"],
    ["M", "Month"],
  ]
    .map(
      ([v, l]) =>
        `<button class="chip" data-a="hr" data-v="${v}" aria-pressed="${hr == v}">${l}</button>`,
    )
    .join("");
  const h = S.habits.find((x) => x.id == hsel);
  let det;
  if (h) {
    const r = hRate(h),
      cur = hCur(h.id),
      all = hDates(h.id),
      last = all.length ? all[all.length - 1] : null,
      on = !!S.hab[h.id + "|" + TODAY],
      srt = rs.map((x, i) => [x.p, hs[i].n]).sort((a, b) => a[0] - b[0]);
    const l7 = [6, 5, 4, 3, 2, 1, 0]
      .map((i) => {
        const k = shift(TODAY, -i);
        return `<span class="${S.hab[h.id + "|" + k] ? "on" : ""}" title="${k}">${DOW[(parse(k).getDay() + 6) % 7][0]}</span>`;
      })
      .join("");
    det = `<h3>${rl}</h3><p class="hn">${esc(h.n)}</p><div class="pc"><b>${r.p}%</b><span class="mu">${r.c} of ${r.n} ${r.n == 1 ? "day" : "days"}</span></div><div class="l7" aria-label="Last 7 days">${l7}</div>
  <div class="kv"><div><span>Current streak</span><b>${cur} d</b></div><div><span>Best streak</span><b>${hBest(h.id)} d</b></div><div><span>Total days</span><b>${all.length}</b></div><div><span>Last done</span><b>${last ? (last == TODAY ? "Today" : MON[+last.slice(5, 7) - 1].slice(0, 3) + " " + +last.slice(8)) : "—"}</b></div></div>
  <button class="chip pri" data-a="hdt" data-h="${h.id}" ${!on && !hSch(h, TODAY) ? "disabled" : ""}>${on ? "Undo today" : hSch(h, TODAY) ? "Mark done today" : "Rest day"}</button>${srt.length > 1 && srt[0][0] !== srt.at(-1)[0] ? `<p class="tip">Strongest: <b>${esc(srt[srt.length - 1][1])}</b> (${srt[srt.length - 1][0]}%). Needs attention: <b>${esc(srt[0][1])}</b> (${srt[0][0]}%). Start there.</p>` : ""}`;
  } else
    det = `<h3>Habit details</h3><p class="mu">Choose Add habit. Each habit gets one corner of the nonagon, up to nine.</p>`;
  return `<div class="card rad"><div class="rhd"><h3>Habit consistency</h3><div class="g">${chips}</div></div><svg viewBox="0 0 520 430" role="img" aria-label="Nonagon chart of habit completion">${g}</svg><div class="rleg"><span><i></i>Not done today</span><span><i class="dn"></i>Done today</span><span>Rings: 25, 50, 75, 100%</span>${S.habits.length > 9 ? `<span>Showing 9 of ${S.habits.length}</span>` : ""}</div></div><div class="card hdet">${det}</div>`;
}
function dueTxt(g) {
  if (!g.due) return "No target date";
  const n = Math.round((parse(g.due) - parse(TODAY)) / 864e5),
    f = MON[+g.due.slice(5, 7) - 1].slice(0, 3) + " " + +g.due.slice(8);
  return (
    f + ", " + (g.d ? "completed" : n < 0 ? -n + " d overdue" : n == 0 ? "due today" : "in " + n + " d")
  );
}
function vGoals() {
  const G = S.goals || [],
    ac = G.filter((g) => !g.d),
    dn = G.filter((g) => g.d),
    avg = ac.length ? Math.round(ac.reduce((a, g) => a + g.p, 0) / ac.length) : 0,
    [y, m] = ym.split("-").map(Number);
  const gi = (g) =>
    `<div class="gl ${g.d ? "dn" : ""}"><button class="ck" data-a="gt" data-g="${g.id}" aria-label="Toggle goal">${g.d ? CK : ""}</button><div class="gb"><div class="gt">${esc(g.t)}</div><div class="gm mu">${dueTxt(g)}</div><div class="gp"><input type="range" class="gr" min="0" max="100" step="5" value="${g.p}" data-g="${g.id}" aria-label="Progress, ${esc(g.t)}"><b>${g.p}%</b></div></div><button class="x" data-a="gx" data-g="${g.id}" aria-label="Delete goal">${XI}</button></div>`;
  return `<div class="hd"><div><h1>Goals</h1></div><div class="nav"><button data-a="mp" aria-label="Previous month">${CL}</button><button disabled style="min-width:132px">${MON[m - 1]} ${y}</button><button data-a="mn" aria-label="Next month">${CR}</button></div></div>
 <div class="stats s3"><div class="card"><span class="mu">Active</span><b>${ac.length}</b></div><div class="card"><span class="mu">Completed</span><b>${dn.length}</b></div><div class="card"><span class="mu">Average progress</span><b>${avg}%</b></div></div>
 <div class="gcols"><div><div class="add goalForm"><input id="gi" placeholder="New goal" aria-label="Goal name" autocomplete="off"><button type="button" id="gd" popovertarget="goalPicker" aria-haspopup="dialog">${ic("month")}<span>Target date</span></button><div id="goalPicker" popover="auto" role="dialog" aria-label="Choose target date"></div><button class="chip pri" data-do="newGoal">Add goal</button></div><div class="card"><h3>Active goals</h3>${ac.map(gi).join("") || '<p class="mu">No active goals. Add the first one above.</p>'}${dn.length ? `<div class="sub">Completed</div>${dn.map(gi).join("")}` : ""}</div></div>
 <div class="card refl" style="margin-top:0"><h3>Month reflection, ${MON[m - 1]}</h3><div class="chips">${["What went well", "What got in the way", "What I learned", "Plan for next month"].map((t) => `<button class="chip" data-a="pr" data-t="${t}">+ ${t}</button>`).join("")}</div><textarea id="mr" placeholder="Sum up the month: what worked, what to change…">${esc((S.refl || {})[ym] || "")}</textarea><span class="mu sv">Saved automatically</span></div></div>`;
}
document.addEventListener("dragstart", (e) => {
  const t = e.target.closest && e.target.closest(".pt");
  if (!t) return;
  e.dataTransfer.setData("text/plain", t.dataset.c + "|" + t.dataset.i);
  e.dataTransfer.effectAllowed = "move";
  t.classList.add("dragging");
});
document.addEventListener("dragend", () =>
  document.querySelectorAll(".dragging,.over").forEach((x) => x.classList.remove("dragging", "over")),
);
document.addEventListener("dragover", (e) => {
  const c = e.target.closest && e.target.closest(".dcol");
  if (!c) return;
  e.preventDefault();
  document.querySelectorAll(".over").forEach((x) => x !== c && x.classList.remove("over"));
  c.classList.add("over");
});
document.addEventListener("drop", (e) => {
  const c = e.target.closest && e.target.closest(".dcol");
  if (!c) return;
  e.preventDefault();
  const [f, i] = (e.dataTransfer.getData("text/plain") || "|").split("|");
  if ((f == "inbox" || validDate(f)) && /^\d+$/.test(i)) {
    bmove(f, i, c.dataset.c);
    save();
    render();
  }
});
document.addEventListener("keydown", (e) => {
  const t = e.target;
  if ((e.key == "Enter" || e.key == " ") && t.matches && t.matches(".ax")) {
    e.preventDefault();
    t.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return;
  }
  if (e.key != "Enter" || !t.classList) return;
  if (t.classList.contains("bin")) {
    const v = t.value.trim();
    if (!v) return;
    const c = t.dataset.c,
      sl = $("bcat");
    bcat = sl ? +sl.value : 0;
    bl(c).push({ id: S.id++, t: v, c: bcat, d: false });
    save();
    render();
    const n = document.querySelector('.bin[data-c="' + c + '"]');
    if (n) n.focus();
  } else if (t.id == "gi") {
    const v = t.value.trim();
    if (!v) return;
    (S.goals = S.goals || []).push({
      id: S.id++,
      t: v,
      due: ($("gd") || {}).value || "",
      p: 0,
      d: false,
    });
    save();
    render();
    const n = $("gi");
    if (n) n.focus();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.classList && t.classList.contains("gr")) {
    const g = (S.goals || []).find((x) => x.id == t.dataset.g);
    if (g) {
      g.p = +t.value;
      g.d = g.p == 100;
      t.nextElementSibling.textContent = g.p + "%";
      save();
    }
  }
});
document.addEventListener("change", (e) => {
  if (e.target.classList && e.target.classList.contains("gr")) render();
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
  fv = (ml) => (ml >= 1000 ? Math.round(ml / 10) / 100 + " L" : ml + " ml"),
  fd = (m) =>
    m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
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
        `<button class="slot" style="top:${i * ph}px;height:${ph}px" data-a="ns" data-m="${lo + i * 60}" tabindex="-1" aria-label="Add task at ${H(i)}:00">+ ${H(i)}:00</button>`,
    )
    .join("");
  const blocks = it
    .map((x) => {
      const t = x.t,
        st = tState(t),
        h = ((x.e - x.s) / 60) * ph;
      return `<div class="tb k${t.c} ${st} ${h < 46 ? "sm" : ""}" style="top:${((x.s - lo) / 60) * ph}px;height:${Math.max(h, 26)}px;left:calc(${x.c}*100%/${x.n} + 2px);width:calc(100%/${x.n} - 4px)"><button class="ck" data-a="tg" data-i="${t.id}" aria-label="Toggle ${esc(t.t)}">${t.d ? CK : ""}</button><button class="tbk" data-a="te" data-i="${t.id}" title="${esc(t.t)}"><span class="tn"><i class="kd k${t.c}"></i><span>${esc(t.t)}</span>${st == "live" ? '<b class="nowp">Now</b>' : ""}</span><span class="tt2">${t.s}–${t.e || hm(x.e)}</span></button><span class="pm"><button class="up" data-a="tsh" data-i="${t.id}" data-v="-30" aria-label="30 minutes earlier">${CL}</button><button class="dw" data-a="tsh" data-i="${t.id}" data-v="30" aria-label="30 minutes later">${CR}</button></span></div>`;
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
    return `<div class="card wdg"><div class="wh"><h3>Streak</h3></div><div class="fl cold">${I.flame}<div><div class="nm">No streak yet</div><div class="mu">Complete a habit on consecutive scheduled days to start one.</div></div></div></div>`;
  const t = R[0],
    on = t.cur > 0,
    l7 = [6, 5, 4, 3, 2, 1, 0]
      .map((i) => {
        const k = shift(TODAY, -i),
          sc = hSch(t.h, k),
          dn = S.hab[t.h.id + "|" + k];
        return `<span class="${dn ? "on" : !sc ? "rest" : "miss"}" title="${k}${sc ? "" : ", not scheduled"}">${DOW[(parse(k).getDay() + 6) % 7][0]}</span>`;
      })
      .join("");
  const others = R.slice(1)
    .filter((x) => x.cur > 0)
    .slice(0, 2);
  return `<div class="card wdg"><div class="wh"><h3>Streak</h3></div><div class="fl ${on ? "" : "cold"}">${I.flame}<div style="min-width:0"><div class="stn">${t.cur}<span class="mu" style="font-size:14px;font-weight:500"> ${t.cur == 1 ? "day" : "days"}</span></div><div class="nm">${esc(t.h.n)}</div><div class="mu">${on ? "" : "Streak ended. "}Longest: ${t.best} ${t.best == 1 ? "day" : "days"}</div></div></div><div class="l7" style="margin:14px 0 0" aria-label="Last 7 days">${l7}</div>${others.map((x) => `<div class="srow"><span>${esc(x.h.n)}</span><span>${x.cur} d</span></div>`).join("")}</div>`;
}
const QL = ["Short", "Light", "Good", "Great", "Long"];
function stt() {
  sel = TODAY;
  sy = +TODAY.slice(0, 4);
  sMo = TODAY.slice(0, 7);
  if (S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
}
function selLine(SL) {
  const h = SL[sel],
    d = parse(sel);
  return `<div class="sline"><i style="background:${h != null ? SC[sq(h)] : "transparent"}"></i><b>${DOW[(d.getDay() + 6) % 7]}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}</b><span>${h != null ? h + " h, " + QL[sq(h)] : "Not logged"}</span></div>`;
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
  if (!d || d.length == 7) return "Every day";
  if (d.join() == "0,1,2,3,4") return "Weekdays";
  if (d.join() == "5,6") return "Weekends";
  return d.map((i) => DOW[i]).join(", ");
}
function hmH(h) {
  const o = hmo(),
    s = hCur(h.id);
  return `<span class="nm"><button data-do="habit" data-id="${h.id}">${esc(h.n)}</button></span><span class="st"><b>${hCnt(h, o)}</b> of ${hDen(h, o)} ${hDen(h, o) == 1 ? "day" : "days"}${s > 1 ? ", " + s + "-day streak" : ""}</span><button class="hsch" data-a="hsc" data-h="${h.id}" aria-expanded="${hed == h.id}">${hLab(h)}</button>${hed == h.id ? `<span class="hdays">${DOW.map((x, i) => `<button class="chip" data-a="hdw" data-h="${h.id}" data-d="${i}" aria-pressed="${!h.days || h.days.includes(i)}">${x}</button>`).join("")}</span>` : ""}`;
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
  return `<div class="card"><span class="mu">Done today</span><b>${td}/${S.habits.filter((h) => hSch(h, TODAY)).length}</b></div><div class="card"><span class="mu">This month</span><b>${t ? Math.round((p / t) * 100) : 0}%</b></div><div class="card"><span class="mu">Longest streak now</span><b>${bs} d</b></div>`;
}
function hUpd(id, b) {
  const on = b.classList.toggle("on");
  b.setAttribute("aria-pressed", on);
  b.title = b.getAttribute("aria-label") + (on ? " · Done" : " · Not done");
  b.closest(".hrow").querySelector(".hm").innerHTML = hmH(S.habits.find((x) => x.id == id));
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
  t.innerHTML = esc(msg) + (snap ? '<button data-a="undo">Undo</button>' : "");
  t._s = snap || null;
  t._after = JSON.stringify(S);
  queueMicrotask(() => (t._after = JSON.stringify(S)));
  t.className = "show";
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.className = ""), 5000);
}
function clockText() {
  return new Date().toTimeString().slice(0, 8);
}
function tick() {
  const banner = document.querySelector(".panorama");
  if (banner && banner.dataset.scene !== dashboardScene()) banner.dataset.scene = dashboardScene();
  const t = iso(new Date());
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
    if (k == "ArrowLeft" || k == "ArrowRight") {
      const n = shift(sel, k == "ArrowLeft" ? -1 : 1);
      if (n <= TODAY) {
        sel = n;
        sy = +n.slice(0, 4);
        sMo = n.slice(0, 7);
        if (S.sleep && S.sleep[sel] != null) sh = S.sleep[sel];
        render();
      }
    } else if (k == "t" || k == "T") {
      stt();
      render();
    }
  }
});
