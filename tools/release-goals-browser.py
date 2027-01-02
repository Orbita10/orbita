"""Exercise release goals with a legacy guest plan on a synthetic, isolated origin."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,mimetypes
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent.parent
URL="http://127.0.0.1:4193/"
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!="127.0.0.1:4193":return r.abort()
    name=u.path.lstrip("/") or "index.html"
    if name=="config.js":return r.fulfill(content_type="application/javascript",body="window.FB_CONFIG=null;")
    f=(ROOT/name).resolve()
    if not f.is_relative_to(ROOT) or not f.is_file():return r.fulfill(status=404)
    return r.fulfill(content_type=mimetypes.guess_type(f)[0] or "application/octet-stream",body=f.read_bytes())
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv("CHROMIUM","/tmp/chromium"),headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    c=b.new_context(viewport={"width":1366,"height":760},reduced_motion="reduce",service_workers="block")
    c.route("**/*",route)
    c.add_init_script("""if(!localStorage.getItem('orbit-guest-v3')){
      const now=new Date(), date=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
      const plan={tasks:{[date]:[{id:1,t:"Old task",c:0,d:false,goalId:2}]},goals:[{id:2,t:"Old goal",p:25,d:false}],habits:[{id:3,n:"Old habit",start:date}],hab:{},notes:{[date]:"Old note"},mood:{},id:100,ts:1};
      localStorage.setItem('orbit-guest-v3',JSON.stringify(plan))
    }""")
    p=c.new_page();errors=[];p.on("pageerror",lambda e:errors.append(str(e)));p.goto(URL);p.wait_for_selector("#quickTitle")
    assert p.evaluate("!('habQty' in S)&&S.notes[TODAY]==='Old note'&&S.tasks[TODAY][0].goalId===2")
    p.locator('.nv[data-v=habits]').click();p.locator('[data-do=newHabit]').first.click()
    p.locator("#habitName").fill("Reading");p.locator("#habitDaily").fill("10");p.locator("#habitUnit").fill("pages");p.locator("#modal footer .primary").click()
    hid=p.evaluate("S.habits.find(h=>h.n==='Reading').id");assert p.evaluate("S.habits.find(h=>h.n==='Reading').daily")==10
    p.locator('.nv[data-v=goals]').click();p.locator('[data-do=newGoal]').click();p.locator("#goalTitle").fill("Book")
    p.evaluate('setControlValue($("goalDue"),shift(TODAY,30))')
    p.locator("#criterion1-modeControlTrigger").click();p.locator('#criterion1-modeControlPopup [data-index="3"]').click()
    p.locator("#criterion1-quantityControlTrigger").click();p.locator('#criterion1-quantityControlPopup [data-index="1"]').click()
    p.locator(".criterion-target").fill("300")
    p.locator("#modal footer .primary").click()
    assert p.evaluate("effectiveGoals().find(g=>g.t==='Book').p")==0
    p.locator('.nv[data-v=today]').click()
    p.locator(f'.routine [data-do=habitQuantity][data-id="{hid}"]').click()
    p.locator("#habitActual").fill("17");p.locator("#modal footer .primary").click()
    assert p.evaluate("effectiveGoals().find(g=>g.t==='Book').linked.parts[0].done")==17
    p.locator(f'.routine [data-do=habitQuantity][data-id="{hid}"]').click()
    p.locator("#habitActual").fill("7");p.locator("#modal footer .primary").click()
    assert p.evaluate("effectiveGoals().find(g=>g.t==='Book').linked.parts[0].done")==7
    assert p.evaluate(f'!S.hab[{hid}+"|"+TODAY]')
    p.reload();p.wait_for_selector("#quickTitle");assert p.evaluate("effectiveGoals().find(g=>g.t==='Book').linked.parts[0].done")==7
    assert p.evaluate("S.notes[TODAY]==='Old note'&&S.tasks[TODAY][0].goalId===2&&S.habits.some(h=>h.n==='Old habit')")
    p.locator('.nv[data-v=goals]').click();gid=p.evaluate("S.goals.find(g=>g.t==='Book').id")
    for width,height in [(1366,760),(390,844),(320,568),(844,390)]:
        p.set_viewport_size({"width":width,"height":height})
        # Sidebar can disappear on narrow screens; the goal remains open from desktop.
        p.locator(f'[data-do=editGoal][data-g="{gid}"]').click()
        p.locator("#addCondition").click();p.locator("#addCondition").click()
        a=p.evaluate("""()=>{const d=$('modal'),s=d.querySelector('.goal-config'),f=d.querySelector('footer');let before=f.getBoundingClientRect().bottom;s.scrollTop=s.scrollHeight;return {scroll:s.scrollTop,outer:d.scrollTop,delta:Math.abs(f.getBoundingClientRect().bottom-before),bottom:Math.abs(f.getBoundingClientRect().bottom-d.getBoundingClientRect().bottom),width:f.scrollWidth-f.clientWidth}}""")
        assert a["scroll"]>0 and a["outer"]==0 and a["delta"]<1 and a["bottom"]<1 and a["width"]<2,a
        p.locator("#modal footer [data-do=close]").click()
    assert not errors,errors
    print("PASS legacy guest migration, numeric habit, book goal, overwrite, reload, fixed footer at four sizes")
    b.close()
