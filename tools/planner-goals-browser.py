"""Synthetic, local-only task checklist and derived goal progress regression."""
import os,mimetypes
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/"lab-goals-screenshots";OUT.mkdir(exist_ok=True)
def route(r):
 u=urlsplit(r.request.url)
 if u.netloc!="127.0.0.1:4193":return r.abort()
 rel=u.path.lstrip("/") or "index.html";p=(ROOT/rel).resolve()
 if not p.is_relative_to(ROOT) or not p.is_file():return r.fulfill(status=404,body="Not found")
 if rel=="config.js":return r.fulfill(content_type="application/javascript",body="window.FB_CONFIG=null;")
 return r.fulfill(content_type=mimetypes.guess_type(p)[0] or "application/octet-stream",body=p.read_bytes())
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM","/tmp/focus-chromium/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
 c=b.new_context(viewport={"width":1440,"height":1000},service_workers="block",color_scheme="dark",reduced_motion="reduce")
 c.route("**/*",route);p=c.new_page();errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto("http://127.0.0.1:4193/");p.wait_for_selector(".dial")
 p.evaluate("""()=>{setT('dark');applyTheme();seed();S.goals=[{id:111,t:'Finish launch',p:35,d:false},{id:112,t:'Personal target',p:65,d:false}];S.tasks[TODAY]=[];S.id=200;save();render()}""")
 p.locator("[data-do=new]").first.click();p.locator("#et").fill("Prepare launch")
 p.locator(".task-extra-editor summary").click()
 p.locator("#taskGoal").select_option("111")
 p.locator("#addTaskStep").click();p.locator(".step-title").nth(0).fill("Review notes")
 p.locator("#addTaskStep").click();p.locator(".step-title").nth(1).fill("Polish slides")
 p.locator(".step-done").nth(0).check()
 p.screenshot(path=OUT/"01-task-checklist.png")
 p.locator("#modal footer button.primary").click()
 assert p.evaluate("S.tasks[TODAY][0].steps[0].d===true && S.tasks[TODAY][0].steps[1].d===false && S.tasks[TODAY][0].goalId===111")
 assert "1/2" in p.locator(".task-extras").first.inner_text()
 p.screenshot(path=OUT/"02-day-task-progress.png")
 p.locator("[data-a=v][data-v=goals]").click()
 assert p.locator(".goal-linked-meter").get_attribute("aria-valuenow")=="0"
 assert p.evaluate("S.goals[0].p===35 && S.goals[1].p===65")
 p.locator("[data-a=v][data-v=today]").click();p.locator(".task [data-a=tg]").first.click()
 p.locator("[data-a=v][data-v=goals]").click()
 assert p.locator("[data-filter-goal=active]").get_attribute("aria-pressed")=="true"
 p.locator("[data-filter-goal=done]").click()
 assert p.locator(".goal-linked-meter").get_attribute("aria-valuenow")=="100"
 assert p.evaluate("S.goals[0].p===35 && S.goals[0].d===false")
 p.screenshot(path=OUT/"03-linked-goal.png")
 # Delete goal; Undo must restore link and manual history.
 p.locator("[data-a=gx][data-g='111']").click()
 assert p.evaluate("S.tasks[TODAY][0].goalId===undefined && S.goals.length===1")
 p.locator("[data-a=undo]").click()
 assert p.evaluate("S.tasks[TODAY][0].goalId===111 && S.goals[0].p===35")
 # Remove link in actual task editor; manual 35% restores without changing it.
 p.locator("[data-a=v][data-v=today]").click();p.locator(".taskName").first.click();p.locator("#taskGoal").select_option("")
 p.locator("#modal footer button.primary").click()
 p.locator("[data-a=v][data-v=goals]").click()
 assert p.locator(".goal-linked-meter").count()==0 and p.evaluate("S.goals[0].p===35")
 print("PASS checklist editing, parent completion independent, linked goal completion/manual history, deletion/Undo and unlink",flush=True)
 # Repeat template and independent copies, current occurrence only.
 p.locator("[data-a=v][data-v=today]").click();p.locator("[data-do=new]").first.click();p.locator("#et").fill("Repeat work")
 p.locator("#repeat").select_option("d");p.locator(".task-extra-editor summary").click()
 p.locator("#taskGoal").select_option("111");p.locator("#addTaskStep").click();p.locator(".step-title").fill("Checklist for new day");p.locator(".step-done").check()
 p.locator("#modal footer button.primary").click()
 assert p.evaluate("S.rec[0].steps[0].d===false && S.rec[0].goalId===undefined")
 p.evaluate("ensure(shift(TODAY,1));ensure(shift(TODAY,2))")
 assert p.evaluate("S.tasks[shift(TODAY,1)][0].steps[0].d===false && S.tasks[shift(TODAY,1)][0].goalId===undefined")
 p.evaluate("S.tasks[shift(TODAY,1)][0].steps[0].d=true")
 assert p.evaluate("S.tasks[shift(TODAY,2)][0].steps[0].d===false && S.rec[0].steps[0].d===false")
 # Duplicate actual occurrence: reset steps, unlink; independent clone.
 p.evaluate("openEd(S.tasks[TODAY].find(t=>t.t==='Repeat work').id)")
 p.locator("#modal [data-do=close]").first.click()
 p.evaluate("(()=>{const task=S.tasks[TODAY].find(t=>t.t==='Repeat work'); const btn=document.querySelector('.task .icon[data-do=options][data-id=\"'+task.id+'\"]'); btn.click()})()")
 p.locator("[data-do=copy]").click()
 assert p.evaluate("(()=>{const d=S.tasks[TODAY].filter(t=>t.t==='Repeat work');return d.length===2&&d[1].steps[0].d===false&&d[1].goalId===undefined&&d[0].steps!==d[1].steps})()")
 print("PASS recurrence template reset, linked current occurrence only, independent daily copies & duplicate reset",flush=True)
 # Reject malformed or overlong fields and unsafe object markup in schema; title escapes.
 assert p.evaluate("""()=>{const snap=JSON.parse(JSON.stringify(S)); const t=snap.tasks[TODAY][0]; const rejects=x=>{try{parsePlan(JSON.stringify(x));return false}catch{return true}};t.steps=[{t:'x',d:'yes'}];if(!rejects(snap))return false;t.steps=Array(21).fill({t:'x',d:false});if(!rejects(snap))return false;t.steps=[{t:'x',d:false,extra:1}];if(!rejects(snap))return false;t.steps=[{t:'x',d:false}];t.goalId='111';if(!rejects(snap))return false;delete t.goalId;snap.rec[0].goalId=111;if(!rejects(snap))return false;delete snap.rec[0].goalId;return !!parsePlan(JSON.stringify(snap))}""")
 p.evaluate("""()=>{S.tasks[TODAY][0].steps=[{t:'<img src=x onerror=window.injected=1>',d:false}];render()}""")
 p.locator(".taskName").first.click();assert p.locator(".step-title").first.input_value()=="<img src=x onerror=window.injected=1>"
 assert not p.evaluate("window.injected");p.keyboard.press("Escape")
 # Local profile switch must clear old editor, not write data to another account.
 p.evaluate("openEd(S.tasks[TODAY][0].id);++profileEpoch;resetProfileUI();seed();view='today'; render()")
 assert not p.locator("#modal").is_visible() and p.locator("#modal").inner_html()==""
 print("PASS bounded strict schema, escaped input, profile UI reset",flush=True)
 p.evaluate("""()=>{loadGuest();view='today';render()}""")
 for lang,heading in [("en","Checklist and goal"),("ru","Чек-лист и цель"),("uz","Ro‘yxat va maqsad")]:
  p.evaluate("lang=>{orbitLanguage=lang;render()}",lang);p.locator(".taskName").first.click()
  assert p.locator(".task-extra-editor summary").inner_text()==heading
  p.keyboard.press("Escape")
 p.set_viewport_size({"width":390,"height":844});p.evaluate("orbitLanguage='ru';render()")
 p.locator(".taskName").first.click();p.screenshot(path=OUT/"04-mobile-checklist-ru.png")
 assert p.locator("#modal").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
 assert not errors,errors
 print("PASS RU/EN/UZ, mobile and JS errors",flush=True)
 b.close()
