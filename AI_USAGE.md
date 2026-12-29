# AI usage

## 1. Programming — concurrent ticket resolution

**Representative prompt**  
“Two support agents resolve the same ticket from separate browsers with different notes. Why does the second request sometimes return 502, and how can we prevent a second resolution?”

**What we accepted and changed**  
We used AI to trace the competing writes through [the Python API](backend/server.py) and [Frappe’s change_status function](frappe/campus_ext/campus_ext/api.py). We kept the row lock and checked the next status inside the transaction. We decided against automatically retrying a resolution because a retry could submit a stale decision. We mapped the specific Frappe QueryDeadlockError during a status update to HTTP 409 and kept unrelated server failures separate.

**How we verified it**  
Two isolated Edge sessions submitted different notes for the same In Progress ticket. One received 200 and the other 409. After reload, the timeline contained one resolution and the portal showed the winning note. [The HTTP test](tests/live.py) reproduces the race without a browser.

## 2. Documentation — proving that Frappe is the system of record

**Representative prompt**  
“Write a short setup check that lets a reviewer verify the dashboard is reading Frappe, even when Helpdesk creates a welcome ticket.”

**What we accepted and changed**  
We used AI to draft the [connection check](README.md#check-the-frappe-connection). We rejected a page-load check because Python can serve React even when Frappe is unavailable. We also ruled out counting every HD Ticket because native onboarding records can inflate the result. We chose to compare the Python API count with [an independent Bench query](frappe/campus_ext/campus_ext/checks.py) that counts the first history row of each campus ticket.

**How we verified it**  
We ran both documented commands against the seeded demo. Each returned 21. We also checked all seven categories across the three statuses and compared the seven resolved tickets’ notes with the portal tracking responses. The README identifies 21 as the initial count so reviewers can repeat the comparison after adding tickets.
