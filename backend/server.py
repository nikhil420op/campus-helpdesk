"""Local, same-origin React server and narrowly scoped Helpdesk API (stdlib)."""
import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

STATIC = Path(__file__).resolve().parents[1] / "frontend" / "dist"
ASSETS = {
    "/": ("index.html", "text/html"),
    "/submit": ("index.html", "text/html"),
    "/support": ("index.html", "text/html"),
    "/app.js": ("app.js", "text/javascript"),
    "/style.css": ("style.css", "text/css"),
}
EMAIL = re.compile(
    r"[a-zA-Z0-9_+%-]+(?:\.[a-zA-Z0-9_+%-]+)*@"
    r"(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}"
)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None  # Never forward a service token to a redirect destination.


def validate(data, status_change=False):
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")

    def field(name, limit):
        value = data.get(name)
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError(f"Enter a valid {name} (up to {limit} characters).")
        return value.strip()

    if status_change:
        target = field("status", 20)
        if target not in ("In Progress", "Resolved"):
            raise ValueError("Invalid target status.")
        return dict(to_status=target, note=field("note", 4000) if target == "Resolved" else "")

    email = field("email", 254)
    if not EMAIL.fullmatch(email):
        raise ValueError("Enter a valid email address.")
    return dict(subject=field("title", 140), description=field("description", 10000),
                raised_by=email, ticket_type=field("category", 100))


def call(method, params, write=False):
    """Only internal route handlers supply method names. Frappe owns the transaction."""
    endpoint = os.environ["FRAPPE_URL"].rstrip("/") + "/api/method/campus_ext.api." + method
    token = os.environ["FRAPPE_API_KEY"] + ":" + os.environ["FRAPPE_API_SECRET"]
    if params and not write:
        endpoint += "?" + urlencode(params)
    request = Request(endpoint, data=json.dumps(params).encode() if write else None,
                      headers={"Authorization": "token " + token, "Accept": "application/json",
                               "Content-Type": "application/json",
                               "X-Frappe-Site-Name": os.environ["FRAPPE_SITE"]})
    try:
        with build_opener(NoRedirect).open(request, timeout=25) as response:
            payload = json.load(response)
            if not isinstance(payload, dict) or payload.get("message") is None:
                raise ValueError("Missing Frappe response")
            message = payload["message"]
            if method == "create_ticket" and (not isinstance(message, dict) or not message.get("name")):
                raise ValueError("Missing ticket ID")
            return 200, message
    except HTTPError as exc:
        # MariaDB can reject a competing row lock before the transition check.
        # Surface that specific conflict, never replay a write or leak a traceback.
        with exc:
            if exc.code == 500 and method == "change_status":
                try:
                    failure = json.load(exc)
                except ValueError:
                    failure = {}
                if isinstance(failure, dict) and failure.get("exc_type") == "QueryDeadlockError":
                    return 409, {"error": "Concurrent update. Refresh the ticket before continuing."}
        if exc.code == 404:
            return 404, {"error": "Ticket not found."}
        if exc.code in (409, 417, 422):
            if method == "change_status":
                return 409, {"error": "Status change rejected. Refresh and check the ticket."}
            return 400, {"error": "Check the ticket fields and selected category."}
        # Do not return Frappe stack traces or headers to the browser.
        print(f"Frappe {method} returned HTTP {exc.code}", flush=True)
    except (OSError, ValueError, KeyError):
        print(f"Could not read Frappe response for {method}", flush=True)
    if method == "create_ticket":
        return 502, {"error": "We couldn't confirm whether your ticket was saved. "
                              "Check with support before submitting again to avoid a duplicate."}
    return 502, {"error": "Cannot reach Helpdesk. Check the service and reload."}


class API(BaseHTTPRequestHandler):
    def send(self, code, body, mime):
        self.send_response(code)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def reply(self, code, payload):
        self.send(code, json.dumps(payload).encode(), "application/json")

    def handle_request(self):
        if self.headers.get("Host", "").split(":")[0] not in ("localhost", "127.0.0.1"):
            return self.send_error(403)
        if self.command == "GET":
            if self.path in ASSETS:
                name, mime = ASSETS[self.path]
                return self.send(200, (STATIC / name).read_bytes(), mime)
            if self.path == "/api/categories":
                return self.reply(*call("categories", {}))
            if self.path == "/api/tickets":
                return self.reply(*call("list_tickets", {}))
            match = re.fullmatch(r"/api/tickets/([0-9]{1,20})(/tracking)?", self.path)
            if match:
                return self.reply(*call("track" if match[2] else "detail",
                                        {"ticket": match[1].zfill(4)}))
        else:
            match = re.fullmatch(r"/api/tickets/([0-9]{1,20})/status", self.path)
            if match or self.path == "/api/tickets":
                try:
                    size = int(self.headers.get("Content-Length", 0))
                    if self.headers.get_content_type() != "application/json" or not 0 < size <= 131072:
                        raise ValueError("Expected a JSON request.")
                    params = validate(json.loads(self.rfile.read(size)), bool(match))
                except (ValueError, RecursionError) as exc:
                    return self.reply(400, {"error": str(exc)})
                if match:
                    params["ticket"] = match[1].zfill(4)
                return self.reply(*call("change_status" if match else "create_ticket", params, True))
        self.reply(404, {"error": "Unknown operation."})

    do_GET = handle_request
    do_POST = handle_request


if __name__ == "__main__":
    for key in ("FRAPPE_URL", "FRAPPE_SITE", "FRAPPE_API_KEY", "FRAPPE_API_SECRET"):
        if not os.getenv(key):
            raise SystemExit("Missing setting: " + key)
    ThreadingHTTPServer((os.getenv("BIND_ADDRESS", "127.0.0.1"), 8787), API).serve_forever()
