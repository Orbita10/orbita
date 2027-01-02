const TVI = { timeline: 0, list: 1 },
  modal = $("modal");
const dateBox = (k = day) =>
  `<input type="date" id="date" min="1000-01-01" max="9999-12-31" value="${k}" required>`;
const button = (label, action, cls = "chip") =>
  `<button type="button" class="${cls}" data-do="${action}">${label}</button>`;
function form(title, fields, submit, handler, left = "") {
  modal.innerHTML = `<form autocomplete="off"><div class="pair"><h2 id="modalTitle">${esc(title)}</h2>${iconBtn("close", tr("Close"), "close")}</div>
 ${fields}<div role="alert" id="error"></div>${submit ? `<footer>${left}<div class="sp"></div>${button(tr("Cancel"), "close")}<button class="primary">${submit}</button></footer>` : ""}</form>`;
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    handler?.();
  };
  enhanceFormControls(modal);
  if (!modal.open) modal.showModal();
  const first = modal.querySelector("input:not([type=hidden]),select");
  (first?.closest(".control-shell")?.querySelector(".control-trigger") || first || $("modalTitle")).focus();
}
function finish(msg, snap) {
  modal.close();
  save();
  render();
  if (msg) toast(msg, snap);
}
function stopRepeat(rid, k) {
  S.rec = (S.rec || []).filter((r) => r.id !== rid);
  for (const [date, list] of Object.entries(S.tasks)) {
    if (date > k) S.tasks[date] = list.filter((x) => x.rid !== rid || x.d);
  }
}
// Optional task extras. Editable only in the current profile's existing dialog.
function stepEditorRow(step = { t: "", d: false }) {
  return `<div class="task-step-row"><input type="checkbox" class="step-done" aria-label="${tr("Subtask completed")}" ${step.d ? "checked" : ""}><input type="text" class="step-title" maxlength="140" aria-label="${tr("Subtask name")}" placeholder="${tr("Subtask name")}" value="${esc(step.t)}"><button type="button" class="icon step-remove" aria-label="${tr("Remove subtask")}">${XI}</button></div>`;
}
function taskExtraFields(t) {
  const goals = (S.goals || []).filter(g=>!g.criteria), steps = t?.steps || [];
  return `<details class="task-extra-editor" ${steps.length || t?.goalId != null ? "open" : ""}>
    <summary>${tr("Checklist and goal")}</summary>
    <label>${tr("Linked goal")}<select id="taskGoal"><option value="">${tr("No linked goal")}</option>${goals.map(g=>`<option value="${g.id}" ${g.id===t?.goalId?"selected":""}>${esc(g.t)}</option>`).join("")}</select></label>
    <p class="task-extra-note">${tr("New goals are linked from their own settings. This list supports existing legacy goals.")}</p>
    <div id="taskSteps" class="step-list">${steps.map(stepEditorRow).join("")}</div>
    <button class="chip" type="button" id="addTaskStep">${ic("plus")}${tr("Add subtask")}</button>
    <p class="task-extra-note">${tr("Check off steps here and save. The task itself is completed separately.")}</p>
  </details>`;
}
function readTaskExtras() {
  const steps = Array.from(modal.querySelectorAll(".task-step-row"), row => ({
    t: row.querySelector(".step-title").value.trim(), d: row.querySelector(".step-done").checked
  })).filter(step=>step.t);
  const chosen = $("taskGoal").value;
  const goalId = chosen === "" ? undefined : (S.goals || []).find(g=>String(g.id)===chosen)?.id;
  return { steps: steps.length ? steps : undefined, goalId };
}
function bindTaskExtras() {
  const list = $("taskSteps"), add = $("addTaskStep");
  const refresh = () => { add.disabled = list.children.length >= 20; };
  add.onclick = () => {
    if (list.children.length >= 20) return;
    list.insertAdjacentHTML("beforeend", stepEditorRow());
    list.lastElementChild.querySelector(".step-title").focus();
    refresh();
  };
  list.onclick = e => {
    const b = e.target.closest(".step-remove");
    if (!b) return;
    b.closest(".task-step-row").remove(); refresh(); add.focus();
  };
  refresh();
}
// A local, deterministic convenience parser. Nothing is sent to a service.
// Recognize whole date/time phrases only; every scheduled task is reviewed before saving.
function parseSmartTask(text, today, selected) {
  const original = text.trim();
  let remaining = original.replace(/[’‘ʻʼ`]/g, "'"), dates = [], times = [];
  const take = (list, pattern, convert) => {
    const re = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${pattern})(?![\p{L}\p{N}])`, "giu");
    for (const m of [...remaining.matchAll(re)]) {
      const result = convert(m);
      if (result === undefined) continue;
      list.push({ ...result, from: m.index, to: m.index + m[0].length });
      remaining = remaining.slice(0, m.index) + " ".repeat(m[0].length) + remaining.slice(m.index + m[0].length);
    }
  };
  const dateResult = date => ({ value: validDate(date) ? date : null });
  const ymd = (y, m, d) => String(y).padStart(4, "0") + "-" + pad(+m) + "-" + pad(+d);
  const exactDate = (y, m, d) => dateResult(ymd(y, m, d));
  const lead = String.raw`(?:(?:on|на|в|к)\s+)?`;
  // Numeric dates are unambiguous in ISO or day.month.year form; a slash date
  // is accepted only where the component over 12 disambiguates it.
  take(dates, lead + String.raw`(\d{4})-(\d{1,2})-(\d{1,2})`, m => exactDate(m[1], m[2], m[3]));
  take(dates, lead + String.raw`(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})`, m =>
    m[3].length === 4 ? exactDate(m[3], m[2], m[1]) : { value: null });
  take(dates, lead + String.raw`(\d{1,2})/(\d{1,2})(?:/(\d{4}|\d{2}))?`, m =>
    !m[3] || m[3].length !== 4 || (+m[1] <= 12) === (+m[2] <= 12)
      ? { value: null } : +m[1] > 12 ? exactDate(m[3], m[2], m[1]) : exactDate(m[3], m[1], m[2]));
  const months = [
    "january|jan|январь|января|yanvar", "february|feb|февраль|февраля|fevral",
    "march|mar|март|марта|mart", "april|apr|апрель|апреля|aprel", "may|май|мая|may",
    "june|jun|июнь|июня|iyun", "july|jul|июль|июля|iyul", "august|aug|август|августа|avgust",
    "september|sept|sep|сентябрь|сентября|sentabr|sentyabr", "october|oct|октябрь|октября|oktabr|oktyabr",
    "november|nov|ноябрь|ноября|noyabr", "december|dec|декабрь|декабря|dekabr",
  ];
  const monthNumber = name => months.findIndex(list => list.split("|").includes(name.toLowerCase())) + 1;
  const namedDate = (month, d, year) => {
    const nowYear = +today.slice(0, 4), number = monthNumber(month);
    let result = exactDate(year || nowYear, number, d);
    if (!year && result.value && result.value < today) result = exactDate(nowYear + 1, number, d);
    return result;
  };
  take(dates, String.raw`(?:on|на|в)\s+(\d{1,2})\.(\d{1,2})`, m => {
    const year = +today.slice(0,4);
    let result = exactDate(year,m[2],m[1]);
    if (result.value && result.value < today) result = exactDate(year+1,m[2],m[1]);
    return result;
  });
  const monthPattern = "(" + months.join("|") + ")";
  take(dates, lead + String.raw`(\d{1,2})(?:\s+|-)` + monthPattern + String.raw`(?:\s*,?\s*(\d{4}))?`, m => namedDate(m[2], m[1], m[3]));
  take(dates, lead + monthPattern + String.raw`\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?`, m => namedDate(m[1], m[2], m[3]));
  const offsets = [
    [String.raw`(?:the\s+)?day\s+after\s+tomorrow|послезавтра|indinga|ertadan\s+keyin`, 2],
    ["tomorrow|завтра|ertaga", 1], ["today|сегодня|bugun", 0],
    ["yesterday|вчера|kecha", -1],
  ];
  for (const [pattern, n] of offsets) take(dates, "(?:" + pattern + ")", () => dateResult(shift(today, n)));
  take(dates, String.raw`in\s+(\d{1,3})\s+days?|через\s+(\d{1,3})\s+(?:день|дня|дней)|(\d{1,3})\s+kundan\s+keyin`,
    m => dateResult(shift(today, +(m[1] || m[2] || m[3]))));
  take(dates, String.raw`in\s+(\d{1,3})\s+weeks?|через\s+(\d{1,3})\s+недел(?:ю|и|ь)|(\d{1,3})\s+haftadan\s+keyin`,
    m => dateResult(shift(today, 7 * +(m[1] || m[2] || m[3]))));
  take(dates, "in a week|через неделю|bir haftadan keyin", () => dateResult(shift(today, 7)));
  const weekdays = [
    "sunday|sun|воскресенье|воскресенья|yakshanba",
    "monday|mon|понедельник|понедельника|dushanba",
    "tuesday|tue|вторник|вторника|seshanba",
    "wednesday|wed|среда|среду|среды|chorshanba",
    "thursday|thu|четверг|четверга|payshanba",
    "friday|fri|пятница|пятницу|пятницы|juma",
    "saturday|sat|суббота|субботу|субботы|shanba",
  ];
  const weekdayPattern = String.raw`(?:(?:on|в|во|на)\s+)?(?:(next|следующ(?:ий|ую|ее|ая|ем|ей)|keyingi)\s+)?(` +
    weekdays.join("|") + String.raw`)(?:\s+kuni)?`;
  take(dates, weekdayPattern, m => {
    const target = weekdays.findIndex(list => list.split("|").includes(m[2].toLowerCase()));
    let diff = (target - parse(today).getDay() + 7) % 7;
    if (m[1] && !diff) diff = 7;
    return dateResult(shift(today, diff));
  });

  const clock = String.raw`(\d{1,2}(?::\d{1,2})?(?:\s*(?:a\.?m\.?|p\.?m\.?))?)`;
  const parts = String.raw`morning|afternoon|evening|night|утром|утра|днём|днем|дня|вечером|вечера|ночью|ночи|ertalab|tushdan\s+keyin|kechqurun|tunda`;
  const periodFor = str => !str ? "" : /morning|утр|ertalab/i.test(str) ? "am" :
    /afternoon|evening|дн[еёя]|вечер|tushdan|kechqurun/i.test(str) ? "pm" : "night";
  const timeValue = (raw, period = "") => {
    const m = raw.match(/^(\d{1,2})(?::(\d{1,2}))?\s*([ap])?\.?m?\.?$/i);
    if (!m) return { value: null };
    let h = +m[1], minute = +(m[2] || 0);
    if (h > 23 || minute > 59 || (m[2] && m[2].length !== 2)) return { value: null };
    const mer = m[3]?.toLowerCase();
    if (mer) {
      if (h < 1 || h > 12 || (period === "am" && mer !== "a") || (period === "pm" && mer !== "p")) return { value: null };
      h = h % 12 + (mer === "p" ? 12 : 0);
    } else if (period === "pm" && h > 0 && h < 12) h += 12;
    else if (period === "am" && h >= 12) return { value: null };
    else if (period === "night" && h >= 6 && h < 22) return { value: null };
    if (period === "pm" && h < 12) return { value: null };
    // Unqualified small hours in natural text can mean AM or PM. Show the
    // 24-hour interpretation in the editable confirmation, never save silently.
    return { value: hm(h * 60 + minute), uncertain: !mer && !period && !m[2] && h >= 1 && h <= 12 };
  };
  const rangeResult = (a, b, period) => {
    let start = timeValue(a, period);
    const end = timeValue(b, period), endMeridiem = b.match(/([ap])\.?m\.?$/i);
    let inferred = false;
    if (!period && start.uncertain && endMeridiem && +a.trim() < parseInt(b,10)) {
      start = timeValue(a.trim() + endMeridiem[0]);
      inferred = true;
    }
    return start.value && end.value && start.value < end.value
      ? { value: [start.value, end.value], uncertain: inferred || start.uncertain || end.uncertain }
      : { value: null };
  };
  const daypart = String.raw`(?:(?:in\s+the\s+)?(` + parts + String.raw`)\s+)?`;
  // Explicit connectors (English / Russian / Uzbek) and unambiguous clock-clock ranges.
  take(times, daypart + String.raw`(?:from|с|со|soat)\s+` + clock + String.raw`\s*(?:to|until|до|по|dan|[-–—])\s*` + clock +
    String.raw`(?:\s*gacha)?(?:\s+(?:in\s+the\s+)?(` + parts + String.raw`))?`, m => rangeResult(m[2], m[3], periodFor(m[1] || m[4])));
  take(times, clock + String.raw`\s*dan\s*` + clock + String.raw`\s*gacha`, m => rangeResult(m[1], m[2], ""));
  take(times, clock + String.raw`\s*(?:[-–—]|to|until|до)\s*` + clock, m => /:|[ap]\.?m/i.test(m[1]) && /:|[ap]\.?m/i.test(m[2])
    ? rangeResult(m[1], m[2], "") : undefined);
  // Single time, with a daypart before or after it (e.g. утром в 7, at 7 am, soat 7 da).
  const singleResult = (raw, period) => {
    const start = timeValue(raw, period);
    return start.value && start.value < "23:59"
      ? { value: [start.value, hm(Math.min(1439, mn(start.value) + 60))], uncertain: start.uncertain, defaultEnd: true }
      : { value: null };
  };
  take(times, daypart + String.raw`(?:at|в|soat|соат)\s+` + clock + String.raw`(?:\s*(?:da|час(?:а|ов)?))?(?:\s+(?:in\s+the\s+)?(` + parts + String.raw`))?`,
    m => singleResult(m[2], periodFor(m[1] || m[3])));
  take(times, daypart + clock + String.raw`(?:\s+(?:in\s+the\s+)?(` + parts + String.raw`))?`, m =>
    /:|[ap]\.?m/i.test(m[2]) || m[1] || m[3] ? singleResult(m[2], periodFor(m[1] || m[3])) : undefined);
  // A vague period or unsupported schedule phrase alongside a date is a
  // review warning, not a guessed time. Its words remain in the original title.
  const vague = dates.length && new RegExp(String.raw`(?<!\p{L})(?:in\s+the\s+)?(?:` + parts + String.raw`)(?!\p{L})`, "iu").test(remaining);
  const unresolved = /(?<!\p{L})(?:at\s+(?:half|quarter|noon|midnight)|в\s+пол[а-яё]+|soat\s+\d{3,}|from\s+\d|с\s+\d|\d{1,2}:\d{1,2}|(?:next|this)\s+(?:week|month|weekend)|in\s+\d+\s+(?:hours?|months?)|через\s+\d+\s+(?:час(?:а|ов)?|месяц(?:а|ев)?)|(?:следующ(?:ей|ем|ую)\s+(?:недел[еию]|месяц))|(?:keyingi|kelasi)\s+(?:hafta|oy)|\d+\s+(?:soat|oy)dan\s+keyin)(?!\p{L})/iu.test(remaining);
  let warning = !!(vague || unresolved), defaultEnd = false;
  const cuts = [];
  const choose = list => {
    if (!list.length) return null;
    const first = list[0].value;
    if (!first || list.some(item => !item.value || JSON.stringify(item.value) !== JSON.stringify(first))) {
      warning = true;
      return null;
    }
    for (const item of list) {
      cuts.push(item);
      warning ||= !!item.uncertain;
      defaultEnd ||= !!item.defaultEnd;
    }
    return first;
  };
  const date = choose(dates), time = choose(times);
  let title = original;
  for (const {from,to} of cuts.sort((a,b) => b.from-a.from)) title = title.slice(0,from) + " " + title.slice(to);
  if (cuts.length) title = title.replace(/\s+/g," ").trim().replace(/^[,;:\s]+|[,;:\s]+$/g,"").trim();
  return { detected: !!(dates.length || times.length || vague || unresolved), title,
    date: date || selected, start: time?.[0] || "", end: time?.[1] || "", warning, defaultEnd, original };
}

function openEd(id, start, draftInput, from = day, smart = null) {
  if (!validDate(from)) return;
  const t = id != null ? bget(from, id) : null,
    rec = t?.rid && S.rec?.find((r) => r.id === t.rid);
  const a = smart?.start ?? (t?.s || (start != null ? hm(start) : "")),
    b = smart?.end ?? (t?.e || (start != null ? hm(Math.min(start + 60, 1439)) : ""));
  let c = t?.c ?? (view === "month" && mv === "week" ? 0 : filter == "all" ? 0 : +filter);
  form(
    smart ? tr("Review smart task") : t ? tr("Edit task") : tr("Add task"),
    `${smart ? `<p class="smart-entry-original"><strong>${tr("Original entry")}</strong><br>${esc(smart.original)}</p><p class="smart-entry-notice" role="status">${tr(smart.warning ? "Some date or time details are unclear. Check and correct them before adding." : "Check the details, then add the task.")}${smart.defaultEnd ? " " + tr("A one-hour end time is suggested.") : ""}</p>` : ""}<label>${tr("Task name")}<input id="et" autocomplete="off" maxlength="140" required placeholder="${tr("What needs doing?")}" value="${esc(smart?.title ?? t?.t ?? draftInput?.value ?? "")}"></label>
 <div class="ecat">${CATS.map(([name], i) => `<button class="chip" type="button" data-cat="${i}" aria-pressed="${i === c}"><i class="kd k${i}"></i>${name}</button>`).join("")}</div>
 <div class="fields"><label>${tr("Date")}${dateBox(from)}</label>${rec ? ("<label class=\"check\"><input type=\"checkbox\" id=\"future\">"+tr("Apply to future repeats")+"</label>") : `<label>${tr("Repeat")}<select id="repeat"><option value="">${tr("Never")}</option><option value="d">${tr("Daily")}</option><option value="w">${tr("Weekdays")}</option><option value="wk">${tr("Weekly")}</option></select></label>`}</div>
 <div class="fields"><label>${tr("Start time")}<input type="time" id="es" value="${a}"></label><label>${tr("End time")}<input type="time" id="ee" value="${b}"></label></div>
 ${button(tr("Remove time"), "untimed", "link")}
 ${smart?.warning ? `<label class="check"><input type="checkbox" id="smartChecked" required>${tr("I checked the date and time")}</label>` : ""}
 ${taskExtraFields(t)}`,
    t ? tr("Save changes") : tr("Add task"),
    () => {
      if (smart && (!dataAvailable() || profileEpoch !== smart.epoch)) return modal.close();
      const title = $("et").value.trim(),
        k = $("date").value,
        s = $("es").value,
        e = $("ee").value || (s ? hm(Math.min(1439, mn(s) + 60)) : "");
      if (!title) return error(tr("Enter a task name."));
      if (!validDate(k)) return error(tr("Choose a valid date."));
      if (e && (!s || s >= e)) return error(tr("Choose a start time before the end time."));
      const all = $("future")?.checked;
      if (all && from !== k) return error(tr("Change the date for a single occurrence only."));
      const { steps, goalId } = readTaskExtras();
      const snap = JSON.stringify(S);
      const data = { t: title, c, s: s || undefined, e: e || undefined, steps };
      const item = t || { id: S.id++, d: false };
      if (t && from !== k) {
        bdel(from, id);
        delete item.rid;
      }
      if (!t || from !== k) bl(k).push(item);
      Object.assign(item, data, { goalId });
      delete item.sample;
      if (all) {
        Object.assign(rec, { ...data, steps: taskStepReset(steps) });
        for (const [date, list] of Object.entries(S.tasks))
          if (date > k) for (const x of list) if (x.rid === rec.id && !x.d) Object.assign(x, { ...data, steps: taskStepReset(steps) });
      }
      const r = $("repeat")?.value;
      if (r) {
        item.rid = S.id++;
        (S.rec ??= []).push({ ...data, steps: taskStepReset(steps), id: item.rid, r, start: k, dow: (parse(k).getDay() + 6) % 7 });
      }
      if (draftInput) {
        draftInput.value = "";
        if (smart && $("quickTitle")?.dataset.k === draftInput.dataset.k && $("quickTitle").value.trim() === smart.original)
          $("quickTitle").value = "";
      }
      if (view !== "month" || mv !== "week") {
        day = k;
        resetDay();
      }
      finish(t ? tr("Task updated") : tr("Task added"), snap);
    },
    t ? button(tr("Delete"), "deleteTask", "link danger") : "",
  );
  modal.querySelectorAll("[data-cat]").forEach(
    (btn) =>
      (btn.onclick = () => {
        c = +btn.dataset.cat;
        modal.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", x === btn));
      }),
  );
  if (t) {
    const del = modal.querySelector('[data-do="deleteTask"]');
    del.dataset.id = t.id;
    del.dataset.c = from;
  }
  if (!smart) $("et").select();
  bindTaskExtras();
  attachTaskConflictWarning(from,id);
}
function reviewSmartTask(text, draftInput) {
  const parsed = parseSmartTask(text, TODAY, day);
  openEd(null, null, draftInput, parsed.date, { ...parsed, epoch: profileEpoch });
  return true;
}
function openSmartEntry() {
  const draft = $("quickTitle");
  if (draft?.value.trim()) return reviewSmartTask(draft.value, draft);
  form(tr("Smart task"),
    `<label>${tr("Describe your task")}<input id="smartText" maxlength="140" required placeholder="${tr("Tomorrow 16:00–17:00 chess")}"></label><p>${tr("Understands common dates and times in English, Russian and Uzbek. Works offline.")}</p>`,
    tr("Review task"), () => {
      const text = $("smartText").value.trim();
      if (!text) return error(tr("Enter a task name."));
      reviewSmartTask(text, draft);
    });
}
function error(msg) {
  $("error").textContent = msg;
}
function editHabit(id) {
  const h = S.habits.find((h) => h.id == id),
    selected = new Set(h?.days || [0, 1, 2, 3, 4, 5, 6]);
  form(
    h ? tr("Edit habit") : tr("Add habit"),
    `<label>${tr("Habit name")}<input id="habitName" maxlength="90" value="${esc(h?.n || "")}" required autocomplete="off"></label>
 <div class="fields"><label>${tr("Daily amount (optional)")}<input type="number" id="habitDaily" min="1" max="1000000" step="1" value="${h?.daily||""}" ${h&&!h.daily?"disabled":""}></label>
 <label>${tr("Unit")}<input id="habitUnit" maxlength="30" value="${esc(h?.unit||"")}" placeholder="${tr("pages")}" ${h?"disabled":""}></label></div>
 <p class="mu">${tr("Leave empty for a checkmark habit. Numeric habits log the actual daily amount.")}</p>
 <div class="weekdays">${DOW.map((d, i) => `<button class="chip" type="button" data-wd="${i}" aria-pressed="${selected.has(i)}">${d}</button>`).join("")}</div>`,
    h ? tr("Save changes") : tr("Add habit"),
    () => {
      const n = $("habitName").value.trim();
      if (!n || !selected.size) return error(tr("Enter a name and choose at least one day."));
      const dailyRaw=$("habitDaily").value, daily=Number(dailyRaw), unit=$("habitUnit").value.trim();
      if(dailyRaw && (!Number.isInteger(daily)||daily<1||daily>1000000||!unit))return error(tr("Enter a valid daily amount and unit."));
      if(h?.daily && !dailyRaw)return error(tr("Keep the daily target for a numeric habit."));
      const data = { n, days: selected.size === 7 ? undefined : [...selected].sort(), daily:dailyRaw?daily:undefined,unit:dailyRaw?unit:undefined };
      if (h) {
        Object.assign(h, data);
        if(h.daily)for(const [key,value] of Object.entries(S.habQty||{}))if(key.startsWith(h.id+"|")){if(value>=h.daily)S.hab[key]=1;else delete S.hab[key]}
        delete h.sample;
      } else S.habits.push({ ...data, start: view === "today" ? day : TODAY, id: S.id++ });
      finish(tr("Habit saved"));
    },
    h ? button(tr("Delete"), "deleteHabit", "link danger") : "",
  );
  if (h) modal.querySelector('[data-do="deleteHabit"]').dataset.id = id;
  modal.querySelectorAll("[data-wd]").forEach(
    (btn) =>
      (btn.onclick = () => {
        const d = +btn.dataset.wd;
        selected.has(d) ? selected.delete(d) : selected.add(d);
        btn.setAttribute("aria-pressed", selected.has(d));
      }),
  );
}
function clearHabitLogs(id) {
  for(const ledger of [S.hab,S.habQty||{}])for(const key of Object.keys(ledger))if(key.startsWith(id+"|"))delete ledger[key];
}
function openHabitQuantity(id,k) {
  const h=S.habits.find(h=>h.id===Number(id));
  if(!h?.daily||!validDate(k)||k>TODAY||!hSch(h,k))return;
  form(tr("Log amount"),
    `<p><b>${esc(h.n)}</b> · ${formatControlDate(k)}</p><label>${tr("Actual amount")} (${esc(h.unit)})<input id="habitActual" type="number" min="0" max="1000000" step="1" value="${habitQuantity(h,k)||h.daily}" required></label><p class="mu">${tr("Save the total for this day, not an additional entry. Zero clears it.")}</p>`,
    tr("Save changes"),()=>{
      const value=Number($("habitActual").value);
      if(!Number.isInteger(value)||value<0||value>1000000)return error(tr("Enter a valid amount."));
      const snap=JSON.stringify(S);logHabitQuantity(h,k,value);finish(tr("Habit saved"),snap);
    });
}
function logSleep() {
  const t = S.sleepT?.[day],
    g = sGoal();
  form(
    tr("Log sleep"),
    `<div class="fields"><label>${tr("Bedtime")}<input type="time" id="bed" required value="${t?.b || "23:00"}"></label><label>${tr("Wake-up")}<input type="time" id="wake" required value="${t?.w || hm((1380 + Math.round(60 * g)) % 1440)}"></label></div><p id="duration"></p>`,
    tr("Save sleep"),
    () => {
      const tm = { b: $("bed").value, w: $("wake").value },
        min = sMin(tm);
      if (!min) return error(tr("Choose different sleep and wake times."));
      (S.sleepT ??= {})[day] = tm;
      (S.sleep ??= {})[day] = Math.round(min / 30) / 2;
      finish(tr("Sleep saved"));
    },
    S.sleep?.[day] != null ? button(tr("Clear"), "clearSleep", "link danger") : "",
  );
  const update = () =>
    ($("duration").textContent = fd(sMin({ b: $("bed").value, w: $("wake").value }) || 0) + tr(" asleep"));
  $("bed").oninput = $("wake").oninput = update;
  update();
}
function targets() {
  const days = Array.from({ length: 7 }, (_, i) => shift(day, i - 6));
  form(
    tr("Daily check-in"),
    `<label>${tr("Water logged (ml)")}<input id="ml" type="number" min="0" max="1000000" required value="${S.water?.[day] || 0}"></label>
 <div class="fields"><label>${tr("Water target (ml)")}<input id="waterGoal" type="number" min="250" max="10000" required value="${wGoal()}"></label>
 <label>${tr("Sleep target (hours)")}<input id="sleepGoal" type="number" min="3" max="14" step="0.5" required value="${sGoal()}"></label></div>
 <h3>${tr("Mood over seven days")}</h3><div class="moodWeek">${days.map((k) => `<div>${S.mood[k] != null ? face(S.mood[k]) : "–"}<small>${DOW[(parse(k).getDay() + 6) % 7]}</small></div>`).join("")}</div>`,
    tr("Save"),
    () => {
      (S.water ??= {})[day] = +$("ml").value;
      S.cfg = { ...S.cfg, water: +$("waterGoal").value, sleep: +$("sleepGoal").value };
      finish(tr("Check-in saved"));
    },
    button(tr("+500 ml"), "extra"),
  );
}
function search() {
  form(
    tr("Search Orbita"),
    ("<input type=\"search\" id=\"query\" placeholder=\""+tr("Find tasks, habits, notes or goals")+"\" aria-label=\""+tr("Search")+"\"><div class=\"results\" id=\"results\"></div>"),
    null,
  );
  const rows = [];
  for (const k of Object.keys(S.tasks).sort().reverse())
    for (const t of S.tasks[k]) rows.push([t.t, k, "today", k]);
  for (const h of S.habits) rows.push([h.n, tr("Habit"), "habits"]);
  for (const g of S.goals || []) rows.push([g.t, tr("Goal"), "goals"]);
  for (const [k, n] of Object.entries(S.notes)) if (n) rows.push([n, tr("Note · ") + k, "today", k]);
  function results() {
    const matched = rows
      .filter(([title]) => title.toLowerCase().includes($("query").value.trim().toLowerCase()))
      .slice(0, 50);
    $("results").innerHTML =
      matched
        .map(
          ([title, label], i) =>
            `<button type="button" data-index="${i}">${esc(title.slice(0, 120))}<small>${esc(label)}</small></button>`,
        )
        .join("") || ("<p>"+tr("No matches found.")+"</p>");
    $("results").onclick = (e) => {
      const el = e.target.closest("[data-index]");
      if (!el) return;
      const [, , v, k] = matched[el.dataset.index];
      view = v;
      day = k || TODAY;
      ym = day.slice(0, 7);
      modal.close();
      resetDay();
      render();
      window.scrollTo(0, 0);
    };
  }
  $("query").oninput = results;
  results();
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    $("results").querySelector("button")?.click();
  };
}
function starter(remove) {
  const snap = JSON.stringify(S);
  for (const list of [...Object.values(S.tasks), S.inbox || []])
    for (let i = list.length - 1; i >= 0; i--) {
      if (remove && list[i].sample && !list[i].d) list.splice(i, 1);
      else delete list[i].sample;
    }
  if (remove) S.habits = S.habits.filter((h) => !h.sample || hDates(h.id).length);
  S.habits.forEach((h) => delete h.sample);
  delete S.starter;
  finish(remove ? tr("Unused examples removed") : tr("Plan saved"), snap);
}
function openGoalConfig(g) {
  if(!dataAvailable())return;
  const c=g?.criteria, mode=g&&(c?.mode==="manual"||!c&&!linkedGoalStats().has(g.id))?"manual":"tracked";
  const initial=c?.mode==="mixed"?c.items:c&&c.mode!=="manual"?[c]:g&&mode==="tracked"?[{mode:"tasks",ids:goalTaskChoices().filter(t=>t.goalId===g.id).map(t=>t.id)}]:[{mode:"tasks"}];
  const choices=goalTaskChoices().sort((a,b)=>(a.date||"z").localeCompare(b.date||"z"));
  const options=[["tasks","Selected tasks"],["habit","Habit repetitions"],["repeat","Repeating task"],["quantity","Habit amount"],["number","Numeric target"]];
  let counter=0;
  function append(item={mode:"tasks"}){
    const key="criterion"+(++counter), selected=new Set(item.ids||[]);
    const source=(type,items)=>`<label data-field="${type}">${tr(type==="repeat"?"Repeating task":"Habit")}<select id="${key}-${type}" data-source="${type}"><option value="">${tr("Choose a source")}</option>${items.map(t=>`<option value="${t.id}" ${item.mode===type&&item.source===t.id?"selected":""}>${esc(t.n||t.t)}${type==="quantity"?" · "+esc(t.unit):""}</option>`).join("")}</select></label>`;
    const html=`<section class="criterion-editor"><div class="criterion-heading"><b>${tr("Condition")}</b><button type="button" class="icon remove-criterion" aria-label="${tr("Remove condition")}">${XI}</button></div>
      <label>${tr("Progress counted by")}<select id="${key}-mode" class="criterion-mode">${options.map(([v,n])=>`<option value="${v}" ${item.mode===v?"selected":""}>${tr(n)}</option>`).join("")}</select></label>
      <div data-field="tasks"><div class="goal-choices">${[...choices,...[...selected].filter(id=>!choices.some(t=>t.id===id)).map(id=>({id,t:tr("Source or task missing"),date:"",d:false}))].map(t=>`<label class="goal-choice"><input type="checkbox" class="criterion-task" value="${t.id}" ${selected.has(t.id)?"checked":""}><span>${esc(t.t)}<small>${t.date?formatControlDate(t.date):tr("Inbox")} · ${tr(t.d?"Completed":"Planned")}</small></span></label>`).join("")||tr("No tasks to select yet")}</div>${item.ids?.some(id=>!choices.some(t=>t.id===id))?`<p class="mu">${tr("Some selected tasks were removed. Review the list before saving.")}</p>`:""}</div>
      ${source("habit",S.habits)}${source("repeat",S.rec||[])}${source("quantity",S.habits.filter(h=>h.daily))}
      <label data-field="number">${tr("Condition name")}<input class="criterion-label" maxlength="140" value="${esc(item.label||"")}"></label>
      <div class="fields" data-field="numeric"><label>${tr("Actual amount")}<input type="number" class="criterion-current" min="0" max="1000000000" step="1" value="${item.current||0}"></label><label>${tr("Unit")}<input class="criterion-unit" maxlength="30" value="${esc(item.unit||"")}"></label></div>
      <div class="fields" data-field="amount"><label data-field="start">${tr("Start date")}<input id="${key}-start" type="date" min="1000-01-01" max="9999-12-31" value="${item.start||TODAY}"></label><label>${tr("Target amount")}<input type="number" class="criterion-target" min="1" max="1000000000" step="1" value="${item.target||20}"></label></div>
    </section>`;
    $("goalConditions").insertAdjacentHTML("beforeend",html);
    const row=$("goalConditions").lastElementChild;enhanceFormControls(row);
    const sel=row.querySelector(".criterion-mode");
    function refresh(){
      const m=sel.value;
      row.querySelectorAll("[data-field]").forEach(el=>{
        const f=el.dataset.field;
        const show=f===m||f==="amount"&&m!=="tasks"||f==="start"&&["habit","repeat","quantity"].includes(m)||f==="numeric"&&m==="number";
        el.hidden=!show;
      });
      row.querySelectorAll("input,select").forEach(el=>{el.disabled=!!el.closest("[data-field][hidden]")});
    }
    sel.addEventListener("change",refresh);refresh();
    row.querySelector(".remove-criterion").onclick=()=>{row.remove();updateButtons()};
    updateButtons();
  }
  function updateButtons(){
    const rows=[...$("goalConditions").children];
    rows.forEach((r,i)=>{r.querySelector(".criterion-heading b").textContent=tr("Condition")+" "+(i+1);r.querySelector(".remove-criterion").disabled=rows.length<=1});
    $("addCondition").disabled=rows.length>=12;
  }
  form(g?tr("Edit goal"):tr("New goal"),`<div class="goal-config">
    <label>${tr("Goal name")}<input id="goalTitle" maxlength="1000" required value="${esc(g?.t??$("gi")?.value??"")}"></label>
    <label>${tr("Target date")}<input type="date" id="goalDue" min="1000-01-01" max="9999-12-31" value="${esc(g?.due??$("gd")?.value??"")}"></label>
    <div class="goal-mode-select"><label>${tr("Tracking method")}<select id="goalKind"><option value="manual" ${mode==="manual"?"selected":""}>${tr("Manual progress")}</option><option value="tracked" ${mode==="tracked"?"selected":""}>${tr("Measurable conditions")}</option></select></label></div>
    <div id="goalTracked"><div id="goalConditions"></div><button type="button" class="chip" id="addCondition">${ic("plus")} ${tr("Add condition")}</button><p class="mu">${tr("All conditions must be reached. Overall progress is the average of their percentages, capped at 100% each.")}</p></div>
    </div>`,g?tr("Save changes"):tr("Add goal"),()=>{
      const title=$("goalTitle").value.trim(),due=$("goalDue").value,manual=$("goalKind").value==="manual";
      if(!title)return error(tr("Enter a goal name."));
      if(due&&!validDate(due))return error(tr("Choose a valid date."));
      let criteria={mode:"manual"};
      if(!manual){
        const items=[];
        for(const row of $("goalConditions").children){
          const mode=row.querySelector(".criterion-mode").value;
          if(mode==="tasks"){
            const ids=[...row.querySelectorAll(".criterion-task:checked")].map(t=>Number(t.value));
            if(!ids.length||ids.length>200)return error(tr("Choose between 1 and 200 tasks."));
            items.push({mode,ids});continue;
          }
          const target=Number(row.querySelector(".criterion-target").value);
          if(!Number.isInteger(target)||target<1||target>1000000000)return error(tr("Enter a valid amount."));
          if(mode==="number"){
            const label=row.querySelector(".criterion-label").value.trim(),unit=row.querySelector(".criterion-unit").value.trim(),current=Number(row.querySelector(".criterion-current").value);
            if(!label||!Number.isInteger(current)||current<0||current>1000000000)return error(tr("Enter a condition name and amount."));
            items.push({mode,label,unit,target,current});continue;
          }
          const source=Number(row.querySelector("[data-source="+mode+"]").value),start=row.querySelector('input[type=date]').value;
          if(!source)return error(tr("Choose a source"));
          if(!validDate(start)||!validDate(due)||start>due)return error(tr("Choose a start date and deadline in order."));
          if(mode!=="quantity"&&(target>3660||target>Math.round((parse(due)-parse(start))/864e5)+1))return error(tr("The target exceeds the number of days in this period."));
          const item={mode,source,start,target};
          if(mode==="quantity")item.unit=S.habits.find(h=>h.id===source)?.unit;
          if(mode==="quantity"&&!item.unit)return error(tr("Choose a source"));
          items.push(item);
        }
        if(!items.length)return error(tr("Add condition"));
        criteria={mode:"mixed",items};
      }
      const snap=JSON.stringify(S),goal=g||{id:S.id++,p:0,d:false};
      if(g&&manual&&g.criteria?.mode!=="manual"){const old=effectiveGoals().find(x=>x.id===g.id);goal.p=old.p;goal.d=old.d}
      Object.assign(goal,{t:title,due,criteria});
      if(!g)(S.goals??=[]).push(goal);
      for(const list of [...Object.values(S.tasks),S.inbox||[]])for(const t of list)if(t.goalId===goal.id)delete t.goalId;
      if($("gi"))$("gi").value="";if($("gd"))$("gd").value="";
      resetGoalFilters("all");finish(tr(g?"Goal updated":"Goal added"),snap);
    });
  initial.forEach(append);
  $("addCondition").onclick=()=>append();
  const refresh=()=>{
    const hidden=$("goalKind").value==="manual";$("goalTracked").hidden=hidden;
    $("goalConditions").querySelectorAll("input,select").forEach(el=>el.disabled=hidden||!!el.closest("[data-field][hidden]"));
  };
  $("goalKind").addEventListener("change",refresh);refresh();
}
const actions = {
  glass() {
    const enabled = document.documentElement.dataset.glass !== "on";
    setGlass(enabled);
    document.querySelector(".glass-toggle")?.setAttribute("aria-checked", String(enabled));
  },
  palette(d, b) {
    if (!appearanceMotion && getPalette() === d.palette) return;
    changeAppearance(b, () => { setPalette(d.palette); applyTheme(); render(); });
  },
  mode(d, b) {
    changeAppearance(b, () => {
      setT(document.documentElement.dataset.theme === "light" ? "dark" : "light");
      applyTheme();
      render();
    });
  },
  weekFocus: () => setWeekFocus(!weekFocus),
  new: () => openEd(),
  weekEdit(d) { if (validDate(d.c) && bget(d.c,d.id)) openEd(d.id, null, null, d.c); },
  weekNew(d) { if (validDate(d.c)) openEd(null, d.m === undefined ? null : Math.min(1425,Math.max(0,+d.m)), null, d.c); },
  quickEditor() {
    const draft = $("quickTitle");
    if (draft?.value.trim() && parseSmartTask(draft.value, TODAY, day).detected) reviewSmartTask(draft.value, draft);
    else openEd(null, null, draft);
  },
  smartEntry: openSmartEntry,
  newHabit: () => editHabit(),
  boardAdd: (d) => addBoardTask(document.querySelector(`.bin[data-c="${d.c}"]`)),
  habit: (d) => editHabit(d.id),
  habitQuantity: d=>openHabitQuantity(d.id,d.k),
  sleepLog: logSleep,
  wellness: targets,
  search,
  focusGoal: () => $("gi").focus(),
  clearGoals() {
    resetGoalFilters("all");
    refreshGoals();
    $("goalSearch").focus();
  },
  newGoal() {
    openGoalConfig();
  },
  editGoal: d => openGoalConfig((S.goals || []).find(g=>String(g.id)===d.g)),
  prevMonth: () => calendarShift(-1),
  nextMonth: () => calendarShift(1),
  close: () => modal.close(),
  keep: () => starter(false),
  remove: () => starter(true),
  untimed() {
    for (const field of [$("es"), $("ee")]) setControlValue(field, "");
  },
  date() {
    form(tr("Go to date"), dateBox(), tr("Open day"), () => gotoDay($("date").value), button(tr("Today"), "today"));
  },
  today: () => gotoDay(TODAY),
  options(d) {
    const t = bget(day, d.id);
    if (!t) return;
    form(
      t.t,
      `<div class="choices">${button(tr("Edit task"), "edit")}${button(tr("Move to next day"), "move")}${button(tr("Duplicate"), "copy")}${S.rec?.some((r) => r.id === t.rid) ? button(tr("Stop repeating"), "stop") : ""}${button(tr("Delete task"), "deleteTask", "chip danger")}</div>`,
    );
    modal.querySelectorAll(".choices button").forEach((x) => (x.dataset.id = d.id));
  },
  edit: (d) => openEd(d.id),
  stop(d) {
    const sn = JSON.stringify(S);
    stopRepeat(bget(day, d.id).rid, day);
    finish(tr("Repeat stopped"), sn);
  },
  move(d) {
    const sn = JSON.stringify(S);
    bmove(day, d.id, shift(day, 1));
    finish(tr("Moved to next day"), sn);
  },
  copy(d) {
    const t = { ...bget(day, d.id), id: S.id++, d: false };
    delete t.rid;
    delete t.sample;
    t.steps = taskStepReset(t.steps);
    delete t.goalId;
    bl(day).push(t);
    finish(tr("Task duplicated"));
  },
  deleteTask(d) {
    const sn = JSON.stringify(S);
    bdel(validDate(d.c) ? d.c : day, d.id);
    finish(tr("Task deleted"), sn);
  },
  deleteHabit(d) {
    const sn = JSON.stringify(S);
    S.habits = S.habits.filter((h) => h.id != d.id);
    clearHabitLogs(d.id);
    finish(tr("Habit deleted"), sn);
  },
  filter() {
    form(
      tr("Filter tasks"),
      `<label>${tr("Category")}<select id="category"><option value="all">${tr("All categories")}</option>${CATS.map(([n], i) => `<option value="${i}" ${i == filter ? "selected" : ""}>${n}</option>`).join("")}</select></label>
 <label class="check"><input type="checkbox" id="hide" ${hideDone ? "checked" : ""}>${tr("Hide completed tasks")}</label>`,
      tr("Apply"),
      () => {
        filter = $("category").value;
        hideDone = $("hide").checked;
        modal.close();
        render();
      },
      button(tr("Reset"), "reset"),
    );
  },
  reset() {
    filter = "all";
    hideDone = false;
    modal.close();
    render();
  },
  extra() {
    $("ml").value = +$("ml").value + 500;
  },
  amount: (d) => water(+d.ml),
  more: () => water((S.water?.[day] || 0) + 250),
  less: () => water((S.water?.[day] || 0) - 250),
  clearSleep() {
    const sn = JSON.stringify(S);
    delete S.sleep[day];
    if (S.sleepT) delete S.sleepT[day];
    finish(tr("Sleep cleared"), sn);
  },
  erase() {
    form(
      user ? tr("Clear cloud plan?") : tr("Clear all data?"),
      ("<p>"+tr(user ? "This clears your current account’s cloud plan, but does not delete the account or guest data. Export a backup first." : "This clears only your local guest plan. Signed-in accounts and downloaded backups are unchanged. Export a backup first.")+"</p>"),
      user ? tr("Clear cloud plan") : tr("Clear all data"),
      async () => {
        const sn = JSON.stringify(S);
        const epoch = profileEpoch, uid = user?.uid;
        if (authPhase === "guest") guestRecovery = false;
        seed();
        resetDay();
        if (!uid) return finish(tr("Data cleared"), sn);
        modal.close(); save(); render();
        const ok = await pushNow();
        if (isCurrent(epoch, uid)) toast(tr(ok ? "Cloud plan cleared." : "Cloud clear not confirmed. Check sync status."));
      },
    );
  },
};
function water(ml) {
  (S.water ??= {})[day] = Math.max(0, Math.min(1000000, ml));
  save();
  render();
}
function calendarShift(n) {
  const d = parse((miniMonth || (view == "month" && mv == "cal" ? ym : day.slice(0, 7))) + "-01");
  d.setMonth(d.getMonth() + n);
  miniMonth = iso(d).slice(0, 7);
  const picker = document.querySelector("#dayPicker:popover-open") || $("side");
  document.querySelectorAll(".miniCal").forEach((cal) => (cal.outerHTML = miniCalendar()));
  picker.querySelector(n < 0 ? "[data-do=prevMonth]" : "[data-do=nextMonth]").focus({preventScroll:true});
}
function gotoDay(k) {
  day = k;
  resetDay();
  modal.close();
  render();
  window.scrollTo(0, 0);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b && dataAvailable() && Object.hasOwn(actions, b.dataset.do)) actions[b.dataset.do](b.dataset, b);
});
document.addEventListener("submit", (e) => {
  if (e.target.id != "quick" || !dataAvailable()) return;
  e.preventDefault();
  const t = $("quickTitle").value.trim();
  if (t) {
    if (parseSmartTask(t, TODAY, day).detected) return reviewSmartTask(t, $("quickTitle"));
    $("quickTitle").value = "";
    bl(day).push({ id: S.id++, c: filter == "all" ? 0 : +filter, t, d: false });
    save();
    render();
    $("quickTitle").focus();
  }
});
document.addEventListener("keydown", (e) => {
  if (dataAvailable() && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() == "k" && !modal.open) {
    e.preventDefault();
    search();
  }
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.close();
});
function legalLinks() {
  return `<div class="stp legal-links">${[["privacy","Privacy notice"],["terms","Terms of use"],["cookies","Cookies and storage"],["billing","Fees and refunds"]].map(([id,label]) => `<a class="chip" href="legal.html#${id}" target="_blank" rel="noopener noreferrer">${tr(label)}</a>`).join("")}</div>`;
}
function supportAction() {
  return orbitaSupportEmail() ? `<div class="stp"><a class="chip" href="account-deletion.html" target="_blank" rel="noopener noreferrer">${tr("Support and data requests")}</a></div>` : "";
}
function openCloudEligibility() {
  form(tr("Before connecting a cloud account"),
    `<p>${tr("The guest planner works without an account. For this beta, teenagers can keep using guest mode while parental approval for cloud access is being prepared. Your answer is not saved or sent to Orbita.")}</p>
    <label>${tr("Your age range")}<select id="ageRange" required><option value="">${tr("Select your age range")}</option><option value="under13">${tr("Under 13")}</option><option value="teen">13–17</option><option value="adult">${tr("18 or older")}</option><option value="skip">${tr("Prefer not to answer")}</option></select></label>
    <p>${tr("Google sign-in connects your account and syncs your plan, including any wellness records you choose to enter. Read the privacy notice before connecting.")} <a class="link" href="legal.html#privacy" target="_blank" rel="noopener noreferrer">${tr("Privacy notice")}</a></p>
    ${orbitaSupportEmail() ? `<p><a class="link" href="account-deletion.html#parent" target="_blank" rel="noopener noreferrer">${tr("Parent or guardian: ask about cloud access")}</a></p>` : ""}`,
    tr("Continue"), () => {
      const value = $("ageRange").value;
      if (!value) return error(tr("Select your age range"));
      modal.close();
      if (value === "adult") void signIn(true);
      else {
        cloudAgeIneligible = true;
        toast(tr("Cloud sign-in is unavailable for this selection."));
      }
    });
}

function accountDeletionAction() {
  return `<div class="stp"><button class="chip danger" data-a="deleteAccount" ${deletionBusy ? "disabled" : ""}>${tr(deletionState === "pending" || deletionState === "unknown" ? "Retry account deletion" : "Delete Orbita account")}</button></div>`;
}
function personalExport() {
  if (!user || !dataAvailable()) return;
  downloadBackup(JSON.stringify({
    format: "Orbita personal data export", exportedAt: new Date().toISOString(),
    account: { uid: user.uid, email: user.email || "", displayName: user.displayName || "" },
    plan: S
  }), "orbita-personal-data-" + TODAY + ".json");
}
function confirmAccountDeletion() {
  if (!ACCOUNT_DELETION_ENABLED || !user || deletionBusy) return;
  const epoch = profileEpoch, uid = user.uid;
  const message = tr("This permanently removes your Orbita cloud plan and Orbita sign-in identity. It does not delete your Google account, local guest plan or downloaded backups. Export a copy first. Fresh Google confirmation is required.");
  form(tr("Delete Orbita account?"), `<p>${message}</p><label>${tr("Type DELETE to confirm")}<input id="deleteConfirm" required autocomplete="off"></label>`,
    tr("Delete Orbita account"), () => {
      if (!isCurrent(epoch, uid)) return;
      if ($("deleteConfirm").value !== "DELETE") return error(tr("Type DELETE exactly."));
      modal.close();
      void requestAccountDeletion();
    });
}
function privacyCard() {
  return `<section class="card"><h2>${tr("Privacy and your data")}</h2>
    <p>${tr("Guest plans and appearance preferences are stored locally in this browser. Signed-in planning data is stored in your private Firebase account. Google handles sign-in; if enabled, App Check uses Google reCAPTCHA to verify the app.")}</p>
    <p>${tr("Downloaded files are not encrypted. Sign-out does not remove guest data or previously downloaded files from this device.")}</p>
    ${user && dataAvailable() ? `<div class="stp"><button class="chip" data-a="exportPersonal">${tr("Export personal data")}</button>${button(tr("Clear cloud plan"), "erase", "chip danger")}</div>` : ""}
    ${user && ACCOUNT_DELETION_ENABLED ? accountDeletionAction() : ""}
    ${legalLinks()}
    ${supportAction()}
  </section>`;
}

function vTheme() {
  return `<header class="hd"><h1>${tr("Settings")}</h1></header><div class="settings">${languagePicker()}<section class="card"><h2>${tr("Appearance")}</h2><div class="tps">${[
    ["auto", tr("Match system"), "theme"],
    ["dark", tr("Dark"), "sleep"],
    ["light", tr("Light"), "sun"],
  ]
    .map(
      ([id, name, i]) =>
        `<button class="tp ${getT() == id ? "on" : ""}" data-a="tm" data-t="${id}" aria-pressed="${getT() == id}">${ic(i)}${name}</button>`,
    )
    .join("")}</div>
    <h3 class="palette-heading">${tr("Color theme")}</h3>
    <div class="palette-options">${Object.entries(PALETTES).map(([id,palette])=>`<button type="button" class="tp ${getPalette()===id?"on":""}" aria-pressed="${getPalette()===id}" data-do="palette" data-palette="${id}"><span class="swatch" aria-hidden="true">${["light","dark"].map(mode=>`<i class="sample-${id}" style="background:${palette[mode][0]};--sample-accent:${palette[mode][1]};--sample-side:${palette[mode][2]};--sample-card:${palette[mode][3]}"><span class="sample-side"></span><span class="sample-main"><span class="sample-hero"></span><span class="sample-task"></span></span></i>`).join("")}</span><span class="palette-title"><b>${tr(palette.name)}</b>${getPalette()===id?'<span class="palette-check" aria-hidden="true">'+CK+'</span>':""}</span></button>`).join("")}</div>
    <button type="button" class="glass-toggle" role="switch" aria-checked="${document.documentElement.dataset.glass==="on"}" data-do="glass">
      <span class="glass-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="12" height="12" rx="3"/><rect x="9" y="9" width="11" height="11" rx="3"/></svg></span>
      <span class="glass-text"><b>${tr("Glass effect")}</b><small>${tr("Translucent surfaces and soft reflections")}</small></span><span class="glass-switch" aria-hidden="true"></span>
    </button></section>
 <section class="card"><h2>${tr("Backups")}</h2><p>${user ? tr("Your Google account stores its own private data in the cloud. Export a backup for a separate copy.") : tr("Your guest plan stays in this browser. You can copy it once when registering a new Google account; the original remains separate.")}</p>
 <p class="mu">${tr("Backups are unencrypted. Keep them private.")}</p>
 <div class="stp"><button class="chip" data-a="ex">${tr("Export backup")}</button><button class="chip" data-a="im">${tr("Import backup")}</button><input type="file" id="fi" accept=".json,application/json" hidden></div></section>
 ${hasLegacyGuestBackup() ? `<section class="card"><h2>${tr("Previous local backup")}</h2><p>${tr("Older Orbita versions used a shared browser key. Those records are kept separately and never loaded into the new guest or any Google account. Download the backup if you need it. Remove it after downloading on a shared device.")}</p><div class="stp"><button class="chip" data-a="legacyBackup">${tr("Download old backup")}</button><button class="chip danger" data-a="legacyDelete">${tr("Remove old backup")}</button></div></section>` : ""}
 ${guestRecovery && authPhase === "guest" ? `<section class="card"><h2>${tr("Guest data recovery")}</h2><p>${tr("The stored guest plan is invalid and was left untouched. Download the original, then import a valid backup or explicitly clear it.")}</p><button class="chip" data-a="recoverGuest">${tr("Download original guest data")}</button></section>` : ""}
 <section class="card"><h2>${tr("Account")}</h2><button class="chip" data-a="v" data-v="profile">${tr("Open profile")}</button></section>
 <section class="card"><h2>${tr("Keyboard shortcuts")}</h2><p>${tr("Use N to add a task, the arrow keys to switch days, T for today and Ctrl or ⌘ + K to search.")}</p></section>
 ${privacyCard()}
 ${!user ? `<section class="card"><h2>${tr("Reset Orbita")}</h2>${button(tr("Clear all data"), "erase", "chip danger")}</section>` : ""}</div>`;
}
document.addEventListener("change", async (e) => {
  if (e.target.id !== "fi") return;
  const epoch = profileEpoch;
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  try {
    const limit = user ? CLOUD_MAX_BYTES : BACKUP_MAX_BYTES;
    if (f.size > limit) throw new Error("Oversized backup");
    const data = parsePlan(await f.text(), limit);
    if (epoch !== profileEpoch || !dataAvailable()) return;
    form(
      tr("Restore backup?"),
      `<p>${tr("Replace your current data with")} ${Object.values(data.tasks).flat().length} ${tr("tasks and")} ${data.habits.length} ${tr("habits from this backup? Your other tracking data will also be replaced.")}</p>`,
      tr("Restore backup"),
      () => {
        if (epoch !== profileEpoch || !dataAvailable()) return;
        const snap = JSON.stringify(S);
        if (authPhase === "guest") guestRecovery = false;
        S = data;
        resetDay();
        finish(tr("Backup restored"), snap);
      },
    );
  } catch {
    if (epoch === profileEpoch && dataAvailable()) toast(tr("Could not read this file. Choose an Orbita JSON backup."));
  }
});
if (FB_CONFIG)
  fbInit().catch(() => {
    authErr = "Google connection unavailable. Reload when online.";
    // Do not reveal local records while authentication is unresolved.
    view = "profile";
    render();
  });
render();

function resetGoalFilters(filter = "active") {
  $("goalSearch").value = "";
  document.querySelectorAll("[data-filter-goal]").forEach(button =>
    button.setAttribute("aria-pressed", button.dataset.filterGoal === filter));
}
function refreshGoals() {
  const filter = document.querySelector("[data-filter-goal][aria-pressed=true]").dataset.filterGoal;
  $("goalResults").innerHTML = goalResults(filter, $("goalSearch").value, $("goalSort").value);
}
// The goal date is optional. Keep it on the trigger until the goal is submitted.
function initGoalCalendar() {
  $("goalSearch").oninput = refreshGoals;
  $("goalSort").onchange = refreshGoals;
  const filters = document.querySelectorAll("[data-filter-goal]");
  filters.forEach(button => {
    button.onclick = () => {
      filters.forEach(other => other.setAttribute("aria-pressed", other === button));
      refreshGoals();
    };
  });
  bindThemedSelect($("goalSort"));
  bindDateCalendar($("gd"), $("goalPicker"), {
    get: () => $("gd").value,
    set: k => {
      const trigger = $("gd");
      trigger.value = k;
      trigger.querySelector("span").textContent = k ? formatControlDate(k) : tr("Target date");
    },
    fallback: () => ym === TODAY.slice(0, 7) ? TODAY : ym + "-01"
  });
}

function formatControlDate(k) {
  return new Intl.DateTimeFormat(orbitLanguage, {year:"numeric",month:"2-digit",day:"2-digit"}).format(parse(k));
}
function placeControl(trigger, panel) {
  const rect = trigger.getBoundingClientRect();
  const bottom = !trigger.closest("dialog") && matchMedia("(max-width:1000px)").matches
    ? $("side").getBoundingClientRect().top - 8 : innerHeight - 10;
  const top = rect.bottom + 7, above = rect.top - panel.offsetHeight - 7;
  panel.style.left = Math.max(10, Math.min(rect.left, innerWidth - panel.offsetWidth - 10)) + "px";
  panel.style.top = Math.max(10, top + panel.offsetHeight <= bottom
    ? top : above >= 10 ? above : (bottom - panel.offsetHeight) / 2) + "px";
}
function enhanceFormControls(root) {
  root.querySelectorAll("select").forEach(bindThemedSelect);
  root.querySelectorAll('input[type="date"]').forEach(bindThemedDate);
  root.querySelectorAll('input[type="time"]').forEach(bindThemedTime);
}
function buildControl(native, kind, label) {
  if (!HTMLElement.prototype.showPopover || native.closest(".control-shell")) return;
  const shell = document.createElement("span"),
    trigger = document.createElement("button"), panel = document.createElement("div"),
    text = document.createElement("span");
  const labels = Array.from(native.labels || []);
  shell.className = "control-shell";
  native.before(shell);
  shell.append(native, trigger, panel);
  native.classList.add("control-native");
  native.tabIndex = -1;
  native.setAttribute("aria-hidden", "true");
  trigger.className = "control-trigger";
  trigger.id = native.id + "ControlTrigger";
  // Implicit labels used to forward clicks on their text/gaps to the invisible native picker.
  // Associate every label with the visible button instead. Keep native input events and validation.
  labels.forEach(label => label.htmlFor = trigger.id);
  native.addEventListener("click", e => e.preventDefault());
  trigger.type = "button";
  trigger.append(text);
  trigger.insertAdjacentHTML("beforeend", ic(kind === "calendar" ? "month" : kind === "time" ? "clock" : "down"));
  panel.id = native.id + "ControlPopup";
  panel.className = "control-" + kind;
  panel.setAttribute("popover", "auto");
  panel.setAttribute("aria-label", label);
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-haspopup", kind === "options" ? "listbox" : "dialog");
  trigger.onclick = () => panel.togglePopover();
  panel.addEventListener("toggle", e => trigger.setAttribute("aria-expanded", String(e.newState === "open")));
  native.addEventListener("invalid", () => trigger.focus());
  panel.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      e.preventDefault(); e.stopPropagation();
      panel.hidePopover(); trigger.focus({preventScroll: true});
    }
  });
  const update = value => {
    text.textContent = value;
    trigger.setAttribute("aria-label", label + (value ? ": " + value : ""));
  };
  return { trigger, panel, update };
}
function controlLabel(native, fallback) {
  return native.getAttribute("aria-label") || native.labels?.[0]?.firstChild?.textContent.trim() || fallback;
}
function bindThemedDate(native) {
  const c = buildControl(native, "calendar", controlLabel(native, tr("Date")));
  if (!c) return;
  const {trigger, panel, update} = c;
  panel.setAttribute("role", "dialog");
  const sync = () => update(native.value ? formatControlDate(native.value) : tr("Date"));
  native.addEventListener("input", sync);
  native.addEventListener("change", sync);
  sync();
  bindDateCalendar(trigger, panel, {
    get: () => native.value, required: native.required, fallback: () => day,
    set: k => setControlValue(native, k)
  });
}
function setControlValue(native, value) {
  native.value = value;
  native.dispatchEvent(new Event("input", {bubbles:true}));
  native.dispatchEvent(new Event("change", {bubbles:true}));
}
function bindThemedTime(native) {
  const label = controlLabel(native, tr("Time"));
  const c = buildControl(native, "time", label);
  if (!c) return;
  const {trigger, panel, update} = c;
  panel.setAttribute("role", "dialog");
  const sync = () => update(native.value || "--:--");
  native.addEventListener("input", sync);
  native.addEventListener("change", sync);
  sync();
  let values;
  function choose(button) {
    const column = button.parentElement;
    values[Number(column.dataset.part)] = button.dataset.value;
    column.querySelectorAll("button").forEach(b => {
      b.setAttribute("aria-pressed", String(b === button));
      b.tabIndex = b === button ? 0 : -1;
    });
    panel.querySelector(".time-value").textContent = values.join(":");
  }
  function apply(value) {
    panel.hidePopover();
    trigger.focus({preventScroll:true});
    setControlValue(native, value);
  }
  panel.addEventListener("toggle", e => {
    if (e.newState !== "open") return;
    const now = new Date();
    values = (native.value || hm(now.getHours() * 60 + now.getMinutes())).split(":");
    panel.innerHTML = `<div class="time-picker-head"><span>${esc(label)}</span><strong class="time-value">${values.join(":")}</strong></div>
      <div class="time-picker-columns">${[24,60].map((count, part) => `<div><div class="time-column-label">${tr(part ? "Minutes" : "Hours")}</div>
      <div class="time-column" role="group" aria-label="${tr(part ? "Minutes" : "Hours")}" data-part="${part}">${Array.from({length:count}, (_, n) => {
        const value = String(n).padStart(2,"0"), selected = value === values[part];
        return `<button type="button" data-value="${value}" aria-pressed="${selected}" tabindex="${selected ? 0 : -1}">${value}</button>`;
      }).join("")}</div></div>`).join("")}</div>
      <div class="time-picker-foot">${native.required ? "" : `<button type="button" class="chip" data-clear-time>${tr("Clear")}</button>`}<button type="button" class="primary" data-apply-time>${tr("Apply")}</button></div>`;
    placeControl(trigger, panel);
    panel.querySelectorAll('.time-column button[aria-pressed="true"]').forEach(b => {
      const col = b.parentElement;
      col.scrollTop = b.offsetTop - (col.clientHeight - b.offsetHeight) / 2;
    });
    panel.querySelector('.time-column button[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  panel.onclick = e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.hasAttribute("data-apply-time")) return apply(values.join(":"));
    if (btn.hasAttribute("data-clear-time")) return apply("");
    if (btn.dataset.value != null) choose(btn);
  };
  panel.addEventListener("keydown", e => {
    const btn = e.target.closest("button[data-value]");
    if (!btn) return;
    const options = [...btn.parentElement.children];
    const index = options.indexOf(btn);
    let next = {ArrowUp:options[index-1],ArrowDown:options[index+1],Home:options[0],End:options.at(-1)}[e.key];
    if (!next) return;
    e.preventDefault();
    choose(next);
    next.focus();
  });
}
function bindThemedSelect(native) {
  const c = buildControl(native, "options", controlLabel(native, ""));
  if (!c) return;
  const {trigger, panel, update} = c;
  panel.setAttribute("role", "listbox");
  const sync = () => {
    update(native.selectedOptions[0]?.textContent || "");
    panel.querySelectorAll("[role=option]").forEach(option =>
      option.setAttribute("aria-selected", String(+option.dataset.index === native.selectedIndex)));
  };
  native.addEventListener("input", sync);
  native.addEventListener("change", sync);
  sync();
  panel.addEventListener("toggle", e => {
    if (e.newState !== "open") return;
    panel.replaceChildren(...Array.from(native.options, (source, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.setAttribute("role", "option");
      option.dataset.index = index;
      option.tabIndex = -1;
      option.disabled = source.disabled;
      option.textContent = source.textContent;
      return option;
    }));
    sync();
    panel.style.width = Math.min(innerWidth - 20, Math.max(trigger.offsetWidth, 192)) + "px";
    placeControl(trigger, panel);
    (panel.querySelector("[aria-selected=true]:not(:disabled)") || panel.querySelector("button:not(:disabled)"))?.focus({preventScroll:true});
  });
  panel.onclick = e => {
    const option = e.target.closest("button[data-index]");
    if (!option || option.disabled) return;
    panel.hidePopover();
    trigger.focus({preventScroll:true});
    if (native.selectedIndex === +option.dataset.index) return;
    native.selectedIndex = +option.dataset.index;
    native.dispatchEvent(new Event("input", {bubbles:true}));
    native.dispatchEvent(new Event("change", {bubbles:true}));
  };
  trigger.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!panel.matches(":popover-open")) panel.showPopover();
    }
  });
  panel.addEventListener("keydown", e => {
    const options = [...panel.querySelectorAll("button:not(:disabled)")];
    const index = options.indexOf(document.activeElement);
    let next;
    if (e.key === "ArrowDown") next = options[Math.min(index + 1, options.length - 1)];
    else if (e.key === "ArrowUp") next = options[Math.max(index - 1, 0)];
    else if (e.key === "Home") next = options[0];
    else if (e.key === "End") next = options.at(-1);
    else if (e.key === "Tab") {
      panel.hidePopover(); trigger.focus({preventScroll:true}); return;
    } else if (e.key.length === 1 && e.key !== " ")
      next = [...options.slice(index + 1), ...options.slice(0,index+1)].find(o => o.textContent.toLowerCase().startsWith(e.key.toLowerCase()));
    if (next) {e.preventDefault(); next.focus();}
  });
}

// Shared themed calendar; the goal date remains optional, task dates required.
function bindDateCalendar(trigger, panel, config) {
  let cursor, months = false;
  const {get, set, required, fallback} = config;
  function place() { placeControl(trigger, panel); }
  function select(k) {
    set(k);
    panel.hidePopover();
    trigger.focus({ preventScroll: true });
  }

  function moveMonth(offset) {
    const d = parse(cursor),
      y = d.getFullYear(),
      m = d.getMonth() + offset;
    const last = new Date(y, m + 1, 0).getDate();
    const next = iso(new Date(y, m, Math.min(d.getDate(), last)));
    if (validDate(next)) cursor = next;
  }

  function draw(focus) {
    const d = parse(cursor),
      m = d.getMonth(),
      y = d.getFullYear();
    const first = new Date(y, m, 1);
    const start = wsOf(iso(first));
    const weeks = Math.ceil((((first.getDay() + 6) % 7) + new Date(y, m + 1, 0).getDate()) / 7);
    const days = Array.from({ length: weeks * 7 }, (_, i) => {
      const k = shift(start, i),
        date = parse(k);
      return `<button type="button" data-date="${k}" class="${date.getMonth() === m ? "" : "adjacent"}"
        tabindex="${k === cursor ? 0 : -1}" aria-label="${MON[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}"
        aria-pressed="${k === get()}" ${validDate(k) ? "" : "disabled"} ${k === TODAY ? 'aria-current="date"' : ""}>${date.getDate()}</button>`;
    }).join("");
    const monthChoices = MON.map(
      (name, i) =>
        `<button type="button" data-month="${i}" aria-pressed="${i === m}">${name.slice(0, 3)}</button>`,
    ).join("");
    const unit = months ? "year" : "month";
    panel.innerHTML = `<div class="pickerHead">
      <button type="button" data-toggle aria-label="${months ? tr("Show days") : tr("Choose month and year")}">${months ? y : MON[m] + " " + y}${ic("down")}</button>
      <button type="button" data-offset="-1" aria-label="${tr("Previous")} ${tr(unit === "year" ? "Year" : "Month")}">${CL}</button>
      <button type="button" data-offset="1" aria-label="${tr("Next")} ${tr(unit === "year" ? "Year" : "Month")}">${CR}</button>
    </div>
    ${
      months
        ? `<div class="pickerMonths">${monthChoices}</div>`
        : `<div class="pickerDays">${DOW.map((n) => `<span>${n.slice(0, 2)}</span>`).join("")}${days}</div>`
    }
    <div class="pickerFoot">${required ? "" : `<button type="button" data-clear>${tr("Clear")}</button>`}<button type="button" data-today>${tr("Today")}</button></div>`;
    place();
    panel
      .querySelector(focus || (months ? "[data-month][aria-pressed=true]" : '[data-date][tabindex="0"]'))
      ?.focus({ preventScroll: true });
  }

  panel.addEventListener("toggle", (e) => {
    if (e.newState !== "open") return;
    cursor = get() || fallback();
    months = false;
    draw();
  });
  panel.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const v = btn.dataset;
    if (v.date) return select(v.date);
    if ("clear" in v) return select("");
    if ("today" in v) return select(TODAY);
    if (v.offset) {
      moveMonth(+v.offset * (months ? 12 : 1));
      return draw(`[data-offset="${v.offset}"]`);
    }
    if ("month" in v) moveMonth(+v.month - parse(cursor).getMonth());
    months = !months;
    draw();
  };
  panel.onkeydown = (e) => {
    if (!e.target.dataset.date) return;
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (offset) { const next = shift(cursor, offset); if (validDate(next)) cursor = next; }
    else if (e.key === "PageUp" || e.key === "PageDown")
      moveMonth((e.key === "PageUp" ? -1 : 1) * (e.shiftKey ? 12 : 1));
    else return;
    e.preventDefault();
    draw();
  };
}
function closeGoalCalendar() {
  document.querySelectorAll("#goalPicker:popover-open,.control-calendar:popover-open,.control-options:popover-open,.control-time:popover-open").forEach(panel => panel.hidePopover());
}
window.addEventListener("resize", closeGoalCalendar);
window.addEventListener("scroll", closeGoalCalendar, { passive: true });

// Fixed mobile navigation tracks the content width, including the reserved
// scrollbar gutter. Observing only the existing shell avoids modal-specific jumps.
if (typeof ResizeObserver === "function") {
  const layoutShell = document.querySelector(".shell");
  if (layoutShell) {
    new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width + "px";
      if (layoutShell.style.getPropertyValue("--shell-width") !== width)
        layoutShell.style.setProperty("--shell-width", width);
    }).observe(layoutShell);
  }
}
