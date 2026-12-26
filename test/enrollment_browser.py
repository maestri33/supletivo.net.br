"""Run after npm run build with Python Playwright and Chromium installed."""
import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, origin, width, outcome, screenshots):
    context = browser.new_context(viewport={"width": width, "height": 800},
                                  reduced_motion="reduce", service_workers="block")
    requests = []

    def route_request(route):
        req = route.request
        url = urlsplit(req.url)
        if req.url.startswith(origin + "/"):
            return route.continue_()
        if url.hostname != "api.supletivo.net.br":
            return route.abort()
        if req.method == "POST":
            requests.append((url.path, req.post_data_json))
        status, body = 200, {}
        if url.path == "/v1/auth/register":
            if outcome == "registered":
                body = {"checkout_url": "https://checkout.invalid/test"}
            elif outcome == "refused":
                status, body = 503, {"code": "CPFHUB_UNAVAILABLE"}
            else:
                status = 502
        if url.path == "/v1/leads" and outcome == "retry" and len(requests) == 2:
            status = 503
        route.fulfill(status=status, content_type="application/json", body=json.dumps(body))

    context.route("**/*", route_request)
    page = context.new_page()
    page.goto(origin + "/?ref=abc&utm_source=x")
    page.wait_for_function("localStorage.getItem('sb_attribution') !== null")
    page.goto(origin + "/")
    page.reload()
    page.get_by_test_id("enrollment-open").click()
    for field, value in [("whatsapp", "11000000000"), ("cpf", "00000000191"),
                         ("email", "fixture@example.invalid")]:
        page.get_by_test_id("enrollment-" + field).fill(value)
        page.get_by_test_id("enrollment-next").click()
    if outcome == "retry":
        expect(page.get_by_test_id("enrollment-submit-error")).to_be_visible()
        page.get_by_test_id("enrollment-next").click()
    result = page.get_by_test_id("enrollment-success")
    expect(result).to_be_visible()
    expect(page.get_by_test_id("enrollment-name")).to_have_count(0)
    register = "/v1/auth/register"
    lead = "/v1/leads"
    expected = [register] if outcome == "registered" else (
        [register, register, lead] if outcome == "refused" else [register, lead])
    if outcome == "retry":
        expected.append(lead)
    assert [path for path, _ in requests] == expected
    for _, payload in requests:
        assert payload == {"phone": "11000000000", "cpf": "00000000191",
                           "email": "fixture@example.invalid", "ref": "abc", "utm_source": "x"}
    if outcome == "registered":
        expect(result.get_by_role("heading")).to_have_text("Pré-matrícula registrada")
        expect(result.get_by_role("link")).to_have_attribute("href", "https://checkout.invalid/test")
    else:
        expect(result.get_by_role("heading")).to_have_text("Interesse recebido")
        suffix = "não foi criado." if outcome == "refused" else "não está disponível aqui."
        expect(result).to_contain_text("Seu cadastro foi recebido. O link de pagamento ainda " + suffix)
        expect(result.get_by_role("link")).to_have_count(0)
    page.screenshot(path=screenshots / f"{outcome}-{width}.png", animations="disabled")
    print(f"PASS {outcome} at {width}px: {expected}")
    context.close()


if __name__ == "__main__":
    screenshots = Path(sys.argv[1])
    screenshots.mkdir(parents=True, exist_ok=True)
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "index.html").is_file(), "Run npm run build first"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=dist)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for width in (360, 1280):
                for outcome in ("registered", "uncertain", "refused", "retry"):
                    exercise(browser, f"http://127.0.0.1:{server.server_port}", width, outcome, screenshots)
            browser.close()
        server.shutdown()
