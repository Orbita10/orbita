// Google authentication and owner-scoped Firestore snapshots.
// Signed-in data is memory-only; the separate guest key is the only active local dataset.
const FB_CONFIG = window.FB_CONFIG || null;
const CLOUD_AGE_NOTICE_ENABLED = window.ORBITA_CLOUD_AGE_NOTICE_ENABLED === true;
let cloudAgeIneligible = false; // in-memory only, never uploaded or persisted
const APP_CHECK_SITE_KEY = typeof window.ORBITA_APP_CHECK_SITE_KEY === "string" ? window.ORBITA_APP_CHECK_SITE_KEY.trim() : "";
const ACCOUNT_DELETION_ENABLED = window.ORBITA_ACCOUNT_DELETION_ENABLED === true && !!APP_CHECK_SITE_KEY;
let fb = null, user = null, authPhase = FB_CONFIG ? "starting" : "guest",
  profileEpoch = 0, unsub = null, pushT = null, pending = null,
  cloudBase = null, cloudRecovery = null, ready = false, dirty = false, writing = null,
  syncMsg = "", authErr = "", signInBusy = false, deletionBusy = false, deletionState = "";
let guestSignup = null, guestImportBusy = false;
const typing = () => /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName || "");
const isCurrent = (epoch, uid) =>
  epoch === profileEpoch && user?.uid === uid && fb?.auth.currentUser?.uid === uid;
const dataAvailable = () => authPhase === "guest" || (authPhase === "account" && ready);
const statusUpdate = () => {
  const recovery = document.getElementById("guestRecoveryWarning");
  if (recovery) {
    recovery.hidden = !(authPhase === "guest" && guestRecovery);
    recovery.textContent = recovery.hidden ? "" : tr("Guest data needs recovery. Changes are not saved. Open Settings.");
  }
  const el = document.getElementById("accountStatus");
  if (el) el.textContent = accountStatus();
  const nav = document.getElementById("profileStatus");
  if (nav) nav.textContent = accountStatus();
  const retry = document.getElementById("retrySync");
  if (retry) retry.hidden = !user || !syncMsg;
  const warning = document.getElementById("syncWarning");
  if (warning) {
    warning.hidden = !user || !syncMsg;
    warning.textContent = user && syncMsg ? accountStatus() : "";
  }
};
function accountStatus() {
  if (authPhase === "starting") return tr(authErr) || tr("Checking sign-in…");
  if (authPhase === "signing-out") return tr("Signing out…");
  if (deletionBusy) return tr("Processing account deletion…");
  if (!user) return FB_CONFIG && !fb ? tr("Google connection unavailable") : tr("Local guest profile");
  if (syncMsg) return tr(syncMsg);
  if (guestImportBusy) return tr("Copying your guest plan…");
  if (guestTransferOffered()) return tr("Choose how to start your account");
  if (!ready) return tr("Loading your private data…");
  if (dirty || writing) return tr("Saving changes…");
  return tr("Synced");
}
function stopSync() {
  guestSignup = null;
  guestImportBusy = false;
  clearTimeout(pushT);
  pushT = null;
  unsub?.();
  unsub = null;
  pending = null;
  cloudBase = null;
  cloudRecovery = null;
  ready = false;
  dirty = false;
  writing = null;
  syncMsg = "";
}
// Every asynchronous operation captures this epoch. Even callbacks delivered after
// unsubscribe cannot act on another user's state or update their status.
function changeProfile(next) {
  if (authPhase === "account" && next?.uid === user?.uid && next) {
    user = next;
    return;
  }
  const starting = authPhase === "starting";
  // Retain only the one popup attempt that really began in this guest profile.
  const attempt = authPhase === "guest" && signInBusy && next && guestSignup?.epoch === profileEpoch &&
    (!guestSignup.uid || guestSignup.uid === next.uid) ? guestSignup : null;
  if (attempt) attempt.raw = guestPlanForSignup();
  ++profileEpoch;
  stopSync();
  if (attempt?.raw) {
    guestSignup = attempt;
    attempt.uid = next.uid;
    attempt.epoch = profileEpoch;
  }
  deletionBusy = false;
  deletionState = "";
  user = next || null;
  authPhase = user ? "account" : "guest";
  authErr = "";
  resetProfileUI();
  if (user) {
    seed();
    view = "profile";
    render();
    startSync();
  } else {
    loadGuest();
    view = starting ? "today" : "profile";
    render();
  }
}
function readSnapshot(snap) {
  if (!snap.exists()) return { ts: null, state: null };
  const d = snap.data();
  if (["pending", "complete"].includes(d?.deletionState)) return { deletionState: d.deletionState };
  if (!d || typeof d.json !== "string" || !Number.isSafeInteger(d.ts) || d.ts < 0)
    throw new Error("Invalid cloud snapshot");
  const state = parsePlan(d.json, CLOUD_MAX_BYTES);
  state.ts = d.ts;
  return { ts: d.ts, state };
}
function applySnapshot(snapshot) {
  guestSignup = null;
  guestImportBusy = false;
  deletionState = "";
  cloudBase = snapshot.ts;
  cloudRecovery = null;
  if (snapshot.state) S = snapshot.state;
  else seed();
  ready = true;
  pending = null;
  syncMsg = "";
  render();
}
// Never inspect the quarantined old shared browser key, or copy automatically.
function guestPlanForSignup() {
  if (authPhase !== "guest" || user || guestRecovery || guestUnsaved) return null;
  const meaningful = Object.values(S.tasks || {}).some(list => list.length) ||
    ["habits","inbox","rec","goals"].some(k=>S[k]?.length) ||
    ["hab","habQty","notes","mood","sleep","water","refl","sleepT","cfg","skip"].some(k=>Object.keys(S[k]||{}).length) || S.plan;
  if (!meaningful) return null;
  try {
    const raw = JSON.stringify(S);
    parsePlan(raw, CLOUD_MAX_BYTES);
    return raw;
  } catch { return null; }
}
function guestTransferOffered() {
  const a = guestSignup;
  return !!a && a.isNew === true && a.empty && !ready && authPhase === "account" &&
    isCurrent(a.epoch,a.uid);
}
function applyInitialSnapshot(snapshot) {
  const a = guestSignup;
  if (!a || !isCurrent(a.epoch,a.uid) || snapshot.state || snapshot.ts !== null) {
    applySnapshot(snapshot);
    return;
  }
  // The actual server read (not cache) confirmed absence. Wait for popup metadata
  // even if onAuthStateChanged and onSnapshot ran before signInWithPopup resolved.
  a.empty = true;
  if (a.isNew === null) return;
  if (!a.isNew) { applySnapshot(snapshot); return; }
  if (!guestImportBusy) syncMsg = "";
  render();
}
async function chooseGuestTransfer(copy) {
  if (!guestTransferOffered() || guestImportBusy) return;
  const a = guestSignup, {epoch,uid} = a;
  if (!copy) {
    applySnapshot({ts:null,state:null});
    view = "today"; render();
    return;
  }
  guestImportBusy = true;
  syncMsg = "";
  render();
  try {
    const state = parsePlan(a.raw,CLOUD_MAX_BYTES);
    const ts = Date.now();
    state.ts = ts;
    const json = JSON.stringify(state);
    parsePlan(json,CLOUD_MAX_BYTES);
    const ref = fb.F.doc(fb.db,"users",uid);
    await fb.F.runTransaction(fb.db, async tx => {
      if (!isCurrent(epoch,uid) || guestSignup !== a || authPhase !== "account") throw Error("profile-changed");
      const current = await tx.get(ref);
      if (!isCurrent(epoch,uid) || guestSignup !== a || authPhase !== "account") throw Error("profile-changed");
      // Only ever create an absent plan, including when an account has an empty
      // existing snapshot or deletion marker. A retry can never replace it.
      if (current.exists()) throw Error("plan-exists");
      tx.set(ref,{json,ts});
    });
    if (!isCurrent(epoch,uid) || authPhase !== "account") return;
    // The listener may already have delivered the committed or a newer snapshot.
    if (guestSignup === a) applySnapshot({ts,state});
    if (ready) {view = "today";render();toast(tr("Guest plan copied. Your local copy is unchanged."));}
  } catch(e) {
    if (!isCurrent(epoch,uid) || guestSignup !== a) return;
    if (e.message === "plan-exists") {
      guestSignup = null;
      guestImportBusy = false;
      syncMsg = "An existing cloud plan was found. Guest data was not copied.";
      startSync(); render();
    } else {
      syncMsg = "Could not copy the guest plan. Your local copy is unchanged. Try again.";
    }
  } finally {
    if (isCurrent(epoch,uid) && guestSignup === a) {
      guestImportBusy = false;
      render();
    }
  }
}
function guestTransferCard() {
  if (!guestTransferOffered()) return "";
  const disabled = guestImportBusy ? "disabled" : "";
  return `<section class="card guest-transfer" aria-labelledby="guestTransferTitle">
    <h2 id="guestTransferTitle">${tr("Keep your progress?")}</h2>
    <p>${tr("This is your first Google registration in Orbita. You already have a guest plan on this device.")}</p>
    <p><strong>${esc(String(user.email || user.displayName || tr("Orbita user")))}</strong></p>
    <p>${tr("Copy your tasks, goals, habits, notes and wellness records to this private Google account to sync them across devices. Your original guest plan stays on this device.")}</p>
    ${syncMsg || guestImportBusy ? `<p role="status">${esc(accountStatus())}</p>` : ""}
    <div class="profile-actions"><button type="button" class="primary mint-action" data-a="copyGuestPlan" ${disabled}>${tr("Copy my plan")}</button>
      <button type="button" class="chip" data-a="startFresh" ${disabled}>${tr("Start from scratch")}</button></div>
    <p class="mu">${tr("Other Google accounts remain separate. This option never merges into an existing plan.")}</p>
  </section>`;
}
function lockCloudSession() {
  ++profileEpoch;
  stopSync();
  resetProfileUI();
  seed();
  syncMsg = "Cloud access was revoked. Sign in again.";
  render();
}
function applyDeletionMarker(state) {
  if (deletionState === state && !ready && !deletionBusy) return;
  ++profileEpoch;
  stopSync();
  deletionBusy = false;
  deletionState = state;
  resetProfileUI();
  seed();
  authPhase = "account";
  syncMsg = state === "complete" ? "Orbita account deleted." : "Account deletion is pending. Cloud data is locked.";
  render();
  if (state === "complete") {
    void signOut(true).then(() => { if (!user) toast(tr("Orbita account deleted.")); });
  } else startSync();
}
function startSync() {
  const epoch = profileEpoch, uid = user.uid, ref = fb.F.doc(fb.db, "users", uid);
  unsub?.();
  unsub = fb.F.onSnapshot(ref, { includeMetadataChanges: true }, snap => {
    if (!isCurrent(epoch, uid) || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    try {
      const remote = readSnapshot(snap);
      if (remote.deletionState) {
        applyDeletionMarker(remote.deletionState);
        return;
      }
      if (deletionState === "pending") return;
      if (!ready) {
        applyInitialSnapshot(remote);
      } else if (remote.ts !== cloudBase) {
        // Never replace an edited local snapshot. The transaction below detects
        // a concurrent edit, instead of silently overwriting another device.
        if (dirty || writing || typing()) {
          pending = remote;
        } else applySnapshot(remote);
      }
    } catch {
      if (!ready && snap.exists()) { guestSignup = null; guestImportBusy = false; }
      const raw = snap.exists() ? snap.data()?.json : null;
      cloudRecovery = typeof raw === "string" && raw.length <= BACKUP_MAX_BYTES ? { epoch, uid, raw } : null;
      syncMsg = "Cloud data could not be read. No data was overwritten.";
      render();
    }
  }, error => {
    if (!isCurrent(epoch, uid)) return;
    if (error?.code === "permission-denied" || error?.code === "unauthenticated") {
      // An invalid/revoked session must not retain private records or late edits.
      lockCloudSession();
    } else {
      syncMsg = "Cannot access cloud data. Check your connection and permissions.";
      statusUpdate();
    }
  });
}
document.addEventListener("focusout", () => {
  const epoch = profileEpoch;
  if (pending) setTimeout(() => {
    if (epoch === profileEpoch && pending && !dirty && !writing && !typing() && authPhase === "account") {
      if (pending.ts !== cloudBase) applySnapshot(pending);
      else pending = null;
    }
  }, 0);
});
function push() {
  if (!user || !ready || authPhase !== "account") return;
  dirty = true;
  clearTimeout(pushT);
  const epoch = profileEpoch, uid = user.uid;
  pushT = setTimeout(() => { if (isCurrent(epoch, uid)) void pushNow(); }, 700);
  statusUpdate();
}
async function pushNow() {
  clearTimeout(pushT);
  pushT = null;
  if (!user || !ready || !dirty) return true;
  if (writing) {
    await writing;
    return !dirty;
  }
  const epoch = profileEpoch, uid = user.uid;
  if (!isCurrent(epoch, uid)) return false;
  const expected = cloudBase, ref = fb.F.doc(fb.db, "users", uid);
  // Capture the payload before awaiting anything; callbacks must not read S later.
  const now = Date.now();
  const ts = Math.max(now, expected != null && expected < now + MAX_CLOCK_SKEW ? expected + 1 : 0);
  S.ts = ts;
  const json = JSON.stringify(S);
  try { parsePlan(json, CLOUD_MAX_BYTES); }
  catch {
    syncMsg = "The plan is invalid or too large. Export a backup before leaving.";
    statusUpdate();
    return false;
  }
  const operation = (async () => {
    try {
      await fb.F.runTransaction(fb.db, async tx => {
        if (!isCurrent(epoch, uid)) throw new Error("profile-changed");
        const current = await tx.get(ref);
        if (!isCurrent(epoch, uid)) throw new Error("profile-changed");
        if ((current.exists() ? current.data().ts : null) !== expected) throw new Error("sync-conflict");
        tx.set(ref, { json, ts });
      });
      if (!isCurrent(epoch, uid)) return;
      cloudBase = ts;
      dirty = JSON.stringify(S) !== json;
      syncMsg = "";
      if (pending?.ts === expected || pending?.ts === ts) pending = null;
    } catch (e) {
      if (!isCurrent(epoch, uid)) return;
      syncMsg = e.message === "sync-conflict"
        ? "Another device changed your data. Export a backup before reloading."
        : "Changes are not saved to the cloud. Retry or export a backup.";
    }
  })();
  writing = operation;
  statusUpdate();
  await operation;
  if (!isCurrent(epoch, uid)) return false;
  writing = null;
  if (dirty && !syncMsg && authPhase === "account") push();
  else if (!dirty && pending && pending.ts !== cloudBase && authPhase === "account" && !typing()) applySnapshot(pending);
  statusUpdate();
  return !dirty;
}
async function retrySync() {
  if (!user || !fb || deletionBusy || guestImportBusy) return;
  if (deletionState === "unknown") deletionState = "";
  if (!ready) startSync();
  else if (dirty) await pushNow();
  else startSync();
}
async function fbInit() {
  const V = "13.5.1", G = "https://www.gstatic.com/firebasejs/" + V + "/";
  const [A, Au, F] = await Promise.all([
    import(G + "firebase-app.js"), import(G + "firebase-auth.js"), import(G + "firebase-firestore.js")
  ]);
  const app = A.initializeApp(FB_CONFIG);
  if (APP_CHECK_SITE_KEY) {
    const AC = await import(G + "firebase-app-check.js");
    AC.initializeAppCheck(app, { provider: new AC.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  const auth = Au.initializeAuth(app, {
    persistence: Au.browserSessionPersistence,
    popupRedirectResolver: Au.browserPopupRedirectResolver,
  });
  fb = { Au, F, auth, app, db: F.initializeFirestore(app, { localCache: F.memoryLocalCache() }) };
  Au.onAuthStateChanged(auth, changeProfile, () => {
    if (user) lockCloudSession();
    authErr = "Could not verify your sign-in. Reload to try again.";
    statusUpdate();
    render();
  });
}
async function signIn(ageConfirmed = false) {
  if (!fb || user || signInBusy || authPhase !== "guest") return;
  if (CLOUD_AGE_NOTICE_ENABLED && !ageConfirmed) {
    if (cloudAgeIneligible) {
      toast(tr("Cloud sign-in is unavailable for this selection."));
      return;
    }
    openCloudEligibility();
    return;
  }
  authErr = "";
  signInBusy = true;
  const attempt = {epoch:profileEpoch, uid:null, raw:null, isNew:null, empty:false};
  guestSignup = attempt;
  render();
  try {
    const provider = new fb.Au.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await fb.Au.signInWithPopup(fb.auth, provider);
    if (guestSignup === attempt && result.user?.uid === fb.auth.currentUser?.uid &&
        (!attempt.uid || attempt.uid === result.user.uid)) {
      attempt.uid = result.user.uid;
      attempt.isNew = fb.Au.getAdditionalUserInfo(result)?.isNewUser === true;
      if (authPhase === "guest" && profileEpoch === attempt.epoch) changeProfile(result.user);
      if (guestSignup === attempt && attempt.empty) applyInitialSnapshot({ts:null,state:null});
    }
  } catch (e) {
    authErr = e.code === "auth/popup-blocked" ? "Allow pop-ups for Orbita and try again."
      : e.code === "auth/unauthorized-domain" ? "This website is not authorized for Google sign-in."
      : e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request" ? ""
      : "Google sign-in failed. Please try again.";
  } finally {
    signInBusy = false;
    if (guestSignup === attempt) {
      if (authPhase === "guest") guestSignup = null;
      else if (attempt.isNew === null) {
        attempt.isNew = false;
        if (attempt.empty) applyInitialSnapshot({ts:null,state:null});
      }
    }
    render();
  }
}
async function requestAccountDeletion() {
  if (!ACCOUNT_DELETION_ENABLED || !user || !fb || deletionBusy || guestImportBusy || authPhase !== "account") return;
  const uid = user.uid;
  let epoch = profileEpoch, sent = false;
  deletionBusy = true;
  authErr = "";
  render();
  try {
    const provider = new fb.Au.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await fb.Au.reauthenticateWithPopup(fb.auth.currentUser, provider);
    if (!isCurrent(epoch, uid)) return;
    await fb.auth.currentUser.getIdToken(true);
    const Fn = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js");
    if (!isCurrent(epoch, uid)) return;
    const callable = Fn.httpsCallable(Fn.getFunctions(fb.app, "us-central1"), "deleteOrbitaAccount", { timeout: 65000 });
    epoch = ++profileEpoch;
    stopSync();
    deletionState = "unknown";
    resetProfileUI();
    seed();
    render();
    sent = true;
    const result = await callable({ confirm: "DELETE" });
    if (!isCurrent(epoch, uid)) return;
    if (result.data?.state === "complete") {
      applyDeletionMarker("complete");
      return;
    }
    if (result.data?.state !== "pending") throw new Error("Unknown deletion result.");
    applyDeletionMarker("pending");
  } catch {
    if (!isCurrent(epoch, uid)) return;
    if (sent) {
      syncMsg = "Deletion status is unknown. Retry or check the server before editing.";
      deletionState = "unknown";
    } else authErr = "Deletion was not requested. Google reauthentication or the connection failed.";
  } finally {
    if (isCurrent(epoch, uid)) {
      deletionBusy = false;
      render();
    }
  }
}
async function signOut(discard = false) {
  if (!user || !fb || deletionBusy || guestImportBusy || authPhase === "signing-out") return;
  const epoch = profileEpoch, uid = user.uid;
  authPhase = "signing-out";
  clearTimeout(pushT);
  pushT = null;
  resetProfileUI();
  render();
  // If there are pending edits, wait for a confirmed save. Do not discard them
  // on a network error; bring the same account back and allow manual backup.
  if (!discard && (dirty || writing)) {
    let saved = await pushNow();
    if (!saved && isCurrent(epoch, uid) && !syncMsg) saved = await pushNow();
    if (!isCurrent(epoch, uid)) return;
    if (!saved) {
      authPhase = "account";
      syncMsg ||= "Changes are not saved. Retry synchronization or export a backup.";
      render();
      return;
    }
  }
  try {
    await fb.Au.signOut(fb.auth);
    // onAuthStateChanged normally performs the transition; cover the event gap.
    if (epoch === profileEpoch && !fb.auth.currentUser) changeProfile(null);
  } catch {
    if (isCurrent(epoch, uid)) {
      authPhase = "account";
      syncMsg = "Sign-out failed. Try again.";
      render();
    }
  }
}
window.addEventListener("beforeunload", e => {
  if ((user && (dirty || guestImportBusy)) || (authPhase === "guest" && guestUnsaved)) { e.preventDefault(); e.returnValue = ""; }
});
window.addEventListener("online", () => { if (user && dirty && !writing) void pushNow(); });
function openGuest() {
  if (fb || authPhase !== "starting" || !authErr) return;
  changeProfile(null);
}
function acct() {
  const label = user ? String(user.displayName || user.email || tr("Profile")) : tr("Profile");
  return `<button class="nv profile-nav ${view === "profile" ? "on" : ""}" data-a="v" data-v="profile" ${view === "profile" ? 'aria-current="page"' : ""}>${UI}<span class="profile-desktop-label">${esc(label)}<small id="profileStatus">${esc(accountStatus())}</small></span><span class="profile-mobile-label">${tr("Profile")}</span></button>`;
}
function vProfile() {
  const details = user ? `<div class="profile-identity"><span class="profile-avatar">${UI}</span><div><h2>${esc(String(user.displayName || tr("Orbita user")))}</h2><p>${esc(String(user.email || ""))}</p></div></div>` : "";
  const google = `<button class="primary google-login" data-a="gi" ${!fb || signInBusy || authPhase !== "guest" ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.2 3-7.3z"/><path fill="#34a853" d="M12 22c2.7 0 5-1 6.6-2.5l-3.2-2.5c-.9.6-2 .9-3.4.9a5.9 5.9 0 0 1-5.5-4H3.2v2.6A10 10 0 0 0 12 22z"/><path fill="#fbbc05" d="M6.5 13.9a6 6 0 0 1 0-3.8V7.5H3.2a10 10 0 0 0 0 9z"/><path fill="#ea4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.5 9.5 0 0 0 12 2a10 10 0 0 0-8.8 5.5l3.3 2.6A5.9 5.9 0 0 1 12 6.1z"/></svg>${tr("Sign in with Google")}</button>`;
  const body = user ? `${details}<div class="profile-actions"><button class="chip" id="retrySync" data-a="retry" ${syncMsg ? "" : "hidden"}>${tr("Retry sync")}</button>${ready && dirty && authPhase === 'account' ? ("<button class=\"chip\" data-a=\"ex\">"+tr("Export backup")+"</button>") + (syncMsg ? ("<button class=\"chip danger\" data-a=\"discardSignOut\">"+tr("Sign out without saving")+"</button>") : '') : ""}<button class="chip" data-a="so" ${authPhase === "signing-out" || deletionBusy || guestImportBusy ? "disabled" : ""}>${LO}${tr("Sign out")}</button></div>` :
    `<h2>${tr("Connect your Google account")}</h2><p>${tr("Sign in to sync your private plan across devices. On first registration you can choose to copy your existing guest plan.")}</p>${google}${!FB_CONFIG ? ("<p class=\"mu\">"+tr("Google sign-in is not configured yet. You can keep using Orbita locally.")+"</p>") : !fb && authErr ? ("<button class=\"chip\" data-a=\"guestLocal\">"+tr("Continue with local guest data")+"</button>") : ""}`;
  return `<header class="hd"><h1>${tr("Profile")}</h1></header><div class="settings">${guestTransferCard()}<section class="card profile-card">${body}${cloudRecovery && isCurrent(cloudRecovery.epoch, cloudRecovery.uid) ? `<p>${tr("The original cloud record is intact. Download a copy before attempting recovery.")}</p><button class="chip" data-a="recoverCloud">${tr("Download original cloud data")}</button>` : ""}${legalLinks()}${orbitaSupportEmail() ? supportAction() : ""}<p id="accountStatus" role="status">${esc(accountStatus())}</p>${user && ACCOUNT_DELETION_ENABLED ? accountDeletionAction() : ""}${authErr ? `<p role="alert">${esc(tr(authErr))}</p>` : ""}</section>
  ${languagePicker()}${dataAvailable() ? ("<section class=\"card\"><h2>"+tr("Data &amp; privacy")+"</h2><p>"+tr("Each Google account keeps its own data. On first registration you may copy your guest plan by choice. Switching accounts never merges or resets either plan. Backups are available in Settings.")+"</p><button class=\"chip\" data-a=\"v\" data-v=\"theme\">"+tr("Open Settings")+"</button></section>") : ""}</div>`;
}
