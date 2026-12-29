# AI usage

## 1. Avoiding duplicate tickets

**Prompt** - "A student clicks Submit and Frappe takes too long to reply. Should the app send the ticket again?"

**Decision** - I ruled out automatic retries because Frappe may have saved the first ticket. I updated the [backend](backend/server.py) to tell students to check with support before submitting again if it cannot confirm a ticket ID.

**Verification** - I [simulated](tests/test_submission.py) a timeout and incomplete replies. Each case showed the warning and sent only one request. A successful reply returned ticket 0042.

## 2. Reviewing the architecture for credential security

**Prompt** - "Compare two ways to submit tickets. What happens to the Frappe API key and secret if React calls Frappe directly or goes through the Python backend?"

**Decision** - I recommended keeping the existing Python backend. A direct call using the shared Frappe credentials would let anyone copy them from the browser's network tab. With Python handling authentication, the browser only needs to send ticket details.

**Verification** - I checked that [React](frontend/tickets.jsx) sends no Frappe credentials to `/api/tickets`. The [Python backend](backend/server.py) reads them from [Docker Compose](compose.yaml) environment variables and adds them to the request it sends to Frappe.
