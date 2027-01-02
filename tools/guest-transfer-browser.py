from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1];preview=root.parent/"Orbita-Guest-Transfer-preview.html"
with sync_playwright() as w:
    b=w.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM","/tmp/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
    p=b.new_page(viewport={"width":1366,"height":900},reduced_motion="reduce")
    errors=[];requests=[];p.on("pageerror",lambda e:errors.append(str(e)));p.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:")) else None)
    p.goto(preview.as_uri());p.wait_for_selector(".google-login:not([disabled])")
    guest=p.evaluate("localStorage.getItem(K)")
    p.locator(".google-login").click();p.wait_for_selector(".guest-transfer")
    assert p.evaluate("guestTransferOffered()&&!dataAvailable()")
    p.screenshot(path=root.parent/"Orbita-Guest-Transfer-choice.png")
    p.locator('[data-a=copyGuestPlan]').click();p.wait_for_selector("#quickTitle")
    assert p.evaluate("S.notes[TODAY]==='Моя гостевая заметка'&&S.habQty['3|'+TODAY]===10")
    p.locator('.profile-nav').first.click();p.locator('[data-a=so]').click();p.wait_for_selector(".google-login")
    assert p.evaluate("localStorage.getItem(K)") == guest
    p.locator("#demoAccount").select_option("existingB");p.locator(".google-login").click();p.wait_for_function("dataAvailable()")
    assert not p.locator(".guest-transfer").count()
    assert p.evaluate("S.notes[TODAY]==='Заметка аккаунта Б' && !S.habQty")
    p.locator('[data-a=so]').click();p.wait_for_selector(".google-login")
    assert p.evaluate("S.notes[TODAY]==='Моя гостевая заметка'")
    p.locator("#demoAccount").select_option("newC");p.locator(".google-login").click();p.wait_for_selector(".guest-transfer")
    p.set_viewport_size({"width":390,"height":844})
    p.screenshot(path=root.parent/"Orbita-Guest-Transfer-mobile.png")
    p.locator('[data-a=startFresh]').click();p.wait_for_selector("#quickTitle")
    assert p.evaluate("S.habits.length===0 && !S.notes[TODAY]")
    p.locator('.profile-nav').first.click();p.locator('[data-a=so]').click();p.wait_for_selector(".google-login")
    assert p.evaluate("localStorage.getItem(K)") == guest
    assert not errors,errors
    assert not requests,requests
    print("PASS explicit transfer, separate existing account, start from scratch, retained guest, mobile, no network")
    b.close()
