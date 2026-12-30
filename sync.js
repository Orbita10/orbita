const FB_CONFIG = window.FB_CONFIG || null;
let fb = null,
  user = null,
  unsub = null,
  pushT = null,
  pend = null,
  syncMsg = "",
  authErr = "";
const typing = () => {
  const a = document.activeElement;
  return a && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName);
};
function apply(d) {
  S = validate(JSON.parse(d.json));
  S.ts = d.ts;
  persist();
  render();
}
document.addEventListener("focusout", () => {
  if (pend)
    setTimeout(() => {
      const d = pend;
      pend = null;
      if (d && d.ts > S.ts) apply(d);
    }, 0);
});
function mergeS(a, b) {
  const o = JSON.parse(JSON.stringify(a));
  o.tasks = o.tasks || {};
  o.habits = o.habits || [];
  o.hab = o.hab || {};
  o.id = Math.max(o.id || 100, b.id || 100);
  Object.keys(b.tasks || {}).forEach((k) => {
    const x = o.tasks[k] || [],
      y = b.tasks[k];
    if (y.length > x.length) o.tasks[k] = y;
  });
  const m = {};
  (b.habits || []).forEach((h) => {
    let x = o.habits.find((z) => z.n == h.n);
    if (!x) {
      x = { id: o.id++, n: h.n };
      o.habits.push(x);
    }
    m[h.id] = x.id;
  });
  Object.keys(b.hab || {}).forEach((k) => {
    const [i, d] = k.split("|");
    if (m[i] != null) o.hab[m[i] + "|" + d] = 1;
  });
  ["sleep", "notes", "mood", "refl", "water", "sleepT"].forEach((f) => {
    o[f] = { ...(b[f] || {}), ...(o[f] || {}) };
  });
  o.cfg = { ...(b.cfg || {}), ...(o.cfg || {}) };
  ["goals", "inbox"].forEach((f) => {
    const x = (o[f] = o[f] || []);
    (b[f] || []).forEach((g) => {
      if (!x.some((z) => z.t == g.t)) x.push({ ...g, id: o.id++ });
    });
  });
  if (b.plan && !o.plan) o.plan = b.plan;
  return o;
}
function push() {
  if (!user) return;
  clearTimeout(pushT);
  pushT = setTimeout(pushNow, 700);
}
async function pushNow() {
  pushT = null;
  if (!user || !fb) return;
  try {
    await fb.F.setDoc(fb.F.doc(fb.db, "users", user.uid), { json: JSON.stringify(S), ts: S.ts });
    syncMsg = "";
  } catch (e) {
    syncMsg = "err";
  }
  side();
}
function stopSync() {
  if (unsub) {
    unsub();
    unsub = null;
  }
}
function startSync() {
  stopSync();
  const uid = user.uid,
    mk = "orbit-m-" + uid;
  unsub = fb.F.onSnapshot(
    fb.F.doc(fb.db, "users", uid),
    (snap) => {
      let fm = null;
      try {
        fm = localStorage.getItem(mk);
      } catch (e) {}
      const done = () => {
        try {
          localStorage.setItem(mk, "1");
        } catch (e) {}
      };
      if (!snap.exists()) {
        S.ts = Date.now();
        persist();
        pushNow();
        done();
        return;
      }
      const d = snap.data();
      if (!fm) {
        S = mergeS(validate(JSON.parse(d.json)), S);
        S.ts = Date.now();
        persist();
        render();
        pushNow();
        done();
        return;
      }
      if (d.ts > S.ts) {
        const x = { json: d.json, ts: d.ts };
        typing() ? (pend = x) : apply(x);
      } else if (d.ts < S.ts && !pushT) push();
      syncMsg = "";
      side();
    },
    (e) => {
      syncMsg = "err";
      side();
    },
  );
}
async function fbInit() {
  const V = "10.12.2",
    G = "https://www.gstatic.com/firebasejs/" + V + "/",
    [A, Au, F] = await Promise.all([
      import(G + "firebase-app.js"),
      import(G + "firebase-auth.js"),
      import(G + "firebase-firestore.js"),
    ]);
  const app = A.initializeApp(FB_CONFIG),
    auth = Au.getAuth(app);
  fb = { Au, F, auth, db: F.getFirestore(app) };
  Au.getRedirectResult(auth).catch((e) => {
    authErr = e.code;
    side();
  });
  Au.onAuthStateChanged(auth, (u) => {
    user = u;
    if (u) {
      authErr = "";
      startSync();
    } else stopSync();
    side();
  });
}
async function signIn() {
  authErr = "";
  try {
    await fb.Au.signInWithPopup(fb.auth, new fb.Au.GoogleAuthProvider());
  } catch (e) {
    if (e.code == "auth/popup-blocked" || e.code == "auth/operation-not-supported-in-this-environment")
      fb.Au.signInWithRedirect(fb.auth, new fb.Au.GoogleAuthProvider());
    else if (e.code != "auth/popup-closed-by-user" && e.code != "auth/cancelled-popup-request") {
      authErr = e.code;
      side();
    }
  }
}
function acct() {
  if (!fb) return "";
  if (!user)
    return `<button class="nv" data-a="gi"><span>${UI}</span>Sign in with Google</button>${authErr ? `<div class="mu" style="font-size:11px;padding:0 12px">${esc(authErr)}</div>` : ""}`;
  return `<div class="acct">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : '<span class="av"></span>'}<div><b>${esc(user.displayName || user.email || "You")}</b><small>${syncMsg ? "Sync problem" : "Synced"}</small></div><button data-a="so" title="Sign out" aria-label="Sign out">${LO}</button></div>`;
}
