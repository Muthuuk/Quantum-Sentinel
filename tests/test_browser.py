"""Opens the app in a real browser and uses every screen. Run: python tests/test_browser.py
Needs: pip install playwright && playwright install chromium"""
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = os.environ.get("SHOTS")  # optional folder for screenshots


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/"
TILES = ["list", "priorities", "plan", "suppliers", "explain", "feedback", "about"]

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for label, size in {"desktop": (1280, 900), "phone": (390, 844)}.items():
        page = browser.new_page(viewport={"width": size[0], "height": size[1]}, accept_downloads=True)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "ERR_" not in m.text else None)
        page.on("request", lambda r: requests.append(r.url + (r.post_data or "")))
        page.route("https://**", lambda r: r.abort())  # nothing outside is needed for the app to work
        page.goto(URL)
        assert page.locator("#consentGo").is_disabled()
        page.check("#consentOk")
        page.click("#consentGo")
        panel = lambda: page.locator("#panel").inner_text()

        def shot(name):
            # Nothing may be wider than the screen.
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"{label}: {name} is wider than the screen"
            if SHOTS:
                page.screenshot(path=f"{SHOTS}/{label}-{name}.png", full_page=True)

        # With an empty list every screen opens, and the result screens say what to do first.
        for tile in TILES:
            page.click(f'.tile[data-id="{tile}"]')
            assert page.locator("#panel .card").count() >= 1, tile
            shot("empty-" + tile)
        for tile in ["priorities", "plan"]:
            page.click(f'.tile[data-id="{tile}"]')
            assert "Make your list first" in panel()

        # 1. Add two items by hand. A name containing page code is shown as plain text and runs nothing.
        page.click('.tile[data-id="list"]')
        page.fill("#qs_name", "<img src=x onerror=window.hacked=1> Patient letters")
        page.select_option("#qs_use", "email")
        page.select_option("#qs_secrecy", "long")
        page.select_option("#qs_control", "supplier")
        page.select_option("#qs_update", "yes")
        page.click("#btnAdd")
        page.select_option("#qs_use", "stored")
        page.click("#btnAdd")  # no name given
        assert "Your list (2)" in panel() and "Item 2" in panel() and "<img src=x" in panel()
        assert page.evaluate("window.hacked") is None and page.locator("#panel img").count() == 0
        page.click("#btnAssess")
        text = panel()
        assert "1 item(s) to act on first" in text and "Act first" in text and "Little affected" in text and "Fixed rule" in text
        assert page.locator("#panel img").count() == 0
        shot("two-items")
        # Removing an item changes the result.
        page.click('.tile[data-id="list"]')
        page.locator('button[aria-label^="Remove <img"]').click()
        assert "Your list (1)" in panel()
        page.click("#btnAssess")
        assert "Nothing on this list relies on" in panel()

        # 2. Each made-up example loads and gives a full set of results.
        for name, first in {"GP practice (made-up)": 4, "Small accountancy firm (made-up)": 0, "Borough council (made-up)": 5}.items():
            page.click('.tile[data-id="list"]')
            page.click(f'button[data-example="{name}"]')
            page.click("#btnAssess")
            text = panel()
            assert name in text and (f"{first} item(s) to act on first" in text if first else "Nothing in the most urgent group" in text), name
            assert page.locator("#panel .chart-row").count() == 4
        shot("priorities")
        # The chart can be read as a table and by keyboard.
        page.click("#panel .chart summary")
        assert page.locator("#panel .chart details table tr").count() == 5
        page.focus("#panel .chart-row >> nth=0")
        assert "Act first" in page.locator("#panel .chart-tip").inner_text()

        # 3. The plan has the three official dates, and every urgent item is in the 2031 step.
        page.click('.tile[data-id="plan"]')
        text = panel()
        assert all(f"By {y}" in text for y in (2028, 2031, 2035)) and "Social care case system" in text
        assert page.locator("#panel .milestone").count() == 3
        assert "Benefits system written in 2009" in page.locator("#panel .milestone >> nth=1").inner_text()
        assert "Council tax card payments" in page.locator("#panel .milestone >> nth=2").inner_text()
        shot("plan")

        # 4. Supplier questions name the supplier-run items.
        page.click('.tile[data-id="suppliers"]')
        assert page.locator("#panel ol.steps li").count() == 6 and "Social care case system" in panel() and "Encrypted backups" not in page.locator("#panel ul").inner_text()
        shot("suppliers")

        # 5. The report downloads and contains the results but no page code.
        with page.expect_download() as d:
            page.click("#btnReport")
        report = pathlib.Path(d.value.path()).read_text(encoding="utf-8")
        assert "Priorities: Borough council" in report and "Plan to 2035" in report and "Questions for suppliers" in report and "<script" not in report.lower()

        # 6. The list is limited to 40 items.
        page.click('.tile[data-id="list"]')
        page.click("#btnClearList")
        for _ in range(41):
            page.click("#btnAdd")
        assert "Your list (40)" in panel() and "can hold 40 items" in page.locator("#qs_note").inner_text()
        page.click("#btnClearList")
        assert "Nothing on the list yet" in panel()

        # 7. Explainer, about and both videos.
        page.click('.tile[data-id="explain"]')
        assert page.locator("#panel .explain").count() == 6 and "Harvest now, decrypt later" in panel()
        page.click('.tile[data-id="about"]')
        assert "does not look at, scan or connect" in panel() and page.locator("#panel a[href^='https://www.ncsc.gov.uk']").count() == 3
        assert page.locator("video").count() == 2
        assert page.evaluate("[...document.querySelectorAll('video source')].every(s => s.getAttribute('src').startsWith('media/'))")

        # Guided tour runs to the end, and adding an item works by keyboard alone.
        page.click("#btnTour")
        for _ in range(6):
            page.click("#tour button:text-is(\"Next\")")
        assert "does not test any system" in page.locator("#tour").inner_text()
        page.click("#tour button:text-is(\"Close\")")
        page.click('.tile[data-id="list"]')
        page.click("#btnClearList")
        page.focus("#qs_name")
        page.keyboard.type("Website")
        page.focus("#btnAdd")
        page.keyboard.press("Enter")
        assert "Your list (1)" in panel() and "Website" in panel()

        page.goto(URL + "guide.html")
        assert "The four results" in page.locator("body").inner_text()

        assert not errors, errors
        outside = [r for r in requests if not r.startswith(URL)]
        assert all(r.startswith("https://gc.zgo.at/") or r.startswith("https://muthu-ai-apps.goatcounter.com/") for r in outside), outside
        page.close()
        print(f"{label}: all screens work")
    browser.close()
server.shutdown()
print("All browser tests passed.")
