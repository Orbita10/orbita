const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const store=new Map(), events=new Map();
const element={addEventListener(){},querySelector(){return null},querySelectorAll(){return[]},setAttribute(){},classList:{toggle(){}}};
const doc={getElementById(){return element},querySelector(){return null},querySelectorAll(){return[]},addEventListener(name,cb){events.set(name,[...(events.get(name)||[]),cb])},documentElement:{dataset:{theme:"dark"}},activeElement:null};
const ctx=vm.createContext({document:doc,window:{FB_CONFIG:{projectId:"test"},addEventListener(){}},navigator:{},location:{protocol:"file:"},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},console,Date,Intl,performance,setTimeout:()=>0,clearTimeout(){},matchMedia:()=>({matches:false}),queueMicrotask(){}});
const run=s=>vm.runInContext(s,ctx);
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
for(const file of ["support-contact.js","i18n.js","sync.js","planner.js","app.js"])run(read(file));
run(read("theme.js").split("function getT()")[0]);
run('render=()=>{}; getT=()=> "dark"; getPalette=()=> "classic";');
// Suppress actual network initialization in this deterministic test; load real forms and settings.
run(read("actions.js").replace(/if \(FB_CONFIG\)\s*fbInit\(\)\.catch\([\s\S]*?\n  \}\);/,""));
run('authPhase="guest"; seed(); S.tasks[TODAY]=[{id:1,t:"Work",c:0,d:false}]; S.habits=[{id:2,n:"Sleep",start:TODAY}]; S.goals=[{id:3,t:"Goal",p:40,due:shift(TODAY,3)}]; S.notes[TODAY]="Today"; S.sleep={[TODAY]:7.5};');
const before=run('JSON.stringify(S)');
for(const [language,labels] of Object.entries({en:["Day plan","Habits","Goals","Sleep","Insights","Appearance","Google"],ru:["План дня","Привычки","Цели","Сон","Статистика","Внешний вид","Google"],uz:["Kun rejasi","Odatlar","Maqsadlar","Uyqu","Tahlil","Ko‘rinish","Google"]})){
  const clicks=events.get("click");clicks[0]({target:{closest:()=>({dataset:{language}})}});
  assert.equal(run("orbitLanguage"),language);
  const pages=run('[vToday(),vHabits(),vGoals(),vSleep(),vInsights(),vTheme(),vProfile()]');
  pages.forEach((page,i)=>assert.ok(page.includes(labels[i]),language+" page "+i+" should contain "+labels[i]));
  const planner=run('vMonth()');assert.ok(planner.includes(run("MON[+ym.slice(5)-1]")));
  assert.ok(pages[0].includes(">Work ")&&pages[0].includes(">Sleep<")&&pages[0].includes(">Today</textarea>"),"user data unchanged");
  assert.ok(pages[2].includes("Goal"),"user goal unchanged");
  assert.equal(run('JSON.stringify(S)'),before,"switch must not change profile contents");
  assert.equal(run('CATS[0][0]'),language==="ru"?"Работа":language==="uz"?"Ish":"Work");
  console.log("PASS",language,"all seven views + planner, original user text unchanged");
}
assert.equal(store.get("orbit-language"),"uz");
const dict=run("translations");
assert.ok(Object.values(dict).every(a=>a.length===2&&a.every(Boolean)));
console.log("PASS language preference persisted; every dictionary entry has two translations");
