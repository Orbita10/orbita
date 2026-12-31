"""Synthetic browser tests; no real Firebase or email requests."""
import json,mimetypes,os
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
config_text=(root/"config.js").read_text()
assert "window.ORBITA_MANUAL_SUPPORT_ENABLED = true;" in config_text
assert 'window.ORBITA_SUPPORT_EMAIL = "orbita10.support@gmail.com";' in config_text
assert "window.ORBITA_CLOUD_AGE_NOTICE_ENABLED = true;" in config_text
assert "window.ORBITA_ACCOUNT_DELETION_ENABLED = false;" in config_text
assert 'window.ORBITA_APP_CHECK_SITE_KEY = "";' in config_text
def check(n,x):assert x,n;print("PASS",n,flush=True)
with sync_playwright() as p:
    opts={"headless":True,"args":["--no-sandbox"]}
    if os.environ.get("CHROMIUM"):opts["executable_path"]=os.environ["CHROMIUM"]
    browser=p.chromium.launch(**opts)
    ctx=browser.new_context(service_workers="block")
    config={"age":True,"support":True,"email":"support@example.test"}
    requests=[]
    def route(r):
        u=urlsplit(r.request.url)
        requests.append(r.request.url)
        if u.netloc!="127.0.0.1:4187":return r.abort()
        name=u.path.lstrip("/") or "index.html"
        if name=="config.js":
            return r.fulfill(content_type="application/javascript",body='window.FB_CONFIG=null;window.ORBITA_CLOUD_AGE_NOTICE_ENABLED='+json.dumps(config["age"])+';window.ORBITA_MANUAL_SUPPORT_ENABLED='+json.dumps(config["support"])+';window.ORBITA_SUPPORT_EMAIL='+json.dumps(config["email"])+';')
        path=(root/name).resolve()
        if not path.is_relative_to(root) or not path.is_file():return r.fulfill(status=404,body="Not found")
        return r.fulfill(content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",body=path.read_bytes())
    ctx.route("**/*",route)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto("http://127.0.0.1:4187/")
    check("Guest planner opens without an age gate",page.locator(".dial").count()==1 and page.locator("dialog[open]").count()==0)
    page.locator("#quickTitle").fill("TEEN_GUEST_TEST")
    page.locator("#quickTitle").press("Enter")
    raw=page.evaluate("localStorage.getItem('orbit-guest-v3')")
    def fake_auth():
        page.evaluate("""()=>{
          window.signinCalls=0;
          fb={auth:{currentUser:null},Au:{GoogleAuthProvider:class{setCustomParameters(){}},signInWithPopup:async()=>{window.signinCalls++;throw {code:'auth/popup-closed-by-user'}}}};
          user=null;authPhase='guest';view='profile';render();
        }""")
    fake_auth()
    page.locator("[data-a=gi]").click()
    page.wait_for_selector("#ageRange")
    check("Age notice appears only on requested cloud sign-in",page.locator("dialog[open]").count()==1 and page.evaluate("window.signinCalls")==0)
    check("Age range is neutral and not pre-selected",page.locator("#ageRange").input_value()=="" and page.locator("#ageRange option").count()==5)
    page.locator("#ageRange").select_option("teen")
    page.locator("dialog footer .primary").click()
    check("Teen choice stays local; no Google call or account data",page.evaluate("window.signinCalls") == 0 and page.evaluate("authPhase==='guest'"))
    check("Teen guest plan remains unchanged",page.evaluate("localStorage.getItem('orbit-guest-v3')")==raw)
    page.locator("[data-a=gi]").click()
    check("Rejected eligibility cannot be changed in same page session",page.locator("dialog[open]").count()==0 and page.evaluate("window.signinCalls")==0)
    page.reload();fake_auth()
    page.locator("[data-a=gi]").click()
    page.locator("#ageRange").select_option("under13")
    page.locator("dialog footer .primary").click()
    check("Under-13 selection cannot initiate cloud sign-in",page.evaluate("window.signinCalls") == 0)
    page.reload();fake_auth()
    page.locator("[data-a=gi]").click()
    page.locator("#ageRange").select_option("adult")
    page.locator("dialog footer .primary").click()
    page.wait_for_function("window.signinCalls===1 && !signInBusy")
    check("Adult choice invokes the normal Google flow once",page.evaluate("window.signinCalls") == 1)
    check("No persistent eligibility or age record created",page.evaluate("Object.keys(localStorage).every(k=>!/(age|consent|eligibility)/i.test(k))") and page.evaluate("localStorage.getItem('orbit-guest-v3')")==raw)
    page.locator(".nv[data-v=theme]").click()
    check("Support appears when public contact is configured",page.locator('a[href="account-deletion.html"]').count()>=1)
    page.goto("http://127.0.0.1:4187/account-deletion.html")
    for lang in ["en","ru","uz"]:
        page.locator("#language").select_option(lang)
        for action in ["delete-link","parent-link","privacy-link"]:
            href=page.locator("#"+action).get_attribute("href")
            assert href.startswith("mailto:support@example.test?") and "TEEN_GUEST_TEST" not in href and page.locator("#"+action).is_visible()
    check("Three languages and three contact actions, no private data in URLs",True)
    config["support"]=False
    page.reload()
    check("Unavailable support is clearly disabled",page.locator("#delete-link").is_hidden() and page.locator("#delete-link").get_attribute("href") is None and page.locator("#availability").inner_text())
    config["support"]=True;config["email"]="bad@example.test?body=evil"
    page.reload()
    check("Malformed address cannot create an outgoing link",page.locator("#delete-link").is_hidden() and page.locator("#delete-link").get_attribute("href") is None)
    check("Support and age tests make no external requests",all(x.startswith("http://127.0.0.1:4187/") for x in requests))
    config["support"]=True;config["email"]="support@example.test"
    page.goto("http://127.0.0.1:4187/")
    page.wait_for_selector(".dial")
    page.locator(".nv[data-v=theme]").click()
    legal=page.locator('.legal-links a')
    check("Settings exposes all four legal destinations",legal.count()==4 and set(legal.evaluate_all("(els)=>els.map(a=>a.getAttribute('href'))"))=={"legal.html#privacy","legal.html#terms","legal.html#cookies","legal.html#billing"})
    page.locator(".profile-nav").click()
    check("Profile exposes legal and support routes before login",page.locator(".legal-links a").count()==4 and page.locator('a[href="account-deletion.html"]').count()==1)
    page.goto("http://127.0.0.1:4187/legal.html#privacy")
    check("Legal page opens directly without user authentication",page.locator("#privacy").is_visible() and page.locator("#terms").is_visible() and page.locator("#cookies").is_visible() and page.locator("#billing").is_visible())
    page.locator("#language").select_option("en")
    check("Operator and dedicated contact are public, not a private address",page.get_by_text("orbita10.support@gmail.com",exact=True).count()==1 and "Kamron Muhammadhonov" in page.locator("main").inner_text() and "nam5" in page.locator("#privacy").inner_text())
    check("Legal documents disclose manual deletion and inactive App Check", "manual" in page.locator("#privacy").inner_text() and "App Check is not configured" in page.locator("#cookies").inner_text())
    for color in ["light","dark"]:
        page.emulate_media(color_scheme=color)
        for width in [320,390,768,1280]:
            page.set_viewport_size({"width":width,"height":760})
            for lang in ["en","ru","uz"]:
                page.locator("#language").select_option(lang)
                assert page.locator("html").get_attribute("lang")==lang
                assert page.locator("h1:visible").count()==1
                assert page.locator("#privacy > div:visible").count()==1
                assert page.locator("#privacy > div:visible").get_attribute("data-locale")==lang
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert page.locator("img:not([alt])").count()==0
        # Contrast: core body text, muted text, and primary links on the new legal page.
        contrast=page.evaluate(r"""() => {
          function l(c) {return c.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0)}
          function bg(e){for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent') return c}return 'rgb(255,255,255)'}
          return ['h1:visible','.muted','.card div[data-locale]:not([hidden]) p','a.primary:visible'].map(s=>{
            const e=[...document.querySelectorAll(s.replace(':visible',''))].find(v=>v.getClientRects().length);
            const f=l(getComputedStyle(e).color),b=l(bg(e)); return (Math.max(f,b)+.05)/(Math.min(f,b)+.05);
          })
        }""")
        assert min(contrast)>=4.5,(color,contrast)
    check("Legal content reflows in 24 viewport-locale-color combinations; core text contrast meets 4.5:1",True)
    page.locator("#language").select_option("en")
    page.locator("#language").focus()
    page.keyboard.press("Tab")
    check("Keyboard reaches the public support contact",page.evaluate("document.activeElement.getAttribute('href')")=="mailto:orbita10.support@gmail.com")
    page.keyboard.press("Tab")
    check("Keyboard reaches the first legal navigation link",page.evaluate("document.activeElement.getAttribute('href')")=="#privacy")
    check("Legal link targets are all local or documented providers",page.locator("a[href]").evaluate_all(r"(els)=>els.every(a=>a.getAttribute('href').startsWith('#') || a.getAttribute('href').startsWith('mailto:') || a.getAttribute('href').startsWith('./') || a.getAttribute('href').startsWith('assets/') || a.getAttribute('href').startsWith('account-deletion.html') || /^https:\/\/(firebase\.google\.com|docs\.github\.com)\//.test(a.getAttribute('href')))"))
    check("Legal page does not modify stored planner data",page.evaluate("localStorage.getItem('orbit-guest-v3')")==raw)
    page.evaluate("""() => {const s=document.createElement('script');s.textContent='window.illegalScript=1';document.head.append(s);}""")
    check("Legal page CSP blocks inline scripts",not page.evaluate("!!window.illegalScript"))
    check("No external requests on legal and support pages",all(x.startswith("http://127.0.0.1:4187/") for x in requests))
    check("No JavaScript exceptions",not errors)
    browser.close()
