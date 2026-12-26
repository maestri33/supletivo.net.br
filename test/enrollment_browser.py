"""Browser check of the enrollment modal against the built `dist/`, with the API stubbed.
Run `npm run build` first, then `python test/enrollment_browser.py <screenshot-directory>` (needs Python Playwright and Chromium)."""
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


REGISTER = "/v1/auth/register"
LEAD = "/v1/leads"
CPF_DOWN = (503, {"code": "CPFHUB_UNAVAILABLE"})
CHECKOUT = (200, {"checkout_url": "https://checkout.invalid/test"})
SERVER_ERROR = (502, {})
LEAD_UNAVAILABLE = (503, {})
LINK_MISSING = "Recebemos seus dados, mas não conseguimos mostrar o link de pagamento."
LINK_NOT_CREATED = "Recebemos seus dados, mas não conseguimos criar o link de pagamento."
# Answers per path, used in order; a path with none left answers 200 with an empty body.
SCENARIOS = {
    "registered": {REGISTER: [CHECKOUT]},
    "uncertain": {REGISTER: [SERVER_ERROR]},
    "refused": {REGISTER: [CPF_DOWN, CPF_DOWN]},
    # The lead write fails once, so the second click repeats only the lead write.
    "retry": {REGISTER: [SERVER_ERROR], LEAD: [LEAD_UNAVAILABLE]},
    # After the failed lead write the dialog is closed and reopened: the registration must run again.
    "reopen": {REGISTER: [SERVER_ERROR, CHECKOUT], LEAD: [LEAD_UNAVAILABLE]},
    # A 2xx answer whose checkout URL is not https cannot be opened by the page.
    "no_url": {REGISTER: [(200, {"checkout_url": "http://insecure.invalid/pay"})]},
    "lead_refused": {REGISTER: [SERVER_ERROR],
                     LEAD: [(422, {"message": "Informe um endereço de e-mail válido."})]},
}
EXPECTED_PATHS = {
    "registered": [REGISTER], "uncertain": [REGISTER, LEAD], "refused": [REGISTER, REGISTER, LEAD],
    "retry": [REGISTER, LEAD, LEAD], "reopen": [REGISTER, LEAD, REGISTER], "no_url": [REGISTER],
    "lead_refused": [REGISTER, LEAD],
}
ATTRIBUTED = {"phone": "11000000000", "cpf": "00000000191",
              "email": "fixture@example.invalid", "ref": "abc", "utm_source": "x"}


def line_count(heading):
    return heading.evaluate("""el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size;
    }""")


def check_confirmation(page, result, width, title, text, link):
    heading = result.get_by_role("heading", level=2)
    expect(heading).to_have_text(title)
    expect(result.get_by_role("heading", level=3)).to_have_count(0)
    expect(result.locator("p.ed-proto-desc")).to_have_text(text)
    # Focus lands on the heading, which carries the outcome text as its description.
    expect(heading).to_be_focused()
    described = heading.get_attribute("aria-describedby")
    assert page.locator("#" + described).inner_text() == text
    expect(page.get_by_role("dialog")).to_have_attribute("aria-labelledby", heading.get_attribute("id"))
    if link:
        expect(result.get_by_role("link")).to_have_attribute("href", link)
    else:
        expect(result.get_by_role("link")).to_have_count(0)
    if width <= 360:
        assert line_count(heading) <= 2, "the confirmation title must not break into 3 lines at 360px or less"


def exercise(browser, origin, width, outcome, screenshots):
    context = browser.new_context(viewport={"width": width, "height": 800},
                                  reduced_motion="reduce", service_workers="block")
    requests = []
    plan = {path: list(answers) for path, answers in SCENARIOS[outcome].items()}

    def route_request(route):
        req = route.request
        url = urlsplit(req.url)
        if req.url.startswith(origin + "/"):
            return route.continue_()
        if url.hostname != "api.supletivo.net.br":
            return route.abort()
        if req.method == "POST":
            requests.append((url.path, req.post_data_json))
        status, body = plan.get(url.path, []).pop(0) if plan.get(url.path) else (200, {})
        if outcome in ("registered", "reopen") and url.path == REGISTER:
            page.wait_for_timeout(500)  # keeps the pending state on screen long enough to read it
        route.fulfill(status=status, content_type="application/json", body=json.dumps(body))

    context.route("**/*", route_request)
    page = context.new_page()
    page.goto(origin + "/?ref=abc&utm_source=x")
    page.wait_for_function("localStorage.getItem('sb_attribution') !== null")
    # Visit a clean URL and reload: the attribution can only come from storage, not from the URL.
    page.goto(origin + "/")
    page.reload()
    page.get_by_test_id("enrollment-open").click()
    for field, value in [("whatsapp", "11000000000"), ("cpf", "00000000191"),
                         ("email", "fixture@example.invalid")]:
        page.get_by_test_id("enrollment-" + field).fill(value)
        page.get_by_test_id("enrollment-next").click()
        if field == "email" and outcome == "registered":
            # One announcement while pending: the status region, not the button label.
            expect(page.get_by_role("status")).to_have_text("Enviando seus dados. Pode levar até um minuto.")
            expect(page.get_by_test_id("enrollment-next")).to_have_text("Enviar pré-matrícula")
    result = page.get_by_test_id("enrollment-success")
    if outcome in ("retry", "reopen"):
        error = page.get_by_test_id("enrollment-submit-error")
        expect(error).to_be_visible()
        # The general error is part of the field's description.
        assert error.get_attribute("id") in page.get_by_test_id("enrollment-email").get_attribute(
            "aria-describedby").split()
        if outcome == "reopen":
            page.keyboard.press("Escape")
            expect(page.get_by_test_id("enrollment-modal")).to_have_count(0)
            page.get_by_test_id("enrollment-open").click()
            expect(page.get_by_test_id("enrollment-email")).to_have_value("fixture@example.invalid")
        page.get_by_test_id("enrollment-next").click()
    if outcome == "lead_refused":
        expect(page.get_by_test_id("enrollment-field-error")).to_have_text("Informe um endereço de e-mail válido.")
        expect(result).to_have_count(0)
    else:
        expect(result).to_be_visible()
        expect(page.get_by_test_id("enrollment-name")).to_have_count(0)
        if outcome in ("registered", "reopen"):
            check_confirmation(page, result, width, "Pré-matrícula registrada",
                               "Seu link de pagamento está disponível abaixo.", "https://checkout.invalid/test")
        elif outcome == "no_url":
            check_confirmation(page, result, width, "Pré-matrícula registrada", LINK_MISSING, None)
        else:
            check_confirmation(page, result, width, "Dados recebidos",
                               LINK_NOT_CREATED if outcome == "refused" else LINK_MISSING, None)
    assert [path for path, _ in requests] == EXPECTED_PATHS[outcome]
    for _, payload in requests:
        assert payload == ATTRIBUTED
    page.screenshot(path=screenshots / f"{outcome}-{width}.png", animations="disabled")
    print(f"PASS {outcome} at {width}px: {EXPECTED_PATHS[outcome]}")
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
            for width in (320, 360, 1280):
                for outcome in SCENARIOS:
                    exercise(browser, f"http://127.0.0.1:{server.server_port}", width, outcome, screenshots)
            browser.close()
        server.shutdown()
