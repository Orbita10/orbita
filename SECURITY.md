# Orbita security hardening — review candidate
Base: `96a90bffad7aedd54d7b71a783ebf78e97edcaa7` (current published main when work began).

This is a local release candidate, not a certification or a claim that production is fully defended. It does not change the Firebase project, GitHub Pages, or the Android beta by itself.

## Changes
- One shared, strict validator for guest storage, imported backup JSON and cloud snapshots. Validates data shape, dates, fields, scalar types, IDs, file size and bounded collection sizes. Unexpected markup-bearing values never reach the DOM. Intentional user text remains intact and escaped.
- Invalid records are not overwritten. The guest's original stays in the browser and can be downloaded in Settings, and an invalid server snapshot is downloadable only in its authenticated owning profile. Sign-out or revoked access clears private in-memory state and invalidates late callbacks. Backups are not encrypted; the UI now warns about that.
- Verified Google-provider ownership enforced by Firestore Rules. Other UIDs, anonymous/unverified identities, alternate providers, collection listing, arbitrary paths and client deletion are denied. The server bounds signed integer revisions to request time plus five minutes and prevents stale overwrites; a legacy future revision can be recovered. Client-side import timestamps are not trusted as revision authority.
- CSP disallows injected inline scripts, arbitrary script origins, embedding arbitrary frames, plugin objects and base-tag overrides. The necessary Firebase/Google origins and inline CSS for existing theme/graph UI remain permitted. The Firebase module version remains pinned. Real Google popup flow is a required production canary.
- A versioned service worker installs a consistent cache from the network; only explicitly listed same-origin app files are cached. A sparse ancient habit record no longer forces a scan of centuries.
- Read-only-permission GitHub Actions regression job, with a pinned checkout action. It runs the deterministic client and appearance checks on pull requests and main; branch protection must be enabled separately to require it.
- Optional Firebase Hosting build from an explicit 28-file allowlist (including font licenses). Hosting configuration supplies restrictive CSP (including `frame-ancestors 'none'`), frame denial, MIME-sniffing prevention, referrer policy, disabled unused device features, popup-compatible opener policy, HSTS and revalidation. These HTTP headers do **not** get applied by GitHub Pages.

## Verify locally
Use a supported, audited Firebase CLI and Java 25+ for Firebase CLI 16 emulators; the Firebase test dependencies are development-only, never shipped in the website. Do not point emulator tests at production.

```sh
node tools/auth-isolation.cjs
node tools/theme-prefs.cjs
node tools/i18n.cjs
node tools/planet.cjs
python -m pip install playwright
python -m playwright install chromium
python tools/security-browser.py
node tools/build-hosting.cjs
python tools/security-offline.py
# Optional: supply a folder containing firebase-web-app.js, firebase-web-auth.js,
# and firebase-web-firestore.js fetched from official gstatic Firebase 13.5.1 CDN.
FIREBASE_WEB_SDK=/path/to/sdk python tools/security-sdk-csp.py

# Use a disposable development dependency installation; do not ship node_modules.
# First audit the selected Firebase CLI/dependencies.
firebase emulators:exec --only auth,firestore --project demo-orbit "node tools/firestore-rules.cjs && node tools/firebase-auth-integration.cjs"
firebase emulators:exec --only hosting --project demo-orbit "curl -fsSI http://127.0.0.1:5000/"
```

## Release gates (do not bypass)
1. Review the commit diff against the current main. If main has advanced, rebase/merge carefully and repeat tests. Do not force push.
2. Review the current Firebase authentication provider and active rules; export or preserve the old rules for rollback. Confirm there are no non-Google account types intentionally supported. These rules are compatible with existing valid JSON snapshots; no data migration or destructive operation is required.
3. Deploy the tested frontend and Firestore rules only after approval. The code works with the prior rules during the rollout, but server-enforced changes require the separately approved rules deployment. Verify real Google popup, two disposable profiles and account switching using the deployed version. Never use real private user records for negative tests.
4. Test the Firebase Hosting preview domain before any hosting/domain migration (especially Google OAuth authorized domain and redirect origins). To use the HTTP security headers, run the explicit build and deploy Hosting separately after approval.
5. Check production version and rule deployment. Roll back the frontend if real login or basic flows break, and review rule rollback without widening access.

## Remaining risk and follow-up
- Firestore still stores a JSON string in an owner-only document. Rules cannot parse arbitrary JSON; the client validates contents. A normalized schema or trusted server is required before claiming field-by-field server validation.
- Guest plans and downloaded backups are not encrypted at rest. The older shared browser backup may contain private records from earlier releases; keep it quarantined and remove it only after the owner explicitly exports or approves removal.
- Strict guest validation may reject an old malformed or unsupported backup; the original is preserved for recovery. Review compatibility with historical exported data before release.
- Firebase App Check remains unconfigured here. Register the web app/domain in the real Firebase project, integrate the correct provider, observe traffic, then enforce after confirming legitimate users. Avoid turning enforcement on blindly. App Check is not a replacement for authorization/rate limiting.
- Firestore documents have access/size controls, but a malicious authenticated owner can still generate many requests. Use App Check, quotas, usage/billing monitoring and a trusted API for stronger rate limits. No guarantee against DDoS or zero-day exploits.
- Google Firebase client configuration is public by design; restrict API key usage to required APIs/origins where compatible, inspect OAuth domains, enable 2FA and least-privilege access for administrators and protect the GitHub release branch. Never commit a service-account private key or OAuth client secret.
- GitHub Pages cannot be configured via this repo to return the hosting headers above; use the separately staged Firebase Hosting configuration or another controlled hosting layer.
- Legal policy/draft integration, account deletion/retention, private reporting contact, actual Firebase Console settings, production App Check and native Android OAuth remain separate release decisions. Do not publish unsupported legal promises.
