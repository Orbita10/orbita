const { chromium } = require("playwright-core"),
  assert = require("assert").strict;
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM, args: ["--no-sandbox","--disable-dev-shm-usage","--no-proxy-server"] } : { channel: "msedge" });
  const ctx = await browser.newContext({
    viewport: { width: 1320, height: 900 },
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => {
    console.log("ERROR", e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  const c = (sel) => p.locator(sel).first().click(),
    act = (a) => c('[data-do="' + a + '"]'),
    nav = (v) => c('.nv[data-v="' + v + '"]'),
    aa = (a) => c('[data-a="' + a + '"]'),
    save = () => c("dialog footer .primary"),
    check = (expr) => p.evaluate(expr).then((x) => assert(x, expr)),
    shot = async (n) => {
      await p.waitForTimeout(220);
      await p.screenshot({
        path: "test-results/" + n + ".png",
        fullPage: true,
      });
    };
  try {
    await p.goto("http://127.0.0.1:4187/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await check("S.habits.length===3");
    await act("remove");
    await check("!S.habits.length && !S.tasks[day].length");
    await aa("undo");
    await check("S.habits.length===3");
    await act("keep");
    await aa("tg");
    await aa("hb");
    await check("document.querySelector('.dial strong').textContent=='25%'");
    await c('[data-a=md][data-i="3"]');
    await act("more");
    await act("sleepLog");
    await save();
    await check("S.water[day]===250 && S.sleep[day]===8 && S.mood[day]===3");
    await check("document.querySelector('.sleep-meter span').style.width==='100%'");
    await nav("sleep");
    await check("document.querySelectorAll('.sleep-year-chart .sd').length>=365");
    await check("document.querySelector('.sleep-year-chart').scrollWidth<=document.querySelector('.sleep-year-chart').clientWidth+1");
    await c('[data-a=sleepShape][data-v=square]');
    await check("document.querySelector('.sleep-year-chart').dataset.shape==='square'");
    await c('[data-a=sleepShape][data-v=circle]');
    await nav("today");
    await act("wellness");
    await act("extra");
    await save();
    await check("S.water[day]===750");
    await p.fill("#nt", "Remember the meeting");
    await p.reload();
    await check("S.notes[day].includes('meeting')");
    await shot("progress");
    await act("new");
    await shot("edit");
    await p.fill("#et", "Design review");
    await p.fill("#es", "10:30");
    await p.fill("#ee", "09:00");
    await save();
    await check("document.getElementById('error').textContent.length>0");
    await p.fill("#ee", "11:00");
    await p.selectOption("#repeat", "d");
    await save();
    await aa("nx");
    await check('S.tasks[day].some(t=>t.t==="Design review")');
    await aa("pv");
    await act("filter");
    await p.selectOption("#category", "2");
    await save();
    await check("document.querySelectorAll('.task').length===1");
    await act("reset");
    assert.equal(await p.locator('[data-a=tv], .tlw').count(), 0);
    await check("typeof tlH === 'function'");
    await act("options");
    await act("copy");
    await check("S.tasks[day].length===7");
    await act("options");
    await act("deleteTask");
    await aa("undo");
    await check("S.tasks[day].length===7");
    await act("newHabit");
    await p.fill("#habitName", "Breathe");
    await save();
    await p.fill("#quickTitle", "From quick entry");
    await p.press("#quickTitle", "Enter");
    await check("S.tasks[day].length===8");
    await p.keyboard.press("Control+k");
    await p.fill("#query", "From quick");
    await c("[data-index]");
    await nav("goals");
    await p.fill("#gi", "Take a course");
    await c("#gd");
    await c("[data-today]");
    await act("newGoal");
    await check("S.goals[0].due===TODAY");
    await aa("gt");
    await check("S.goals[0].d");
    await aa("gt");
    await nav("month");
    await c("[data-a=mvv][data-v=week]");
    assert.equal(await p.locator(".week-lane").count(), 7);
    assert.equal(await p.locator(".week-slot").count(), 168);
    await p.locator(".bin").first().fill("Monday");
    await p.locator(".bin").first().press("Enter");
    assert.equal(await p.locator("[data-a=mvv]").count(), 2);
    await c("[data-a=mvv][data-v=cal]");
    await nav("theme");
    const dl = p.waitForEvent("download");
    await aa("ex");
    const file = await (await dl).path();
    await act("erase");
    await save();
    await check("S.habits.length===0");
    await p.setInputFiles("#fi", {
      name: "orbit.json",
      mimeType: "application/json",
      buffer: require("fs").readFileSync(file),
    });
    await save();
    await check("S.habits.length===4");
    await p.setInputFiles("#fi", {
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"tasks":[],"habits":{}}'),
    });
    await check("S.habits.length===4");
    console.log("Data workflows passed");
    for (const [width, height] of [
      [1280, 880],
      [390, 844],
      [320, 700],
      [1024, 768],
      [768, 800],
    ]) {
      await p.setViewportSize({ width, height });
      for (const v of [
        "habits",
        "goals",
        "sleep",
        "insights",
        "theme",
        "month",
        "today",
      ]) {
        await nav(v);
        await check('view==="' + v + '"');
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        if (overflow > 0)
          console.log(
            "Overflow",
            width,
            v,
            overflow,
            await p.evaluate(() =>
              Array.from(document.querySelectorAll("main *"))
                .filter(
                  (x) =>
                    x.getBoundingClientRect().right > innerWidth + 1 &&
                    !x.closest(".sc,.board,.week-scroll"),
                )
                .slice(0, 5)
                .map((x) => [x.className, x.tagName]),
            ),
          );
        if (width === 1280 && v !== "today") await shot(v);
      }
      if (width === 390) {
        await act("new");
        await shot("phoneDialog");
        await act("close");
      }
    }
    await nav("theme");
    await c("[data-t=dark]");
    await nav("today");
    await shot("dark");
    await ctx.setOffline(true);
    await p.reload();
    await check("S.habits.length===4 && S.water[day]===750");
    console.log("Offline reload passed");
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
