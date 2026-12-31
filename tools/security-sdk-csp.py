"""Load exact Firebase CDN SDK modules within the CSP, using a dummy account configuration."""
import mimetypes, os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
sdk=Path(os.environ["FIREBASE_WEB_SDK"])
with sync_playwright() as p:
    opts={"headless":True,"args":["--no-sandbox"]}
    if os.environ.get("CHROMIUM"):opts["executable_path"]=os.environ["CHROMIUM"]
    browser=p.chromium.launch(**opts)
    ctx=browser.new_context(service_workers="block")
    blocked=[]
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc=="www.gstatic.com" and u.path in [f"/firebasejs/13.5.1/firebase-{n}.js" for n in ("app","auth","firestore")]:
            return route.fulfill(content_type="application/javascript",headers={"Access-Control-Allow-Origin":"*"},body=(sdk/("firebase-web-"+u.path.rsplit("-",1)[1])).read_bytes())
        if u.netloc!="127.0.0.1:4187":
            blocked.append(u.netloc)
            return route.abort()
        name=u.path.lstrip("/") or "index.html"
        if name=="config.js":return route.fulfill(content_type="application/javascript",body='window.FB_CONFIG={apiKey:"test-only",authDomain:"demo-orbit.firebaseapp.com",projectId:"demo-orbit"};')
        path=(root/name).resolve()
        if not path.is_relative_to(root) or not path.is_file():return route.fulfill(status=404,body="Not found")
        return route.fulfill(content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",body=path.read_bytes())
    ctx.route("**/*",serve)
    page=ctx.new_page()
    errors=[]; csp=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:csp.append(m.text) if ("Content Security Policy" in m.text or "violates" in m.text) else None)
    page.goto("http://127.0.0.1:4187/")
    page.wait_for_function("!!fb && authPhase === 'guest'",timeout=20000)
    page.locator(".nv[data-v=profile]").click()
    assert page.locator("[data-a=gi]").is_enabled()
    assert not errors and not csp,(errors,csp)
    print("PASS: Firebase Web SDK 13.5.1 loads under the CSP; Auth and Firestore initialize, guest state resolves, Google login button is enabled. No real account used.")
    browser.close()
