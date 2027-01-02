const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const code = fs.readFileSync(path.join(__dirname, "../sync.js"), "utf8");
const appSource = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
const stateCode = appSource.slice(0,appSource.indexOf("const pct ="));
const state = (secret, ts=1) => ({
  tasks: {"2026-12-31": [{id: 1, t:secret, c:0, d:false}]},
  habits: [], hab: {}, sleep:{}, water:{}, refl:{}, sleepT:{}, cfg:{}, skip:{}, notes: {"2026-12-31":secret}, mood:{}, id: 100, ts
});
const snapshot = (record, fromCache=false, hasPendingWrites=false) => ({
  exists: () => record != null,
  data: () => record,
  metadata: {fromCache, hasPendingWrites}
});
const record = (s) => ({json: JSON.stringify(s), ts:s.ts});
const doc = new Map(), listeners = [], jobs = [];
let nextTimer = 0;
const timers = new Map();
const auth = {currentUser:null};
let failWrite = false, holdWrite = false, releaseWrite;
const fake = {
  auth, db: {},
  Au: {signOut: async () => { auth.currentUser=null; run("changeProfile(null)"); }},
  F: {
    doc: (_, collection, uid) => collection + "/" + uid,
    onSnapshot: (ref, options, cb, err) => {
      const l={ref,cb,err,closed:false}; listeners.push(l);
      return () => { l.closed=true; };
    },
    runTransaction: async (_, update) => {
      let write;
      const tx = {
        get: async ref => snapshot(doc.get(ref)),
        set: (ref,value) => { write={ref,value}; }
      };
      if (holdWrite) await new Promise(resolve=>{releaseWrite=resolve;});
      if(failWrite) throw Error("offline");
      await update(tx);
      assert.ok(write);
      // Enforce the same UID path as rules; SDK client tests do not emulate Firestore.
      assert.equal(write.ref,"users/"+auth.currentUser?.uid);
      doc.set(write.ref,write.value); jobs.push(write);
    }
  }
};
const storage = new Map([["orbit-v2", JSON.stringify(state("LEGACY_PRIVATE"))]]);
const localStorage = {getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
const context = vm.createContext({
  window:{FB_CONFIG:{projectId:"isolated-test"},addEventListener(){}},
  document:{activeElement:null, addEventListener(){},getElementById(){return null}},
  Date, TextEncoder, console,
  setTimeout:(fn)=>{timers.set(++nextTimer,fn); return nextTimer;},
  clearTimeout:(id)=>timers.delete(id),
  testGuest:state("GUEST_PRIVATE"), localStorage,
  fake,
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../i18n.js"), "utf8"),context);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../security.js"), "utf8"),context);
vm.runInContext(code,context);
vm.runInContext(stateCode,context);
vm.runInContext(`
  let renders=0, cleared=0;
  function resetProfileUI(){cleared++;}
  function render(){renders++;}
  function toast(){}
  fb=fake;
  seed();
`,context);
const run = s => vm.runInContext(s,context);
const user = uid => ({uid,email:uid+"@example.test"});
const switchTo = uid => {
  context.next=uid?user(uid):null; auth.currentUser=context.next;
  run("changeProfile(next)");
};
const textState = ()=>run("JSON.stringify(S)");
const deliver=(l, data, cache=false,pending=false)=>l.cb(snapshot(data,cache,pending));
const check=(name, fn)=>{fn();console.log("PASS",name);};
(async()=>{
  check("Startup fails closed",()=>assert.equal(run("dataAvailable()"),false));
  switchTo(null);
  check("Legacy shared browser data is quarantined on the first guest load",()=>{assert.doesNotMatch(textState(),/LEGACY_PRIVATE/);assert.equal(run("hasLegacyGuestBackup()"),true);assert.match(storage.get("orbit-v2"),/LEGACY_PRIVATE/);});
  run("S=JSON.parse(JSON.stringify(testGuest));S.tasks['2026-12-31'][0].steps=[{t:'Guest step',d:true}];save();");
  const guestBackup = storage.get("orbit-guest-v3");
  check("New guest data uses dedicated storage",()=>{assert.match(guestBackup,/GUEST_PRIVATE/);assert.match(storage.get("orbit-v2"),/LEGACY_PRIVATE/);});
  check("Guest reload restores exactly its own data",()=>{run("seed();loadGuest()");assert.deepEqual(JSON.parse(textState()),JSON.parse(guestBackup));assert.equal(run("S.tasks['2026-12-31'][0].steps[0].d"),true);});
  doc.set("users/A",record(state("ALPHA_PRIVATE",10)));
  switchTo("A");
  const a=listeners.at(-1);
  check("No guest content shown while A loads",()=>{assert.equal(run("dataAvailable()"),false);assert.doesNotMatch(textState(),/GUEST_PRIVATE/);});
  deliver(a,doc.get("users/A"),true);
  check("Cache ignored before server authentication",()=>assert.equal(run("dataAvailable()"),false));
  deliver(a,doc.get("users/A"));
  check("A receives only its own record",()=>{assert.equal(run("dataAvailable()"),true);assert.match(textState(),/ALPHA_PRIVATE/);assert.doesNotMatch(textState(),/GUEST_PRIVATE/);});
  run(`S.notes["2026-12-31"]="ALPHA_EDIT"; S.goals=[{id:2,t:"ALPHA_GOAL",p:25,d:false},{id:4,t:"ALPHA_NUMERIC",due:"2027-02-01",p:0,d:false,criteria:{mode:"mixed",items:[{mode:"quantity",source:3,start:"2026-12-31",target:300,unit:"pages"}]}}]; S.habits=[{id:3,n:"ALPHA_HABIT",daily:10,unit:"pages",start:"2026-12-31"}]; S.habQty={"3|2026-12-31":10}; S.tasks["2026-12-31"][0].goalId=2; S.tasks["2026-12-31"][0].steps=[{t:"ALPHA_STEP",d:false}]; push();`);
  assert.ok(await run("pushNow()"));
  check("A edits save only to A",()=>{assert.match(doc.get("users/A").json,/ALPHA_EDIT/);assert.equal(JSON.parse(doc.get("users/A").json).tasks["2026-12-31"][0].goalId,2);assert.match(doc.get("users/A").json,/ALPHA_STEP/);assert.equal(JSON.parse(doc.get("users/A").json).habQty["3|2026-12-31"],10);assert.equal(JSON.parse(doc.get("users/A").json).goals[1].criteria.items[0].target,300);assert.equal(doc.has("users/B"),false);});
  check("Account persistence cannot overwrite guest or the legacy backup",()=>{run("persist()");assert.equal(storage.get("orbit-guest-v3"),guestBackup);assert.match(storage.get("orbit-v2"),/LEGACY_PRIVATE/);assert.equal(run("hasLegacyGuestBackup()"),false);});
  // Capture a scheduled callback and a deferred remote update, then switch identities.
  run(`S.notes["2026-12-31"]="ALPHA_UNSAVED"; push();`);
  const oldTimer=[...timers.values()].at(-1);
  deliver(a,record(state("ALPHA_REMOTE",Date.now()+100)));
  switchTo("B");
  const b=listeners.at(-1);
  check("Switch removes prior state and cancels subscription",()=>{assert.equal(a.closed,true);assert.equal(run("pending"),null);assert.equal(run("dataAvailable()"),false);assert.doesNotMatch(textState(),/ALPHA|GUEST/);});
  oldTimer();
  deliver(a,record(state("ALPHA_LATE",123456)));
  deliver(b,undefined);
  check("New B stays empty; stale A callback cannot write B",()=>{assert.equal(run("dataAvailable()"),true);assert.doesNotMatch(textState(),/ALPHA|GUEST/);assert.equal(doc.has("users/B"),false);});
  run(`S.notes["2026-12-31"]="BETA_PRIVATE"; push();`);
  await run("pushNow()");
  check("B saves independently",()=>{assert.match(doc.get("users/B").json,/BETA_PRIVATE/);assert.doesNotMatch(doc.get("users/B").json,/ALPHA|GUEST/);});
  // Simulate an update that was waiting for the network when the auth identity changes.
  run(`S.notes["2026-12-31"]="BETA_LATE"; push();`);
  holdWrite=true; const late=run("pushNow()");
  switchTo("A"); const a2=listeners.at(-1); deliver(a2,doc.get("users/A"));
  holdWrite=false; releaseWrite(); await late;
  check("In-flight B write rejected after account switch",()=>{assert.match(textState(),/ALPHA_EDIT/);assert.match(textState(),/ALPHA_STEP/);assert.equal(run("S.tasks['2026-12-31'][0].goalId"),2);assert.doesNotMatch(textState(),/BETA/);assert.doesNotMatch(doc.get("users/B").json,/BETA_LATE/);});
  // A server-side concurrent revision blocks overwrite and preserves the local edit.
  run(`S.notes["2026-12-31"]="ALPHA_CONFLICT_LOCAL"; push();`);
  const remote=record(state("ALPHA_NEW_DEVICE",Date.now()+1000));doc.set("users/A",remote);
  deliver(a2,remote);
  assert.equal(await run("pushNow()"),false);
  check("Concurrent edit cannot silently overwrite server",()=>{assert.match(doc.get("users/A").json,/ALPHA_NEW_DEVICE/);assert.match(textState(),/ALPHA_CONFLICT_LOCAL/);assert.match(run("syncMsg"),/Another device/);});
  await run("signOut()");
  check("Failed save prevents silent sign-out data loss",()=>assert.equal(run("user.uid"),"A"));
  await run("signOut(true)");
  check("Explicit discard signs out and restores only guest",()=>{assert.equal(run("user"),null);assert.deepEqual(JSON.parse(textState()),JSON.parse(guestBackup));assert.doesNotMatch(textState(),/ALPHA|BETA|LEGACY/);});
  run('S.notes["2026-12-31"]="GUEST_EDIT";save();');
  const editedGuest = storage.get("orbit-guest-v3");
  switchTo("B");deliver(listeners.at(-1),doc.get("users/B"));
  check("Returning to B restores B exactly",()=>{assert.match(textState(),/BETA_PRIVATE/);assert.doesNotMatch(textState(),/ALPHA|GUEST/);});
  check("All committed writes remain owner-scoped",()=>{assert.equal(jobs.length,2);assert.equal(jobs[0].ref,"users/A");assert.equal(jobs[1].ref,"users/B");});
  await run("signOut()");
  check("Guest's own edits survive repeated account switches",()=>{assert.deepEqual(JSON.parse(textState()),JSON.parse(editedGuest));assert.match(textState(),/GUEST_EDIT/);assert.doesNotMatch(textState(),/ALPHA|BETA|LEGACY/);});
  check("Legacy backup still intact; fresh reload stays separate",()=>{assert.match(storage.get("orbit-v2"),/LEGACY_PRIVATE/);run("seed();loadGuest()");assert.deepEqual(JSON.parse(textState()),JSON.parse(editedGuest));});
  switchTo("A"); const a3=listeners.at(-1);
  deliver(a3,{json:'{"tasks":{"2026-12-31":[{"id":1,"t":"ALPHA_BROKEN","c":"bad"}]},"habits":[],"id":100}',ts:3});
  check("Malformed private cloud record is quarantined for owner-only recovery",()=>{assert.equal(run("dataAvailable()"),false);assert.match(run("cloudRecovery.raw"),/ALPHA_BROKEN/);assert.doesNotMatch(textState(),/ALPHA_BROKEN/);});
  deliver(a3,doc.get("users/A"));
  check("Valid server state clears the quarantined record",()=>assert.equal(run("cloudRecovery"),null));
  a3.err({code:"permission-denied"});
  check("Revoked account access hides private state and disables editing",()=>{assert.equal(run("dataAvailable()"),false);assert.doesNotMatch(textState(),/ALPHA/);assert.match(run("syncMsg"),/revoked/);});
  deliver(a3,record(state("ALPHA_AFTER_REVOKE",123456)));
  check("Late snapshots after revocation cannot restore private data",()=>assert.doesNotMatch(textState(),/ALPHA/));
  switchTo(null);
  switchTo("B"); const deletionListener=listeners.at(-1);
  deliver(deletionListener,doc.get("users/B"));
  run('S.notes["2026-12-31"]="BETA_PENDING_EDIT"; push();');
  const staleDeletionTimer=[...timers.values()].at(-1), savedWrites=jobs.length;
  doc.set("users/B",{deletionState:"pending"});
  deliver(deletionListener,doc.get("users/B"));
  check("Pending server deletion hides private state and cancels editing",()=>{assert.equal(run("deletionState"),"pending");assert.equal(run("dataAvailable()"),false);assert.doesNotMatch(textState(),/BETA/);assert.equal(deletionListener.closed,true);});
  staleDeletionTimer();
  deliver(deletionListener,record(state("BETA_STALE",Date.now())));
  check("Stale listeners and timers cannot resurrect a deleted plan",()=>{assert.equal(jobs.length,savedWrites);assert.doesNotMatch(textState(),/BETA/);});
  const pendingListener=listeners.at(-1);
  doc.set("users/B",{deletionState:"complete"});
  deliver(pendingListener,doc.get("users/B"));
  await Promise.resolve(); await Promise.resolve();
  check("Confirmed server deletion signs out and restores separate guest",()=>{assert.equal(run("user"),null);assert.match(textState(),/GUEST_EDIT/);assert.doesNotMatch(textState(),/BETA|ALPHA/);assert.deepEqual(JSON.parse(storage.get("orbit-guest-v3")),JSON.parse(editedGuest));});
  switchTo("A"); deliver(listeners.at(-1),doc.get("users/A"));
  check("Unrelated user data survives deletion in another profile",()=>assert.match(textState(),/ALPHA_NEW_DEVICE/));
  await run("signOut()");
  const broken = '{"tasks":{"2026-12-31":[{"id":1,"t":"Bad","c":"bad"}]},"habits":[],"id":100}';
  storage.set("orbit-guest-v3",broken);
  run("loadGuest()");
  check("Invalid guest plan quarantined without rendering or overwriting",()=>{assert.equal(run("guestRecovery"),true);assert.equal(storage.get("orbit-guest-v3"),broken);assert.doesNotMatch(textState(),/Bad/);});
  run("persist()");
  check("Edits cannot overwrite invalid local records",()=>assert.equal(storage.get("orbit-guest-v3"),broken));
  check("Legacy plan with no new fields remains valid",()=>{context.raw=JSON.stringify(state("OLD_PLAN"));assert.equal(run("parsePlan(raw).tasks['2026-12-31'][0].t"),"OLD_PLAN");assert.equal(run("Object.hasOwn(parsePlan(raw),'habQty')"),false);});
  check("Numeric habits and mixed goals are bounded and strict",()=>{
    const value=state("TEST");
    value.habits=[{id:3,n:"Reading",daily:10,unit:"pages"}];
    value.habQty={"3|2026-12-31":10};
    value.goals=[{id:4,t:"Book",p:0,d:false,due:"2027-02-01",criteria:{mode:"mixed",items:[{mode:"quantity",source:3,start:"2026-12-31",target:300,unit:"pages"}]}}];
    context.raw=JSON.stringify(value);assert.equal(run("parsePlan(raw).habQty['3|2026-12-31']"),10);
    for(const mutate of [
      v=>v.habits[0].daily=-1,
      v=>v.habits[0].unit="",
      v=>v.habQty["3|2026-12-31"]=Infinity,
      v=>v.habQty["3|2026-12-31"]=1.5,
      v=>v.goals[0].criteria.items[0].target=0,
      v=>v.goals[0].criteria.items[0].unknown="x",
      v=>v.goals[0].criteria.items=[{mode:"mixed",items:[]}],
      v=>v.goals[0].criteria.items=Array(13).fill(v.goals[0].criteria.items[0]),
      v=>v.goals[0].criteria.items[0].start="2028-01-01"
    ]){
      const bad=JSON.parse(JSON.stringify(value));mutate(bad);context.raw=JSON.stringify(bad);
      assert.throws(()=>run("parsePlan(raw)"));
    }
  });
  check("New task fields remain strictly validated",()=>{
    const checkExtras=(extras,ok)=>{
      const value=state("TEST");Object.assign(value.tasks["2026-12-31"][0],extras);context.raw=JSON.stringify(value);
      if(ok)assert.doesNotThrow(()=>run("parsePlan(raw)"));else assert.throws(()=>run("parsePlan(raw)"));
    };
    checkExtras({steps:[{t:"Review",d:false}],goalId:2},true);
    checkExtras({steps:Array(21).fill({t:"Item",d:false})},false);
    checkExtras({steps:[{t:"",d:false}]},false);
    checkExtras({steps:[{t:"Item",d:"yes"}]},false);
    checkExtras({steps:[{t:"Item",d:false,html:"<script>"}]},false);
    checkExtras({goalId:"2"},false);
  });
  // Simulate both orders of Firebase popup completion and server listener delivery.
  storage.set("orbit-guest-v3",editedGuest);run("loadGuest()");
  const guestBefore=storage.get("orbit-guest-v3");
  fake.Au.GoogleAuthProvider=class {setCustomParameters(){}};
  fake.Au.getAdditionalUserInfo=result=>({isNewUser:result.isNew});
  async function popup(uid,isNew,{snapshotFirst=true,cacheOnly=false,authFirst=true}={}){
    fake.Au.signInWithPopup=async()=>{
      context.next=user(uid);auth.currentUser=context.next;
      if(authFirst){run("changeProfile(next)");if(snapshotFirst)deliver(listeners.at(-1),doc.get("users/"+uid),cacheOnly);}
      return {user:context.next,isNew};
    };
    await run("signIn(true)");
    if(!snapshotFirst&&!cacheOnly)deliver(listeners.at(-1),doc.get("users/"+uid));
  }
  let writes=jobs.length;
  await popup("NEW",true);
  check("First registration waits for explicit choice; guest data is not displayed or written",()=>{
    assert.equal(run("guestTransferOffered()"),true);assert.equal(run("dataAvailable()"),false);
    assert.doesNotMatch(textState(),/GUEST_EDIT/);assert.equal(jobs.length,writes);
  });
  await run("chooseGuestTransfer(true)");
  check("Explicit first-registration copy creates only selected UID and retains original guest",()=>{
    assert.equal(jobs.length,writes+1);assert.equal(jobs.at(-1).ref,"users/NEW");
    assert.match(doc.get("users/NEW").json,/GUEST_EDIT/);assert.equal(storage.get("orbit-guest-v3"),guestBefore);
    assert.equal(run("dataAvailable()"),true);assert.equal(run("guestTransferOffered()"),false);
  });
  await run("signOut()");assert.equal(storage.get("orbit-guest-v3"),guestBefore);
  writes=jobs.length;
  await popup("NEW",false);
  check("Re-entry loads existing account, never reoffers or merges guest",()=>{assert.equal(run("guestTransferOffered()"),false);assert.equal(run("dataAvailable()"),true);assert.equal(jobs.length,writes);});
  await run("signOut()");
  await popup("OLD_NO_PLAN",false,{snapshotFirst:false});
  check("Existing Google identity with absent plan never receives an import offer",()=>{assert.equal(run("guestTransferOffered()"),false);assert.equal(run("dataAvailable()"),true);assert.equal(doc.has("users/OLD_NO_PLAN"),false);});
  await run("signOut()");
  await popup("EMPTY_CHOICE",true,{snapshotFirst:false,authFirst:false});
  check("Popup result first and listener later still offers choice",()=>assert.equal(run("guestTransferOffered()"),true));
  await run("chooseGuestTransfer(false)");
  check("Start from scratch stays empty and makes no guest upload",()=>{assert.equal(run("dataAvailable()"),true);assert.doesNotMatch(textState(),/GUEST_EDIT/);assert.equal(doc.has("users/EMPTY_CHOICE"),false);assert.equal(storage.get("orbit-guest-v3"),guestBefore);});
  await run("signOut()");
  await popup("CACHE",true,{cacheOnly:true});
  check("Cached absence never permits a copy",()=>{assert.equal(run("guestTransferOffered()"),false);assert.equal(run("dataAvailable()"),false);});
  deliver(listeners.at(-1),undefined);
  assert.equal(run("guestTransferOffered()"),true);
  failWrite=true;await run("chooseGuestTransfer(true)");failWrite=false;
  check("Failed copy can retry without changing guest or uploading twice",()=>{assert.equal(run("guestTransferOffered()"),true);assert.equal(doc.has("users/CACHE"),false);assert.equal(storage.get("orbit-guest-v3"),guestBefore);});
  await run("chooseGuestTransfer(true)");assert.match(doc.get("users/CACHE").json,/GUEST_EDIT/);
  await run("signOut()");
  await popup("RACE",true);
  const concurrent=record(state("OTHER_DEVICE",Date.now()));doc.set("users/RACE",concurrent);
  await run("chooseGuestTransfer(true)");deliver(listeners.at(-1),concurrent);
  check("Concurrent account plan cannot be overwritten",()=>{assert.equal(doc.get("users/RACE"),concurrent);assert.match(textState(),/OTHER_DEVICE/);assert.doesNotMatch(textState(),/GUEST_EDIT/);});
  await run("signOut()");
  await popup("STALE",true);
  holdWrite=true;const copying=run("chooseGuestTransfer(true)");await Promise.resolve();
  switchTo("OTHER");deliver(listeners.at(-1),undefined);
  holdWrite=false;releaseWrite();await copying;
  check("Account switch cancels in-flight guest copy",()=>{assert.equal(doc.has("users/STALE"),false);assert.equal(doc.has("users/OTHER"),false);assert.doesNotMatch(textState(),/GUEST_EDIT/);});
  await run("signOut()");
  storage.set("orbit-guest-v3",JSON.stringify({tasks:{},habits:[],hab:{},id:100}));run("loadGuest()");
  await popup("EMPTY_GUEST",true);
  check("Empty guest has no import offer",()=>{assert.equal(run("guestTransferOffered()"),false);assert.equal(run("dataAvailable()"),true);});
  await run("signOut()");
  storage.set("orbit-guest-v3",broken);run("loadGuest()");
  await popup("BROKEN_GUEST",true);
  check("Quarantined guest and old shared backup are never copied",()=>{assert.equal(run("guestTransferOffered()"),false);assert.equal(doc.has("users/BROKEN_GUEST"),false);assert.equal(storage.get("orbit-guest-v3"),broken);});
})().catch(e=>{console.error(e);process.exitCode=1;});
