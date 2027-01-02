"""Exercise the shipping planner on an isolated HTTP origin with a pre-upgrade guest plan."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, mimetypes
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent.parent
URL="http://127.0.0.1:4193/"
def route(r):
 u=urlsplit(r.request.url)
 if u.netloc!="127.0.0.1:4193": return r.abort()
 name=u.path.lstrip("/") or "index.html"
 if name=="config.js": return r.fulfill(content_type="application/javascript",body="window.FB_CONFIG=null;")
 file=(ROOT/name).resolve()
 if not file.is_relative_to(ROOT) or not file.is_file(): return r.fulfill(status=404)
 return r.fulfill(content_type=mimetypes.guess_type(file)[0] or "application/octet-stream",body=file.read_bytes())
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv("CHROMIUM","/tmp/focus-chromium/chromium"),headless=True,args=["--no-sandbox","--disable-gpu","--no-proxy-server"])
 c=b.new_context(viewport={"width":1600,"height":1000},color_scheme="dark",reduced_motion="reduce",service_workers="block")
 c.route("**/*",route)
 # Preserve real schema keys from the previous release; no example data injection.
 c.add_init_script("""if(!localStorage.getItem("orbit-guest-v3")){
   const now=new Date(), date=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
   const before={tasks:{[date]:[{id:1,t:"Existing task",c:0,d:false}]},goals:[{id:2,t:"Existing goal",p:25,d:false}],habits:[],hab:{},notes:{[date]:"Existing note"},mood:{},id:100,ts:1};
   localStorage.setItem("orbit-guest-v3",JSON.stringify(before));
 }""")
 p=c.new_page();err=[];p.on("pageerror",lambda e:err.append(str(e)));p.on("console",lambda m:err.append(m.text) if m.type=="error" else None)
 p.goto(URL);p.wait_for_selector("#quickTitle")
 p.evaluate("()=>{orbitLanguage='ru';refreshLanguageLabels();applyLanguage();setT('dark');setPalette('classic');applyTheme();render()}")
 assert p.evaluate("!window.ORBITA_LAB&&FB_CONFIG===null&&K==='orbit-guest-v3'&&S.tasks[TODAY][0].t==='Existing task'&&S.notes[TODAY]==='Existing note'")
 # The entire date/time label is associated exclusively with the visible button.
 p.locator("[data-do=new]").click()
 p.evaluate("""()=>{window.nativeClicks=0;document.querySelectorAll('.control-native').forEach(el=>el.addEventListener('click',()=>nativeClicks++));}""")
 for field in ["date","repeat","es","ee"]:
  label=p.locator(f'label[for="{field}ControlTrigger"]')
  rect=label.bounding_box()
  p.mouse.click(rect["x"]+6,rect["y"]+6)
  p.locator(f"#{field}ControlPopup").wait_for(state="visible")
  p.keyboard.press("Escape")
 assert p.evaluate("nativeClicks===0")
 p.keyboard.press("Escape")
 # Language and goal defaults, then return to existing data.
 p.locator(".nv[data-v=goals]").click()
 assert p.locator("[data-filter-goal=active]").get_attribute("aria-pressed")=="true"
 p.locator(".nv[data-v=today]").click()
 assert p.locator(".tasks [data-do=smartEntry]").is_visible()
 # Isolate tomorrow from changing weekday-specific demo examples.
 p.evaluate("()=>{S.tasks[shift(TODAY,1)]=[];save();render()}")
 p.locator("#quickTitle").fill("Завтра с 16:00 до 17:00 шахматы");p.locator("#quickTitle").press("Enter")
 p.wait_for_selector("#modal[open]")
 target=p.evaluate("shift(TODAY,1)")
 assert p.locator("#date").input_value()==target and p.locator("#es").input_value()=="16:00" and p.locator("#ee").input_value()=="17:00"
 assert p.locator("#et").input_value().lower()=="шахматы"
 p.locator(".task-extra-editor summary").click()
 goal=str(p.evaluate("S.goals[0].id"))
 p.locator("#taskGoal").select_option(goal)
 for i,label in enumerate(["Тактика","Анализ партии"]):
  p.locator("#addTaskStep").click();p.locator(".step-title").nth(i).fill(label)
 p.locator(".step-done").first.check()
 p.locator("#modal footer .primary").click()
 p.wait_for_selector(".taskName")
 task=p.evaluate("k=>S.tasks[k].find(t=>t.t.toLowerCase()==='шахматы')",target)
 assert task["goalId"]==int(goal) and task["steps"][0]["d"] and not task["steps"][1]["d"],task
 id=str(task["id"])
 # Plan a second task immediately after the first to create a controlled collision by resizing.
 p.locator('[data-do=new]').click();p.locator("#et").fill("Встреча");p.locator("#date").fill(target);p.locator("#es").fill("17:00");p.locator("#ee").fill("18:00");p.locator("#modal footer .primary").click()
 p.locator('.nv[data-v=month]').click()
 if not p.locator(".week-scroll").count():p.locator("[data-a=mvv][data-v=week]").click()
 p.evaluate("(k)=>{ws=wsOf(k);render()}",target)
 block=p.locator(f'.week-block[data-c="{target}"][data-i="{id}"]')
 assert block.count()==1 and "conflict" not in block.get_attribute("class")
 handle=block.locator(".week-resize-handle")
 handle.focus();p.keyboard.press("ArrowDown")
 assert p.evaluate("([k,i])=>bget(k,i).e",[target,id])=="17:15"
 assert "conflict" in block.get_attribute("class")
 assert p.evaluate("([k,i])=>bget(k,i).steps[0].d",[target,id])
 block.locator(".week-block-edit").click()
 assert p.locator(".task-conflict-warning").is_visible()
 p.keyboard.press("Escape")
 assert not p.locator("#modal").is_visible()
 p.locator("#toast [data-a=undo]").click()
 assert p.evaluate("([k,i])=>bget(k,i).e",[target,id])=="17:00"
 assert "conflict" not in block.get_attribute("class")
 handle.focus();p.keyboard.press("ArrowDown")
 block.locator(".ck").click()
 p.locator('.nv[data-v=goals]').click()
 p.locator("[data-filter-goal=done]").click()
 assert p.locator(".goal-linked-meter").count()==1
 assert int(p.locator(".goal-linked-meter").get_attribute("aria-valuenow"))>0
 assert p.evaluate("S.goals[0].p")==25
 p.reload()
 assert p.evaluate("([k,i])=>{const t=bget(k,i);return t.d && t.goalId!=null && t.steps[0].d && t.e==='17:15' && S.tasks[TODAY][0].t==='Existing task' && S.notes[TODAY]==='Existing note'}",[target,id])
 assert not err,err
 print("PASS integrated smart phrase → confirmed timed task + checklist + goal → resize → conflict warning → Undo → complete → derived goal progress → reload; no errors.")
 b.close()
