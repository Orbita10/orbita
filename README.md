# Orbit

Orbit is a daily planner with tasks, recurring schedules, habits, sleep, water, mood, notes, goals and progress reports. The web app runs without a build step.

## Hosting

1. Extract Orbit-hosting.zip. Publish the contents so index.html sits at the top of the directory you serve. Keep the assets folder and the other files next to it.
2. Use a static HTTPS host that serves JavaScript, CSS, images, web fonts and web manifests with their standard MIME types. Relative URLs support hosting at either a domain root or a subdirectory.
3. Visit the hosted URL online once to cache the app. The browser can then reopen the same URL offline. When publishing an update, increment the version suffix of cacheKey in sw.js. Close older open tabs before testing the update.

Opening index.html directly also works for a quick preview. Installation and offline caching need HTTPS or localhost. No production site was published.

## Existing users

Data belongs to the current browser and site address. To bring records from the original HTML file, open it in the same browser where you used it. Choose **Settings → Export backup**. In the new app use **Settings → Import backup**, select the JSON and verify the summary before restoring. Restoring replaces the current records. Keep a separate copy of the export.

The app retains the orbit-v2 storage key. A new local profile starts with five example tasks and three daily habits. **Clear examples** removes unused examples while keeping edits and recorded progress. **Keep** makes the examples regular items.

## Daily use

- Add a task with **N**. Choose a date, category, optional time and repeat schedule. The quick entry below the list adds an untimed task.
- Use the arrows to change days and **T** to return to today. Search with **Ctrl+K** or **⌘K**.
- Select a time on the timeline to create a scheduled task. Use a task’s menu to move it, duplicate it or end a recurring series.
- The progress ring counts each scheduled habit and task once. Wellness entries are tracked separately. Use the check-in settings to change sleep and water targets.
- Planner offers Calendar and Week views. Any existing backlog appears in Week until the last task is moved or removed. Drag tasks or use the move buttons to reschedule them.
- The dashboard follows the device clock. Morning starts at 05:00, daytime at 10:00, sunset at 17:00 and night at 21:00. These are fixed local hours. Orbit does not request your location.
- Use the circular dots in Habits to record a day and in Sleep to select a night. For goal deadlines, click Target date and use the month heading to jump between years. Arrow keys move by day or week, Page Up and Page Down change the month, and Enter selects a date.

## Data and accounts

Browser storage is the default. Backups are plain JSON and may contain private notes and wellness records. Keep them private. Clearing site storage removes local records. The browser does not automatically transfer them between devices.

The original optional Firebase integration remains disabled in config.js. It requires a separate Firebase web project, Google sign-in and Firestore. Before enabling it, configure per-user access, review account switching on shared devices, and test sync and conflict handling with disposable records. The existing sync model stores one snapshot per user. Concurrent changes can overwrite each other. This package has no billing service or subscription enforcement.

## Maintenance

- index.html loads the static assets. theme.js applies the saved color preference.
- planner.js builds the daily plan and navigation. actions.js manages dialogs, search, backups and check-ins.
- app.js contains shared state, date logic, planner boards, habits, sleep, insights and goals. sync.js contains optional Firebase code.
- base.css and orbit.css hold shared components and responsive styles.
- assets contains the original Orbit mark drawn for this edition, its rendered app icons, four landscape illustrations and Manrope with its license.

For future design work, keep PRODUCT.md, DESIGN.md, .impeccable/design.json and .impeccable/surfaces/ in the development workspace. The hosting ZIP contains runtime files only.
## Local verification

With Node.js available, run `node tools/preview.cjs` from the project root and open [Orbit](http://127.0.0.1:4187/). For the optional browser checks, install `playwright-core@1.55.0` in a development environment with Edge installed and run `node tools/smoke.cjs` while the preview is running. The tests use an isolated browser profile and save screen captures to test-results.
