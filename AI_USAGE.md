# AI usage

## 1. Programming - preventing a second resolution

**Prompt** - Two agents have the same In Progress ticket open. How can we prevent one from overwriting the other's resolution?

**Decision** - We accepted the recommendation to [lock and reread the ticket in Frappe](campus_ext/campus_ext/api.py). We replaced our sequential test with two isolated Edge sessions and different valid notes so a blank note could not explain a rejection.

**Verification** - Both sessions opened #0018 before either submitted. We released their requests together. Session B succeeded (HTTP 200), and session A received HTTP 409. We checked Frappe directly and found only B's note and one Resolved entry. The [Python API](server.py) serializes writes, so this verified the full workflow without isolating the database lock.

## 2. Documentation - checking the Frappe connection before a demo

**Prompt** - How can a reviewer tell whether the dashboard is reading live Frappe tickets before creating any test data?

**Decision** - We decided that opening the homepage was insufficient because Python can serve React while Frappe is offline. We added a [read-only check to the setup guide](README.md#check-the-frappe-connection) that compares the Python API's ticket count with Frappe Bench on the demo site.

**Verification** - Our first Bench command failed because of how PowerShell passed the quotation marks. We corrected the command and ran it again. Both sources returned 18 tickets. We documented that the counts should match, since the total changes as reviewers create tickets.
