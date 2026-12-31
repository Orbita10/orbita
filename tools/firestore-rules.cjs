// Run using the Firebase Local Emulator Suite (no live project or real records).
// npm install --no-save firebase @firebase/rules-unit-testing firebase-tools
// npx firebase emulators:exec --only firestore --project demo-orbit "node tools/firestore-rules.cjs"
const fs = require("node:fs");
const path = require("node:path");
const {initializeTestEnvironment, assertSucceeds, assertFails} = require("@firebase/rules-unit-testing");
const {doc, collection, getDoc, getDocs, setDoc, deleteDoc} = require("firebase/firestore");
(async()=>{
  const env = await initializeTestEnvironment({
    projectId:"demo-orbit", firestore:{rules:fs.readFileSync(path.join(__dirname,"../firestore.rules"),"utf8")}
  });
  try {
    const a=env.authenticatedContext("A").firestore(),b=env.authenticatedContext("B").firestore(),guest=env.unauthenticatedContext().firestore();
    const p=(db,uid)=>doc(db,"users",uid), one={json:'{"tasks":{},"id":100,"habits":[]}',ts:1};
    await assertSucceeds(setDoc(p(a,"A"),one));
    await assertSucceeds(getDoc(p(a,"A")));
    await assertFails(getDoc(p(b,"A")));
    await assertFails(setDoc(p(b,"A"),{...one,ts:2}));
    await assertFails(getDoc(p(guest,"A")));
    await assertFails(setDoc(p(guest,"B"),one));
    await assertFails(getDocs(collection(a,"users")));
    await assertFails(deleteDoc(p(a,"A")));
    await assertFails(setDoc(p(a,"A"),{...one,unknown:true,ts:2}));
    await assertFails(setDoc(p(a,"A"),{json:"",ts:2}));
    await assertFails(setDoc(p(a,"A"),one));
    await assertSucceeds(setDoc(p(a,"A"),{...one,ts:2}));
    await assertSucceeds(setDoc(p(b,"B"),one));
    await assertFails(getDoc(p(a,"B")));
    await assertFails(setDoc(doc(a,"other","A"),one));
    console.log("PASS 15 Firestore owner and schema checks");
  } finally { await env.cleanup(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
