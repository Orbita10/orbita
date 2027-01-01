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
  if (!modal.open) modal.showModal();
  (modal.querySelector("input:not([type=hidden]),select") || $("modalTitle")).focus();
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
function openEd(id, start, draftInput, from = day) {
  if (!validDate(from)) return;
  const t = id != null ? bget(from, id) : null,
    rec = t?.rid && S.rec?.find((r) => r.id === t.rid);
  const a = t?.s || (start != null ? hm(start) : ""),
    b = t?.e || (start != null ? hm(Math.min(start + 60, 1439)) : "");
  let c = t?.c ?? (view === "month" && mv === "week" ? 0 : filter == "all" ? 0 : +filter);
  form(
    t ? tr("Edit task") : tr("Add task"),
    `<label>${tr("Task name")}<input id="et" autocomplete="off" maxlength="140" required placeholder="${tr("What needs doing?")}" value="${esc(t?.t ?? draftInput?.value ?? "")}"></label>
 <div class="ecat">${CATS.map(([name], i) => `<button class="chip" type="button" data-cat="${i}" aria-pressed="${i === c}"><i class="kd k${i}"></i>${name}</button>`).join("")}</div>
 <div class="fields"><label>${tr("Date")}${dateBox(from)}</label>${rec ? ("<label class=\"check\"><input type=\"checkbox\" id=\"future\">"+tr("Apply to future repeats")+"</label>") : `<label>${tr("Repeat")}<select id="repeat"><option value="">${tr("Never")}</option><option value="d">${tr("Daily")}</option><option value="w">${tr("Weekdays")}</option><option value="wk">${tr("Weekly")}</option></select></label>`}</div>
 <div class="fields"><label>${tr("Start time")}<input type="time" id="es" value="${a}"></label><label>${tr("End time")}<input type="time" id="ee" value="${b}"></label></div>
 ${button(tr("Remove time"), "untimed", "link")}`,
    t ? tr("Save changes") : tr("Add task"),
    () => {
      const title = $("et").value.trim(),
        k = $("date").value,
        s = $("es").value,
        e = $("ee").value || (s ? hm(Math.min(1439, mn(s) + 60)) : "");
      if (!title) return error(tr("Enter a task name."));
      if (!validDate(k)) return error(tr("Choose a valid date."));
      if (e && (!s || s >= e)) return error(tr("Choose a start time before the end time."));
      const all = $("future")?.checked;
      if (all && from !== k) return error(tr("Change the date for a single occurrence only."));
      const data = { t: title, c, s: s || undefined, e: e || undefined };
      const item = t || { id: S.id++, d: false };
      if (t && from !== k) {
        bdel(from, id);
        delete item.rid;
      }
      if (!t || from !== k) bl(k).push(item);
      Object.assign(item, data);
      delete item.sample;
      if (all) {
        Object.assign(rec, data);
        for (const [date, list] of Object.entries(S.tasks))
          if (date > k) for (const x of list) if (x.rid === rec.id && !x.d) Object.assign(x, data);
      }
      const r = $("repeat")?.value;
      if (r) {
        item.rid = S.id++;
        (S.rec ??= []).push({ ...data, id: item.rid, r, start: k, dow: (parse(k).getDay() + 6) % 7 });
      }
      if (draftInput) draftInput.value = "";
      if (view !== "month" || mv !== "week") {
        day = k;
        resetDay();
      }
      finish(t ? tr("Task updated") : tr("Task added"));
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
  $("et").select();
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
 <div class="weekdays">${DOW.map((d, i) => `<button class="chip" type="button" data-wd="${i}" aria-pressed="${selected.has(i)}">${d}</button>`).join("")}</div>`,
    h ? tr("Save changes") : tr("Add habit"),
    () => {
      const n = $("habitName").value.trim();
      if (!n || !selected.size) return error(tr("Enter a name and choose at least one day."));
      const data = { n, days: selected.size === 7 ? undefined : [...selected].sort() };
      if (h) {
        Object.assign(h, data);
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
  quickEditor: () => openEd(null, null, $("quickTitle")),
  newHabit: () => editHabit(),
  boardAdd: (d) => addBoardTask(document.querySelector(`.bin[data-c="${d.c}"]`)),
  habit: (d) => editHabit(d.id),
  sleepLog: logSleep,
  wellness: targets,
  search,
  focusGoal: () => $("gi").focus(),
  clearGoals() {
    resetGoalFilters();
    refreshGoals();
    $("goalSearch").focus();
  },
  newGoal() {
    if (!$("gi").value.trim()) return $("gi").focus();
    $("gi").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  },
  prevMonth: () => calendarShift(-1),
  nextMonth: () => calendarShift(1),
  close: () => modal.close(),
  keep: () => starter(false),
  remove: () => starter(true),
  untimed() {
    $("es").value = $("ee").value = "";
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
    for (const key of Object.keys(S.hab)) if (key.startsWith(d.id + "|")) delete S.hab[key];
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
 <section class="card"><h2>${tr("Backups")}</h2><p>${user ? tr("Your Google account stores its own private data in the cloud. Export a backup for a separate copy.") : tr("Your guest data stays in this browser and is restored every time you switch to Guest. It never mixes with a Google account.")}</p>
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

function resetGoalFilters() {
  $("goalSearch").value = "";
  document.querySelectorAll("[data-filter-goal]").forEach(button =>
    button.setAttribute("aria-pressed", button.dataset.filterGoal === "all"));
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
  const trigger = $("gd"),
    panel = $("goalPicker");
  let cursor,
    months = false;

  function place() {
    const rect = trigger.getBoundingClientRect();
    const top = rect.bottom + 8;
    const bottom = matchMedia("(max-width:1000px)").matches
      ? $("side").getBoundingClientRect().top - 8
      : innerHeight - 10;
    const above = rect.top - panel.offsetHeight - 8;
    const left = Math.max(
      10,
      Math.min(rect.right - panel.offsetWidth, innerWidth - panel.offsetWidth - 10),
    );
    panel.style.left = left + "px";
    panel.style.top =
      Math.max(
        10,
        top + panel.offsetHeight <= bottom
          ? top
          : above >= 10
            ? above
            : (bottom - panel.offsetHeight) / 2,
      ) + "px";
  }

  function select(k) {
    trigger.value = k;
    const d = k && parse(k);
    const text = k
      ? MON[d.getMonth()].slice(0, 3) + " " + d.getDate() + ", " + d.getFullYear()
      : tr("Target date");
    trigger.querySelector("span").textContent = text;
    trigger.setAttribute("aria-label", k ? tr("Target date, ") + text : text);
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
        aria-pressed="${k === trigger.value}" ${k === TODAY ? 'aria-current="date"' : ""}>${date.getDate()}</button>`;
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
    <div class="pickerFoot"><button type="button" data-clear>${tr("Clear")}</button><button type="button" data-today>${tr("Today")}</button></div>`;
    place();
    panel
      .querySelector(focus || (months ? "[data-month][aria-pressed=true]" : '[data-date][tabindex="0"]'))
      ?.focus({ preventScroll: true });
  }

  panel.addEventListener("toggle", (e) => {
    if (e.newState !== "open") return;
    cursor = trigger.value || (ym === TODAY.slice(0, 7) ? TODAY : ym + "-01");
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
    if (offset) cursor = shift(cursor, offset);
    else if (e.key === "PageUp" || e.key === "PageDown")
      moveMonth((e.key === "PageUp" ? -1 : 1) * (e.shiftKey ? 12 : 1));
    else return;
    e.preventDefault();
    draw();
  };
}
function closeGoalCalendar() {
  const panel = $("goalPicker");
  if (panel?.matches(":popover-open")) panel.hidePopover();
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
