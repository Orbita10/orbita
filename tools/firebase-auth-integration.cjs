// Genuine Firebase SDK + local emulated Google identity provider. Never contacts production.
const assert = require("node:assert/strict");
const {initializeApp,deleteApp} = require("firebase/app");
const {getAuth,connectAuthEmulator,signInWithCredential,GoogleAuthProvider,signOut}=require("firebase/auth");
const {initializeFirestore,memoryLocalCache,connectFirestoreEmulator,doc,getDocFromServer,setDoc,terminate}=require("firebase/firestore");
if (!process.env.FIREBASE_AUTH_EMULATOR_HOST || !process.env.FIRESTORE_EMULATOR_HOST) {
  throw Error("Start Auth and Firestore emulators; production is forbidden for this test.");
}
const app = initializeApp({apiKey:"demo-only",projectId:"demo-orbit",authDomain:"demo-orbit.firebaseapp.com"});
const auth = getAuth(app);
connectAuthEmulator(auth,"http://"+process.env.FIREBASE_AUTH_EMULATOR_HOST,{disableWarnings:true});
const db=initializeFirestore(app,{localCache:memoryLocalCache()});
const [host,port]=process.env.FIRESTORE_EMULATOR_HOST.split(":");
connectFirestoreEmulator(db,host,Number(port));
const login=async (sub,email) => {
  const credential=GoogleAuthProvider.credential(JSON.stringify({sub,email,email_verified:true}));
  return (await signInWithCredential(auth,credential)).user.uid;
};
const record=(title,ts)=>({json:JSON.stringify({tasks:{"2026-12-31":[{id:1,t:title,c:0,d:false}]},habits:[],hab:{},notes:{"2026-12-31":title},id:100,ts}),ts});
async function denied(fn){await assert.rejects(fn,e=>e.code==="permission-denied")}
(async()=>{
  try {
    const a=await login("orbit-test-alpha","alpha@example.test"), aRef=doc(db,"users",a);
    await setDoc(aRef,record("ALPHA PRIVATE",1));
    assert.match((await getDocFromServer(aRef)).data().json,/ALPHA PRIVATE/);
    await signOut(auth);
    assert.equal(auth.currentUser,null);
    await denied(()=>getDocFromServer(aRef));
    const b=await login("orbit-test-beta","beta@example.test"), bRef=doc(db,"users",b);
    assert.notEqual(a,b);
    assert.equal((await getDocFromServer(bRef)).exists(),false);
    await denied(()=>getDocFromServer(aRef));
    await denied(()=>setDoc(aRef,record("OVERWRITE",2)));
    await setDoc(bRef,record("BETA PRIVATE",1));
    assert.match((await getDocFromServer(bRef)).data().json,/BETA PRIVATE/);
    await signOut(auth);
    assert.equal(await login("orbit-test-alpha","alpha@example.test"),a);
    assert.match((await getDocFromServer(aRef)).data().json,/ALPHA PRIVATE/);
    await denied(()=>getDocFromServer(bRef));
    await denied(()=>setDoc(bRef,record("OVERWRITE",2)));
    console.log("PASS: created two local Google identities, signed out/in, restored each dataset, denied all cross-account operations.");
  } finally {
    await signOut(auth);await terminate(db);await deleteApp(app);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
