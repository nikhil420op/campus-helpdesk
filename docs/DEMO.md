# Live walkthrough

The brief allocates 15 minutes to presenting and 10 minutes to questions, but the stated slot is 20 minutes. Ask the reviewer which limit to use. For a hard 20-minute stop, use the 10-minute path below and reserve 10 minutes for questions.

## Before sharing the screen

Run `python setup_demo.py` well in advance. Open the portal, dashboard, Frappe Desk (already signed in), browser Network tab and two terminals. Keep .env and Docker configuration output off screen. Use a fresh fictional title so it is easy to find. Check that ports match the README.

## Ten-minute path

**0–2 min · Show the environment.** Run `docker compose ps`, `docker compose exec bench bench version` and `docker compose exec bench bench --site campus.localhost list-apps`. Show the enabled In Progress record in HD Ticket Status, the LMS ticket type, and the private Agent role. Explain that Compose starts a bench, a database, Redis and a separate Python API hosting the React build. Show the count comparison in the README.

**2–5 min · Run the workflow.** Create an LMS ticket from the student portal, copy its ID, filter by Open and LMS, then open the drawer. Run the skipped-step command in the README and show the rejection. Start progress. Try a blank note before entering a real one. Resolve, reload and show the three events in the dashboard, the tracking page and the HD Ticket in Frappe. The category stays LMS. Clear filters between stages if a ticket leaves the filtered queue.

**5–8 min · Trace a status change.** In Network, filter on `/status`. Inspect the local Python request and body. Open frontend/app.jsx (Modal), frontend/tickets.jsx (api), backend/server.py (validate and call), then frappe/campus_ext/campus_ext/api.py (change_status). Explain the token stays server-side, the status check happens under a row lock and the parent and child share one transaction. Show the rollback check from the README if time permits.

**8–10 min · Explain AI decisions.** Use the two examples in AI_USAGE.md. Describe the prompts, the judgment call and the independent evidence. Show the mocked timeout in tests/test_submission.py and explain why resending a ticket could create a duplicate. Compare the browser request with the server-side token header construction in backend/server.py. Keep actual credentials off screen.

If allowed 15 minutes before questions, spend three additional minutes on setup and two on verification evidence.

## Discussion notes

- **Why a Frappe extension?** It stores the resolution with a timestamp and previous status inside the same document save. A sequence of independent resource requests would risk a partial update.
- **What if two people resolve together?** Both requests may be valid locally. The second writer must check the locked current state. A stale request receives a conflict. The API does not retry writes after ambiguous network errors.
- **What if Frappe goes offline?** The API reports an upstream error. There is no second database or fallback that could drift from the source of truth.
- **Why not a production deployment?** The audience shares an unauthenticated local demo. Production needs identity, per-ticket authorization, TLS, operational secret management and server-side pagination.
- **How are sample and real requests separated?** The database starts with fictional data. Only tickets with campus history appear. A ticket ID is a lookup key, not proof of ownership.
