# AI usage

## 1. Programming - two agents resolving the same ticket

**Prompt** - Why does the second resolution sometimes return HTTP 502 even though Frappe saved the first one?

**Decision** - We inspected the upstream exception with AI assistance. MariaDB can detect a competing write before the locked status check runs. We mapped only Frappe's QueryDeadlockError on a status update to HTTP 409. We kept other server failures separate and avoided replaying writes. See [the Python handler](backend/server.py) and [the Frappe transition check](frappe/campus_ext/campus_ext/api.py).

**Verification** - We submitted different valid notes together from two isolated Edge sessions. One received 200 and one received 409. The timeline had one resolution and the winning note. [The live test](tests/live.py) repeats the race over HTTP.

## 2. Documentation - checking the Frappe connection

**Prompt** - How can reviewers confirm that the queue reads Frappe data before creating a ticket?

**Decision** - We improved the [setup guide](README.md#check-the-frappe-connection) with a read-only comparison. A successful page load proves only that Python can serve React. We also decided to count only tickets with campus history, since the native Helpdesk welcome ticket would skew a raw database count.

**Verification** - We compared the queue length with [a separate Bench query](frappe/campus_ext/campus_ext/checks.py). Both returned ten after our preflight tests. We documented the expected initial count separately because new submissions change the total.
