# Orbita

Orbita is a daily planner with tasks, recurring schedules, habits, sleep, water, mood, notes, goals and progress reports. The web app runs without a build step.

## Hosting

1. Extract Orbita-hosting.zip. Publish the contents so index.html sits at the top of the directory you serve. Keep the assets folder and the other files next to it.
2. Use a static HTTPS host that serves JavaScript, CSS, images, web fonts and web manifests with their standard MIME types. Relative URLs support hosting at either a domain root or a subdirectory.
3. Visit the hosted URL online once to cache the app. The browser can then reopen the same URL offline. When publishing an update, increment the version suffix of cacheKey in sw.js. Close older open tabs before testing the update.

Opening index.html directly also works for a quick preview. Installation and offline caching need HTTPS or localhost. No production site was published.

## Existing users

Data belongs to the current browser and site address. To bring records from the original HTML file, open it in the same browser where you used it. Choose **Settings → Export backup**. In the new app use **Settings → Import backup**, select the JSON and verify the summary before restoring. Restoring replaces the current records. Keep a separate copy of the export.

The app uses a dedicated orbit-guest-v3 storage key. The historical orbit-v2 key is preserved separately as an explicit downloadable backup (Settings → Previous local backup), because older versions could contain account records in that key. The new guest starts clean once, and then keeps its own local data across sign-in, sign-out, switching accounts and reloading. **Clear examples** removes unused examples while keeping edits and recorded progress. **Keep** makes the examples regular items.

## Daily use

- Add a task with **N**. Choose a date, category, optional time and repeat schedule. The quick entry below the list adds an untimed task.
- Use the arrows to change days and **T** to return to today. Search with **Ctrl+K** or **⌘K**.
- Select a time on the timeline to create a scheduled task. Use a task’s menu to move it, duplicate it or end a recurring series.
- The progress ring counts each scheduled habit and task once. Wellness entries are tracked separately. Use the check-in settings to change sleep and water targets.
- Planner offers Calendar and Week views. Any existing backlog appears in Week until the last task is moved or removed. Drag tasks or use the move buttons to reschedule them.
- The progress card shows a theme-aware black hole with gently flowing rings. A brief entrance moves it into the card on the first Today view; input skips the entrance, and reduced-motion preferences disable both animations. The visual is decorative and has no manual controls.
- Use the circular dots in Habits to record a day and in Sleep to select a night. For goal deadlines, click Target date and use the month heading to jump between years. Arrow keys move by day or week, Page Up and Page Down change the month, and Enter selects a date.

## Data and accounts

Browser storage is the default. Backups are plain JSON and may contain private notes and wellness records. Keep them private. Clearing site storage removes local records. The browser does not automatically transfer them between devices.

The Profile tab supports Google sign-in once Firebase is configured. The active guest uses `orbit-guest-v3`; the legacy `orbit-v2` is never automatically loaded. A guest always returns to its own last saved records, rather than being reset on sign-out. Signed-in records remain in memory and are stored in Firestore at `users/{uid}`. Authentication persists only for the current browser session. Guest records are never imported or merged automatically. On a first Google registration, a user with a local guest plan can explicitly select Copy my plan or Start from scratch. The popup must confirm a new Firebase user and a server snapshot must confirm no existing plan; a create-only transaction prevents overwriting any existing record. Original guest data stays local. Existing accounts never receive this prompt. A signed-in profile waits for a server-confirmed snapshot before displaying records or accepting edits; it does not use a persistent Firestore cache. Leaving with unsaved edits warns the user; sign-out waits for saving or requires explicit discard. An account can export a backup if a sync error occurs. Concurrent changes are detected by an optimistic transaction rather than silently overwritten. The snapshot model does not implement item-level merge; resolve conflicts by exporting a backup, reloading the latest cloud state, and reviewing what to restore.

### Firebase setup and verified project
1. The existing Firebase project `orbit-f608c` and web app Orbita are configured in `config.js` with the public Web SDK identifiers (no private key).
2. Verified in Firebase Console: Google is enabled and `orbita10.github.io` is already an authorized domain. No authentication settings were changed.
3. Verified existing Firestore database has owner-only rules; its production Rules Playground denied anonymous and other-user reads and allowed the matching owner UID. No actual user documents were accessed and no production rules were changed. The proposed stricter `firestore.rules` additionally limits document shape and size, denies listing/deletion, and enforces increasing versions. Deploy only after confirming compatibility with any older Orbita clients sharing this project.
4. Test permissions with Firebase's Firestore emulator/Rules Playground before production. Validate denied reads/writes for unauthenticated visitors and a different authenticated UID. Then verify real Google sign-in and sign-out with two disposable accounts, including concurrent saves, reload and a disconnected network.
5. The configured preview initializes the real Firebase Web SDK and enables the sign-in button. Do not publish to GitHub before owner approval. Real Google OAuth on the authorized published domain and a separate disposable live Google account still require a final check.
   
See https://firebase.google.com/docs/auth/web/google-signin and https://firebase.google.com/docs/firestore/security/rules-conditions. Run `node tools/auth-isolation.cjs` for deterministic client-side tests. For a local backend verification with Java 25 (Firebase CLI 16), install the development-only dependencies `firebase`, `@firebase/rules-unit-testing`, `firebase-tools@16.0.1` and run `firebase emulators:exec --only auth,firestore --project demo-orbit "node tools/firestore-rules.cjs && node tools/firebase-auth-integration.cjs"`. The latter creates two isolated local Google-provider identities with mock ID tokens; it must never contact production. The security review candidate expands coverage to 26 client isolation checks, 26 Firestore rule checks, a two-user SDK integration, and browser, CSP, and offline checks. See SECURITY.md. Real Google OAuth and deployed production rules still require verification after configuring the actual project.

## Maintenance

- index.html loads the static assets. theme.js applies the saved color preference.
- planner.js builds the daily plan and navigation. actions.js manages dialogs, search, backups and check-ins.
- app.js contains shared state, date logic, planner boards, habits, sleep, insights and goals. sync.js contains optional Firebase code.
- base.css and orbit.css hold shared components and responsive styles.
- assets contains the original Orbita mark drawn for this edition, its rendered app icons, locally hosted fonts and Manrope with its license.

For future design work, keep PRODUCT.md, DESIGN.md, .impeccable/design.json and .impeccable/surfaces/ in the development workspace. The hosting ZIP contains runtime files only.
## Local verification

With Node.js available, run `node tools/preview.cjs` from the project root and open [Orbita](http://127.0.0.1:4187/). For the optional browser checks, install `playwright-core@1.55.0` in a development environment with Edge installed and run `node tools/smoke.cjs` while the preview is running. The tests use an isolated browser profile and save screen captures to test-results.

## Security review candidate

See [SECURITY.md](SECURITY.md) for the tested hardening, optional allowlisted Hosting build, rollout gates and remaining production risks. Keep the demo emulator separate from real user data.

## Privacy controls on Spark
The website adds factual privacy information, personal data export and a separate confirmed cloud-plan clear. Server account deletion and App Check remain disabled by default: activating them requires deployment/registration, tested configuration and owner approval. No backend or billing changes are included in this web-only update.

### Planner update: checklist and linked-goal compatibility

The web planner now supports local natural-language task entry (EN/RU/UZ), weekly
task resizing and time-conflict warnings, optional task checklists, and linked
goal progress. Existing tasks without the optional fields remain valid and do
not require a database migration. The existing guest key and Firestore
`users/{uid}` document envelope (`json`, `ts`) are unchanged. Production auth,
rules, age notice, support and billing settings are unchanged.

New task fields: optional `steps` (at most 20 objects with a nonblank
`t` of at most 140 characters and boolean `d`) and optional numeric `goalId`
on concrete tasks only. Recurrence templates may hold unchecked steps; linked
goals are specific to concrete occurrences. Backups use the same validator.
Older strict clients reject these extended records; stale cloud writes cannot
replace a newer revision. Reload the current website (close older cached tabs
if necessary). Do **not** enable cloud sync on Android 1.1.0 preview until its
native and bundled validators accept these optional fields and equivalent
account-isolation and migration tests pass.

Local verification: `node tools/smart-entry.cjs`,
`node tools/auth-isolation.cjs`, and
`CHROMIUM=/path/to/chromium python tools/release-planner-browser.py`
(Playwright installed). Browser coverage uses synthetic guest data only.

### Goals 2.1: measurable goals and numeric habits

Goals may use manual progress or explicit, independently measured conditions:
selected task IDs, daily habit completions, repeating-task completions,
numeric habit totals, and manually updated numeric targets. Multiple conditions
are averaged with each capped at 100%; completion requires every condition.
Existing linked goals remain usable; editing converts to explicit criteria.
The goal editor keeps its actions separate from its scrollable fields.

The local profile key, cloud document envelope, authentication, rules and billing
are unchanged. Optional goal `criteria`, habit `daily`/`unit`, and `habQty`
ledger are validated in backup, guest and cloud readers; no empty quantity map is
added to old plans. Old web clients cannot read plans using the new fields:
close old tabs and reopen the current version. Android preview cloud stays
disabled until its validators and bundled UI support the new schema.
No real user records are migrated by deployment.

Verify with `node tools/auth-isolation.cjs` and
`CHROMIUM=/path/to/chromium python tools/release-goals-browser.py`.
The browser test uses synthetic legacy guest data on an isolated origin.
