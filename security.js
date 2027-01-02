// Shared validation for cloud snapshots, backup files and existing guest storage.
// Reject untrusted markup-bearing types and excessive work before rendering.
const CLOUD_MAX_BYTES = 900000, BACKUP_MAX_BYTES = 4000000;
const MAX_CLOCK_SKEW = 5 * 60 * 1000;
const validDate = k => typeof k === "string" && /^[1-9]\d{3}-\d\d-\d\d$/.test(k) && iso(parse(k)) === k;
const validMonth = k => typeof k === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(k);
function parsePlan(raw, limit = BACKUP_MAX_BYTES) {
  if (typeof raw !== "string" || raw.length > limit || new TextEncoder().encode(raw).length > limit)
    throw new Error("Invalid or oversized plan");
  return validate(JSON.parse(raw));
}
function validate(j) {
  const check = ok => { if (!ok) throw new Error("Invalid plan"); };
  const obj = o => o !== null && typeof o === "object" && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
  const shape = (o, keys) => {
    check(obj(o) && Object.keys(o).every(k => keys.includes(k)));
  };
  const num = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
  const id = n => Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER - 100000;
  const str = (s, max) => typeof s === "string" && s.length <= max;
  const time = s => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const optional = (x, f) => x == null || f(x);
  const flag = x => x === true || x === false || x === 0 || x === 1;
  const days = a => Array.isArray(a) && a.length >= 1 && a.length <= 7 &&
    a.every(n => Number.isInteger(n) && n >= 0 && n < 7) && new Set(a).size === a.length;
  const fields = ["tasks", "habits", "hab", "habQty", "notes", "mood", "id", "ts", "plan", "inbox", "rec",
    "goals", "sleep", "water", "refl", "sleepT", "cfg", "skip", "starter"];
  shape(j, fields);
  check(obj(j.tasks) && Array.isArray(j.habits) && id(j.id));
  check(optional(j.ts, n => Number.isSafeInteger(n) && n >= 0));
  check(optional(j.starter, validDate));
  if (j.plan != null) {
    shape(j.plan, ["days", "w"]);
    check(days(j.plan.days) && [1, 2].includes(j.plan.w));
  }
  let recordCount = 0, highestId = 0;
  const ids = new Set();
  function recordId(n) {
    check(id(n) && !ids.has(n));
    ids.add(n); highestId = Math.max(highestId, n);
    check(++recordCount <= 30000);
  }
  const list = (a, max, fn) => {
    check(Array.isArray(a) && a.length <= max);
    a.forEach(fn);
  };
  const task = (t, recurring = false) => {
    shape(t, ["id", "t", "c", "d", "s", "e", "rid", "sample", "mv", "steps", ...(!recurring ? ["goalId"] : []), ...(recurring ? ["r", "start", "dow"] : [])]);
    recordId(t.id);
    check(str(t.t, 140) && Number.isInteger(t.c) && num(t.c, 0, 3));
    check(optional(t.d, flag) && optional(t.sample, flag) && optional(t.mv, flag) && optional(t.rid, id));
    check((!t.s && !t.e && optional(t.s, x => x === "") && optional(t.e, x => x === "")) ||
      (time(t.s) && time(t.e) && t.s < t.e));
    if (recurring) check(validDate(t.start) && ["w", "d", "wk"].includes(t.r) &&
      (t.r === "wk" ? Number.isInteger(t.dow) && num(t.dow, 0, 6) : optional(t.dow, d => Number.isInteger(d) && num(d, 0, 6))));
    if (t.steps != null) list(t.steps, 20, step => {
      shape(step, ["t", "d"]);
      check(str(step.t, 140) && step.t.trim().length > 0 && typeof step.d === "boolean");
      if (recurring) check(step.d === false);
    });
    check(optional(t.goalId, id));
    if (t.goalId != null) highestId = Math.max(highestId, t.goalId);
    if (t.rid != null) highestId = Math.max(highestId, t.rid);
  };
  for (const [k, items] of Object.entries(j.tasks)) {
    check(validDate(k)); list(items, 2000, t => task(t));
  }
  list(j.habits, 500, h => {
    shape(h, ["id", "n", "days", "start", "sample","daily","unit"]);
    check((h.daily==null&&h.unit==null)||(Number.isInteger(h.daily)&&num(h.daily,1,1000000)&&str(h.unit,30)&&h.unit.trim()));
    recordId(h.id);
    check(str(h.n, 90) && optional(h.days, days) && (!h.start || validDate(h.start)) && optional(h.sample, flag));
  });
  list(j.inbox ?? [], 2000, t => task(t));
  list(j.rec ?? [], 500, r => task(r, true));
  list(j.goals ?? [], 2000, g => {
    shape(g, ["id", "t", "due", "p", "d", "prev", "criteria"]);
    recordId(g.id);
    check(str(g.t, 1000) && (!g.due || validDate(g.due)) && num(g.p, 0, 100) &&
      optional(g.d, flag) && optional(g.prev, n => num(n, 0, 100)));
    if(g.criteria!=null){
      const criterion=(c,top)=>{
        check(obj(c)&&["manual","tasks","habit","repeat","quantity","number","mixed"].includes(c.mode));
        if(c.mode==="manual"){check(top);shape(c,["mode"])}
        else if(c.mode==="mixed"){
          check(top);shape(c,["mode","items"]);list(c.items,12,item=>criterion(item,false));check(c.items.length>0)
        }else if(c.mode==="tasks"){
          shape(c,["mode","ids"]);list(c.ids,200,n=>{check(id(n));highestId=Math.max(highestId,n)});
          check(c.ids.length>0 && new Set(c.ids).size===c.ids.length);
        }else if(c.mode==="number"){
          shape(c,["mode","label","unit","target","current"]);
          check(str(c.label,140)&&c.label.trim()&&str(c.unit,30)&&Number.isInteger(c.target)&&num(c.target,1,1000000000)&&Number.isInteger(c.current)&&num(c.current,0,1000000000));
        }else{
          shape(c,["mode","source","start","target",...(c.mode==="quantity"?["unit"]:[])]);
          check(id(c.source)&&validDate(c.start)&&validDate(g.due)&&c.start<=g.due&&Number.isInteger(c.target)&&num(c.target,1,c.mode==="quantity"?1000000000:3660));
          if(c.mode==="quantity")check(str(c.unit,30)&&c.unit.trim());
          highestId=Math.max(highestId,c.source);
        }
      };criterion(g.criteria,true);
    }
  });
  const ledgerKey = k => {
    const m = /^(\d+)\|(.+)$/.exec(k);
    return m && id(Number(m[1])) && validDate(m[2]);
  };
  const map = (field, key, value) => {
    j[field] ??= {};
    check(obj(j[field]) && Object.keys(j[field]).length <= 100000);
    for (const [k, x] of Object.entries(j[field])) check(key(k) && value(x));
  };
  map("hab", ledgerKey, flag);
  if (j.habQty != null) map("habQty",k=>{const ok=ledgerKey(k);if(ok)highestId=Math.max(highestId,Number(k.split("|")[0]));return ok},x=>Number.isInteger(x)&&num(x,1,1000000));
  map("skip", ledgerKey, flag);
  map("notes", validDate, x => str(x, BACKUP_MAX_BYTES));
  map("refl", validMonth, x => str(x, BACKUP_MAX_BYTES));
  map("water", validDate, x => Number.isSafeInteger(x) && num(x, 0, 1000000));
  map("sleep", validDate, x => num(x, 0, 24));
  map("mood", validDate, x => Number.isInteger(x) && num(x, 0, 4));
  map("sleepT", validDate, x => {
    shape(x, ["b", "w"]);
    return time(x.b) && time(x.w) && x.b !== x.w;
  });
  j.cfg ??= {};
  shape(j.cfg, ["water", "sleep"]);
  check(optional(j.cfg.water, x => Number.isInteger(x) && num(x, 250, 10000)) &&
    optional(j.cfg.sleep, x => num(x, 3, 14)));
  // The old format may omit the counter or contain an old reference. Never reuse an ID.
  j.id = Math.max(j.id, highestId + 1);
  check(id(j.id));
  return j;
}
