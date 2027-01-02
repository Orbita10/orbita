"""Browser tests for the local preview, no production credentials or user records."""
import json
import os
import mimetypes
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4187/"
KEY = "orbit-guest-v3"
day = "2026-12-31"
valid = {"tasks": {day: [{"id": 1, "t": 'Test <img src=x onerror="window.hacked=1">', "c": 0, "d": False}]},
         "habits": [{"id": 2, "n": "Read", "start": "2026-12-01"}], "hab": {}, "notes": {day: "<script>alert(1)</script>"},
         "mood": {}, "id": 100, "ts": 1}

def check(name, value):
    assert value, name
    print("PASS", name, flush=True)

with sync_playwright() as p:
    opts = {"headless": True, "args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM"):
        opts["executable_path"] = os.environ["CHROMIUM"]
    browser = p.chromium.launch(**opts)
    ctx = browser.new_context(service_workers="block")
    root = Path(__file__).resolve().parent.parent
    def route_asset(route):
        url = urlsplit(route.request.url)
        if url.scheme != "http" or url.netloc != "127.0.0.1:4187":
            return route.abort()
        rel = url.path.lstrip("/") or "index.html"
        file = (root / rel).resolve()
        if not file.is_relative_to(root) or not file.is_file():
            return route.fulfill(status=404, body="Not found")
        if rel == "config.js":
            return route.fulfill(content_type="application/javascript", body="window.FB_CONFIG=null;")
        return route.fulfill(content_type=mimetypes.guess_type(file)[0] or "application/octet-stream", body=file.read_bytes())
    # Serve exact local files under an isolated origin, never contact production.
    ctx.route("**/*", route_asset)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(URL)
    page.wait_for_selector(".dial")
    check("Default guest opens under strict CSP", page.locator(".dial").count() == 1)
    page.locator(".nv[data-v=theme]").click()
    check("Guest sees privacy information but no cloud deletion/export controls",page.get_by_text("Privacy and your data",exact=True).count()==1 and page.locator("[data-a=deleteAccount],[data-a=exportPersonal]").count()==0)
    page.locator(".nv[data-v=today]").click()
    page.evaluate("(v) => localStorage.setItem('orbit-guest-v3', JSON.stringify(v))", valid)
    page.reload()
    page.wait_for_selector(".dial")
    check("Valid legacy guest plan loads", page.evaluate("S.tasks['2026-12-31'][0].id === 1"))
    page.evaluate("day='2026-12-31'; render()")
    check("HTML-like user input remains plain text", page.locator("#app").inner_text().find("<img src=x") != -1 and page.locator("#app img[src=x]").count()==0 and not page.evaluate("!!window.hacked"))
    page.evaluate("""() => {const s=document.createElement('script');s.textContent='window.cspBroken=true';document.head.append(s);}""")
    check("CSP blocks injected inline scripts", not page.evaluate("!!window.cspBroken"))
    cases = [
        ("unknown top-level key", lambda v: v.update({"__proto__": {"polluted": True}})),
        ("attribute injection", lambda v: v["tasks"][day][0].update({"c": '0" onclick="window.hacked=1'})),
        ("malicious time", lambda v: v["tasks"][day][0].update({"s": '09:00" onclick="window.hacked=1', "e":"10:00"})),
        ("array where map expected", lambda v: v.update({"notes": []})),
        ("duplicate ID", lambda v: v["habits"][0].update({"id": 1})),
        ("prototype ledger key", lambda v: v.update({"hab":{"__proto__":1}})),
        ("malformed habit ledger", lambda v: v.update({"hab":{"2|2026-12-31|extra":1}})),
        ("out-of-range mood", lambda v: v.update({"mood":{day: 99}})),
        ("out-of-range sleep", lambda v: v.update({"sleep":{day: 999}})),
        ("non-finite water", lambda v: v.update({"water":{day: float("inf")}})),
        ("huge date/record", lambda v: v["tasks"].update({"2026-02-30": []})),
        ("dangerous habit schedule", lambda v: v["habits"][0].update({"days":[1]*10000})),
        ("invalid goal", lambda v: v.update({"goals":[{"id": 3, "t":"a", "p":"50;foo"}]})),
        ("malformed sleep time", lambda v: v.update({"sleepT":{day: {"b":0, "w":"07:00"}}})),
        ("unsupported task field", lambda v: v["tasks"][day][0].update({"html":"<iframe>"})),
        ("oversized note", lambda v: v["notes"].update({day: "x"*4_000_001})),
    ]
    for name, change in cases:
        data=json.loads(json.dumps(valid))
        change(data)
        rejected=page.evaluate("""raw => { try { parsePlan(raw); return false } catch { return true } }""", json.dumps(data))
        check("Reject "+name, rejected)
    # Earlier guest version accepted the data below and interpolated category into HTML.
    broken = json.loads(json.dumps(valid))
    broken["tasks"][day][0]["c"]='0" onclick="window.hacked=1'
    raw=json.dumps(broken)
    page.evaluate("(raw) => localStorage.setItem('orbit-guest-v3', raw)",raw)
    page.reload()
    page.wait_for_selector("#guestRecoveryWarning:visible")
    check("Corrupt guest data is not applied", page.evaluate("guestRecovery && !Object.keys(S.tasks).length && !window.hacked"))
    page.evaluate("persist()")
    check("Original corrupt record remains byte-for-byte recoverable", page.evaluate("localStorage.getItem('orbit-guest-v3')") == raw)
    page.locator(".nv[data-v=theme]").click()
    check("Guest recovery action available", page.locator('[data-a=recoverGuest]').count()==1)
    with page.expect_download() as d:
        page.locator('[data-a=recoverGuest]').click()
    check("Recovery download contains original data", Path(d.value.path()).read_text()==raw)
    page.locator("#fi").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":raw.encode()})
    page.wait_for_selector("#toast")
    check("Malformed backup rejected without replacing storage", page.evaluate("guestRecovery && localStorage.getItem('orbit-guest-v3')") == raw)
    page.locator("#fi").set_input_files({"name":"good.json","mimeType":"application/json","buffer":json.dumps(valid).encode()})
    page.wait_for_selector("dialog[open]")
    page.locator("dialog footer .primary").click()
    check("Valid backup restores and unlocks guest persistence", page.evaluate("!guestRecovery && JSON.parse(localStorage.getItem('orbit-guest-v3')).tasks['2026-12-31'][0].id===1"))
    page.reload()
    check("Restored data survives reload", page.evaluate("S.tasks['2026-12-31'][0].id===1"))
    # A full real UI workflow must still produce the format accepted on reload and sync.
    page.locator(".nv[data-v=today]").click()
    page.locator("#quickTitle").fill("Security regression task")
    page.locator("#quickTitle").press("Enter")
    page.locator('[data-do=new]').first.click()
    page.locator("#et").fill("Daily recurrence")
    page.locator("#es").fill("08:00")
    page.locator("#ee").fill("08:30")
    page.locator("#repeat").select_option("d")
    page.locator("dialog footer .primary").click()
    page.locator('[data-do=newHabit]').first.click()
    page.locator("#habitName").fill("Security regression habit")
    page.locator("dialog footer .primary").click()
    page.locator('[data-do=more]').first.click()
    page.locator('[data-do=sleepLog]').first.click()
    page.locator("dialog footer .primary").click()
    page.locator(".nv[data-v=goals]").click()
    page.locator("#gi").fill("Security regression goal")
    page.locator("#gi").press("Enter")
    check("Normal planner operations still produce a valid stored plan", page.evaluate("!guestUnsaved && !!parsePlan(localStorage.getItem('orbit-guest-v3'))"))
    page.reload()
    check("Tasks, habits, sleep and goals persist after reload",page.evaluate("""() => !guestRecovery &&
      Object.values(S.tasks).flat().some(t=>t.t==='Security regression task') &&
      S.rec.some(t=>t.t==='Daily recurrence') && S.habits.some(h=>h.n==='Security regression habit') &&
      !!S.sleep[TODAY] && S.goals.some(g=>g.t==='Security regression goal')"""))
    for language in ["en","ru","uz"]:
        page.locator(".nv[data-v=theme]").click()
        page.locator(f"[data-language={language}]").click()
        for mode in ["dark","light"]:
            page.locator(f"[data-t={mode}]").click()
            for theme in ["classic","ocean","rose","glacier","forest","lavender"]:
                page.locator(f"button[data-palette={theme}]").click()
                page.wait_for_function("theme => document.documentElement.dataset.palette === theme", arg=theme)
        for view in ["today","month","habits","goals","sleep","insights","theme","profile"]:
            page.locator(f".nv[data-v={view}]").click()
            assert page.locator("#app").inner_text().strip()
    check("All views render in 3 languages and 12 theme combinations",not errors)
    # Confirm formerly unbounded history iteration handles sparse dates.
    check("Sparse old habit records do not scan centuries", page.evaluate("""() => {
        S.habits=[{id:2,n:'Read'}];S.hab={'2|1000-01-01':1,'2|1000-01-02':1,'2|2026-12-30':1};
        const t=performance.now();return hBest(2)===2 && performance.now()-t<500;
    }"""))
    check("Browser run has no JavaScript exceptions", not errors)
    browser.close()
