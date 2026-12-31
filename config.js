// Public Firebase Web App config. Security is enforced by Firebase Authentication
// and owner-only Firestore rules; this is not a service account or private key.
window.FB_CONFIG = {
  apiKey: "AIzaSyCcanMY2u-IicLJ5qqtCB0OhB5b3ATiYGA",
  authDomain: "orbit-f608c.firebaseapp.com",
  projectId: "orbit-f608c",
  messagingSenderId: "67421746237",
  appId: "1:67421746237:web:652170946d7c4880aaa654",
};

// Public settings only. Leave disabled until the owner has registered the app,
// tested the new rules/functions and approved rollout. Never store debug tokens here.
window.ORBITA_APP_CHECK_SITE_KEY = "";
window.ORBITA_ACCOUNT_DELETION_ENABLED = false;

// Public beta: the age screen is a self-reported category, not verified consent.
// Manual requests go to the dedicated support inbox; automated account deletion is disabled.
// The guest planner never depends on these settings.
window.ORBITA_CLOUD_AGE_NOTICE_ENABLED = true;
window.ORBITA_MANUAL_SUPPORT_ENABLED = true;
window.ORBITA_SUPPORT_EMAIL = "orbita10.support@gmail.com";
