# AI usage

## 1. Programming — handling a timeout when submitting a ticket

**Representative prompt**

> “If Frappe takes too long to respond after someone clicks Submit, should I send the request again?”

**What I accepted, changed or rejected**

AI pointed out that Frappe might have saved the ticket even if the response never reached my API. I decided against an automatic retry because it could create a second ticket. I also changed the [Python API](backend/server.py) to show the same warning if Frappe replies without a ticket ID. The message asks the user to check with support before submitting again.

**How I verified the result**

I ran [tests that simulate a timeout and incomplete responses](tests/test_submission.py). In each case, the API sent exactly one request and returned the warning.

## 2. Workflow design — what should students see when they track a ticket?

**Representative prompt**

> “How can students check a ticket using just its ID and see what the support team did to resolve it?”

**What I accepted, changed or rejected**

AI suggested showing the current status and a timeline. I wanted students to know what had actually been fixed, so I asked for the support team's resolution note to appear once the ticket was resolved. Since the [portal](frontend/Portal.jsx) only asks for a ticket ID, I kept the requester's email and original description out of the [tracking response](frappe/campus_ext/campus_ext/api.py).

**How I verified the result**

I resolved a ticket in the dashboard, entered its ID in the portal and compared the note with the one I had saved. The [live test](tests/live.py) also confirmed that the response contained only the ID, status, history and resolution note.
