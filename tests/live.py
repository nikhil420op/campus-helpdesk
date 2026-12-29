"""Integration check. Leaves one fictional resolved ticket in the local site."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json
import sys

BASE = "http://127.0.0.1:" + str(int(sys.argv[1]) if sys.argv[1:] else 8877) + "/api/tickets"


def request(path="", data=None):
    req = Request(BASE + path, data=json.dumps(data).encode() if data is not None else None,
                  headers={"Content-Type": "application/json"})
    try:
        response = urlopen(req, timeout=30)
    except HTTPError as exc:
        response = exc
    with response:
        return response.code, json.load(response)


def check(path="", data=None, expected=200):
    code, body = request(path, data)
    if code != expected:
        raise AssertionError((path, code, body.get("error", "unexpected response")))
    return body


sample = dict(title="Video player freezes", category="LMS", description="Playback stops.",
              email="reviewer@example.edu")
check(data=dict(sample, email="bad"), expected=400)
ticket = check(data=sample)
key = "/" + ticket["name"]
print("Created", key)
assert set(ticket) == {"name", "subject", "ticket_type", "raised_by"}
assert check()["tickets"][0]["name"] == ticket["name"]
opened = check(key)
assert opened["status"] == "Open" and opened["ticket_type"] == sample["category"]
check(key + "/status", dict(status="Resolved", note="Skip test"), 409)
assert check(key) == opened
active = check(key + "/status", dict(status="In Progress"))
check(key + "/status", dict(status="Resolved", note="   "), 400)
assert check(key) == active

gate = Barrier(2)


def resolve(note):
    gate.wait(timeout=10)
    return request(key + "/status", dict(status="Resolved", note=note))[0], note


with ThreadPoolExecutor(max_workers=2) as pool:
    outcomes = sorted(pool.map(resolve, ["Updated the player.", "Fixed the link."]))
print("Concurrent resolutions:", [code for code, _ in outcomes])
assert [code for code, _ in outcomes] == [200, 409]
saved = check(key)
assert [row["status"] for row in saved["history"]] == ["Open", "In Progress", "Resolved"]
assert all(row["time"] for row in saved["history"])
assert saved["history"][-1]["note"] == outcomes[0][1]
tracked = check(key + "/tracking")
assert tracked["resolutionNote"] == outcomes[0][1]
assert set(tracked) == {"name", "status", "history", "resolutionNote"}
print("PASS: validation, creation, ordering, workflow, rejection, concurrency, history and tracking")
