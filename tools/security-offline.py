"""Verify the static service worker is versioned, local-only and works offline."""
import os, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent / "dist"
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def do_GET(self):
        if self.path == "/config.js":
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.end_headers()
            return self.wfile.write(b"window.FB_CONFIG=null;")
        return super().do_GET()
server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        opts={"headless":True,"args":["--no-sandbox","--no-proxy-server"]}
        if os.environ.get("CHROMIUM"):opts["executable_path"]=os.environ["CHROMIUM"]
        browser=p.chromium.launch(**opts)
        ctx=browser.new_context()
        page=ctx.new_page()
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        for _ in range(120):
            if page.evaluate("!!navigator.serviceWorker.controller"):
                break
            page.wait_for_timeout(250)
        else:
            raise AssertionError("Service worker did not activate")
        keys=page.evaluate("caches.keys()")
        assert len(keys)==1 and keys[0].endswith("v34"),keys
        cache=page.evaluate("""async () => {
          const c=await caches.open((await caches.keys())[0]);
          return (await c.keys()).map(r=>r.url);
        }""")
        expected = {f"http://127.0.0.1:{server.server_port}/" + str(x.relative_to(ROOT)) for x in ROOT.rglob("*") if x.is_file() and x.name not in {"sw.js", "LICENSE", "Inter-LICENSE.txt"}}
        expected.add(f"http://127.0.0.1:{server.server_port}/")
        assert set(cache) == expected,cache
        assert any(x.endswith("/security.js") for x in cache)
        page.locator("#quickTitle").fill("Offline persistence")
        page.locator("#quickTitle").press("Enter")
        ctx.set_offline(True)
        page.reload(wait_until="load")
        page.wait_for_selector(".dial")
        assert page.get_by_text("Offline persistence",exact=True).count()
        assert page.evaluate("!guestRecovery && typeof parsePlan === 'function'")
        page.goto(f"http://127.0.0.1:{server.server_port}/legal.html#privacy")
        assert page.locator("#privacy").is_visible() and page.locator("#language").is_visible()
        page.goto(f"http://127.0.0.1:{server.server_port}/account-deletion.html")
        assert page.locator("#title").is_visible()
        print("PASS: direct legal and support pages can be opened offline after installation.")
        print("PASS: v34 caches only the 32 allowlisted local URLs, including validation code; offline reload preserves tasks.")
        browser.close()
finally:
    server.shutdown()
