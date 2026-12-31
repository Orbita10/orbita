"""Browser UI regression for privacy controls using synthetic account state only."""
import json,mimetypes,os
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
def check(n,x):assert x,n;print("PASS",n,flush=True)
with sync_playwright() as p:
    opts={"headless":True,"args":["--no-sandbox"]}
    if os.environ.get("CHROMIUM"):opts["executable_path"]=os.environ["CHROMIUM"]
    browser=p.chromium.launch(**opts)
    ctx=browser.new_context(service_workers="block")
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!="127.0.0.1:4187":return r.abort()
        name=u.path.lstrip("/") or "index.html"
        if name=="config.js":
            # UI flag testing only; Firebase initialization intentionally disabled.
            return r.fulfill(content_type="application/javascript",body='window.FB_CONFIG=null;window.ORBITA_ACCOUNT_DELETION_ENABLED=true;window.ORBITA_APP_CHECK_SITE_KEY="test-only";')
        path=(root/name).resolve()
        if not path.is_relative_to(root) or not path.is_file():return r.fulfill(status=404,body="Not found")
        return r.fulfill(content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",body=path.read_bytes())
    ctx.route("**/*",route)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto("http://127.0.0.1:4187/")
    page.locator("#quickTitle").fill("GUEST_ONLY")
    page.locator("#quickTitle").press("Enter")
    guest=page.evaluate("localStorage.getItem('orbit-guest-v3')")
    page.locator(".nv[data-v=theme]").click()
    check("Guest privacy notice shown; account deletion unavailable",page.locator("[data-a=deleteAccount],[data-a=exportPersonal]").count()==0)
    page.evaluate("""() => {
      const identity={uid:"fixture-A",email:"a@example.test",displayName:"Synthetic A",secretToken:"DO_NOT_EXPORT",getIdToken:async()=> "TEST"};
      const stamp=Date.now()-1000;
      window.fixtureWrites=0;window.fixtureReauth=0;
      const fakeDoc={json:JSON.stringify({tasks:{},habits:[],id:100,notes:{[TODAY]:"ALPHA_PRIVATE"}}),ts:stamp};
      fb={auth:{currentUser:identity},
        Au:{GoogleAuthProvider:class{setCustomParameters(){}},reauthenticateWithPopup:async()=>{window.fixtureReauth++;throw Error("test cancelled");},signOut:async()=>{fb.auth.currentUser=null;changeProfile(null);}},
        F:{doc:(_,c,uid)=>c+"/"+uid,onSnapshot:()=>()=>{},runTransaction:async(_,fn)=>fn({get:async()=>({exists:()=>true,data:()=>({...fakeDoc})}),set:(_,v)=>{Object.assign(fakeDoc,v);window.fixtureWrites++;}})},db:{}};
      ++profileEpoch;stopSync();user=identity;authPhase="account";applySnapshot({ts:stamp,state:parsePlan(fakeDoc.json)});view="theme";render();
    }""")
    check("Signed-in view has export, clear and delete actions",page.locator("[data-a=exportPersonal]").count()==1 and page.locator("[data-a=deleteAccount]").count()==1)
    with page.expect_download() as download:
        page.locator("[data-a=exportPersonal]").click()
    data=json.loads(Path(download.value.path()).read_text())
    check("Data export includes only current plan and basic profile, no tokens",data["account"]["uid"]=="fixture-A" and "ALPHA_PRIVATE" in json.dumps(data) and "GUEST_ONLY" not in json.dumps(data) and "DO_NOT_EXPORT" not in json.dumps(data))
    page.locator("[data-a=deleteAccount]").click()
    page.locator("#deleteConfirm").fill("wrong")
    page.locator("dialog footer .primary").click()
    check("Wrong deletion confirmation cannot send",page.locator("#error").inner_text()!="" and page.evaluate("window.fixtureReauth") == 0)
    page.locator("#deleteConfirm").fill("DELETE")
    page.locator("dialog footer .primary").click()
    page.wait_for_function("window.fixtureReauth===1 && !deletionBusy")
    check("Cancelled Google reauthentication preserves account data",page.evaluate("ready && S.notes[TODAY]==='ALPHA_PRIVATE' && window.fixtureWrites===0"))
    page.locator("[data-do=erase]").click()
    page.locator("dialog footer .primary").click()
    page.wait_for_function("window.fixtureWrites===1 && !dirty")
    check("Clear cloud plan performs a verified save; guest unchanged",page.evaluate("!Object.keys(S.notes).length && !dirty") and page.evaluate("localStorage.getItem('orbit-guest-v3')")==guest)
    page.evaluate("applyDeletionMarker('pending')")
    check("Pending deletion locks account and removes cloud editing views",page.evaluate("!dataAvailable() && deletionState==='pending'") and page.locator(".nv[data-v=today]").count()==0)
    page.evaluate("applyDeletionMarker('complete')")
    page.wait_for_function("!user && authPhase==='guest'")
    check("Confirmed deletion signs out and restores original guest data",page.evaluate("Object.values(S.tasks).flat().some(t=>t.t==='GUEST_ONLY')") and not page.evaluate("JSON.stringify(S).includes('ALPHA_PRIVATE')"))
    check("No JavaScript errors",not errors)
    browser.close()
