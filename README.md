# Campus Helpdesk

We built this campus software helpdesk from an empty repository, including the React interfaces, Python API, Docker environment, Frappe site setup, ticket history extension and sample data. We used the upstream Frappe Framework and Helpdesk apps at the [pinned revisions below](#versions). Frappe is the system of record for tickets and their history.

**React in the browser → Python API → Frappe Helpdesk → MariaDB**

## What we built

- **[Student and staff portal](frontend/Portal.jsx)** — Report an issue, copy its ticket ID and use that ID to check progress. A resolved ticket shows the support team's note. The portal keeps a draft while you work.
- **[Support dashboard](frontend/app.jsx)** — Browse newest first, search by ID or text, filter by status and category, and use Clear filters to reset all three controls. Open a ticket to read its timeline and advance its status. Summary cards are read-only. Insights shows a status chart with counts and percentages alongside a category breakdown.
- **[Shared appearance](frontend/ThemeSwitch.jsx)** — Both interfaces support mobile layouts and light and dark themes. The browser remembers the choice and synchronizes it across tabs.
- **[Local infrastructure](compose.yaml)** — Four services run the Python API and compiled React assets, Frappe Bench, MariaDB and Redis. [The startup script](docker/start.sh) creates the site, installs the apps, mutes outgoing email and configures the workflow. [The extension](frappe/campus_ext/campus_ext) adds a history table to HD Ticket and handles updates inside Frappe.

## Start from a fresh clone

Use Git, Python 3.11+ and Docker Desktop in Linux container mode with Compose v2.20+ or v5. Tested on Windows with 8 GB assigned to Docker. Allow about 30 GB of free space for the first build and caches. The first build downloads upstream code, Python packages and JavaScript dependencies. A local Node installation is optional.

Clone the submitted repository and enter its root directory. Replace the placeholder with the GitHub URL.

    git clone <repository-url> campus-helpdesk
    cd campus-helpdesk

For a second installation on the same machine, first run `python setup_demo.py --configure-only`. In the generated `.env`, choose an unused `COMPOSE_PROJECT_NAME` and three unused ports for `APP_PORT`, `BENCH_PORT` and `SOCKET_PORT`. Substitute those ports in the examples below. On systems where Python is named `python3`, use that name throughout.

    python setup_demo.py

[The setup helper](setup_demo.py) creates a private .env on the first run, then runs Docker Compose with build and health checks. Allow several minutes for the first build. It creates a dedicated site, installs Telephony, Helpdesk and campus_ext, sets up the API user and loads 21 fictional tickets. Once ready, open

- [Student and staff portal](http://127.0.0.1:8877/submit)
- [Support dashboard](http://127.0.0.1:8877/support)
- [Native Frappe](http://campus.localhost:8800/app) for configuration and verification. Use Administrator and the locally generated ADMIN_PASSWORD in .env. The React pages require no login.

The project uses its own Compose network and volumes. It does not connect to a pre-existing bench. Keep the same project name and ports on subsequent runs. Use the following commands to inspect services, view logs, stop and resume the demo.

    docker compose ps
    docker compose logs --tail 60 bench api
    docker compose stop
    docker compose up -d --wait

Stop and start preserve data. Keep .env with the local volumes. Re-run `python setup_demo.py` to rebuild after source changes. Do not use `down -v` on a site you want to keep. If initialization fails, inspect the bench logs before retrying. No command needs access to another project's containers.

## Check the Frappe connection

The static pages alone do not demonstrate database connectivity. Check that all four services are healthy with `docker compose ps`, then compare the API count with the independent Frappe query below. The second command prints the count of first history entries, one per campus ticket.

    python -c "import json,urllib.request as u; print(len(json.load(u.urlopen('http://127.0.0.1:8877/api/tickets'))['tickets']))"
    docker compose exec bench bench --site campus.localhost execute campus_ext.checks.count_tickets

On a clean site expect 21 tickets, one in each of the three statuses for each of seven categories. The same dashboard also has a read-only Insights view that counts tickets by category and status across the entire queue. Counts increase with new submissions. Onboarding tickets without campus history stay in Frappe and are excluded from the campus queue. The submission contains no copies of local site data. To reload missing examples, run

    docker compose exec bench bench --site campus.localhost execute campus_ext.setup.seed

The [loader](frappe/campus_ext/campus_ext/setup.py) covers Account Access, Email, LMS, Software Installation, Bug, Incident and Question. Each has one Open, one In Progress and one Resolved example. It calls the same creation and transition methods as the API, so resolved examples have three timestamped events and a note. Timestamps reflect when the loader ran. Rerunning it skips existing subject and requester pairs and preserves subsequent edits.

## Reproduce the workflow

The setup script creates missing **HD Ticket Type** records and configures **HD Ticket Status → In Progress** with agent label `In Progress`, category `Open`, color `Amber` and enabled checked. In Frappe Desk, search for those two DocTypes to inspect them. If an existing In Progress record is disabled or in the wrong category, correct it before retrying setup. The Open category keeps active work distinct from completed tickets.

| Action | Required state | New state | History entry |
| --- | --- | --- | --- |
| Submit ticket | New ticket | Open | Creation time and initial status |
| Start progress | Open | In Progress | Previous status, new status and time |
| Resolve ticket | In Progress | Resolved | Status change, time and nonblank note |

The form category maps to `HD Ticket.ticket_type`. For example, LMS stays LMS throughout the workflow. The status category is a separate Frappe setting.

## Configuration and private access

- [.env.example](.env.example) lists placeholders. The setup helper generates random independent values for the database root, Administrator and API credentials, or reads your completed .env. Never commit or share .env, authentication headers, site files or database dumps.
- [Compose](compose.yaml) binds host ports to loopback. MariaDB and Redis have no host ports. Only the bench provisions users. The Python container receives the site name and a dedicated Agent key pair, not the database or Administrator passwords. It uses token authentication on the internal Compose network at `http://bench:8000`. There is no Docker socket mount or Docker command execution in the web API.
- [Site setup](frappe/campus_ext/campus_ext/setup.py) configures campus-api@example.edu with the Agent role. Keep the generated keys unchanged when restarting. To rotate only the service token, change both API values in .env, recreate the bench service, run the configure command below and recreate the API. Keep the site and database settings unchanged.

      docker compose up -d --force-recreate --no-deps --wait bench
      docker compose exec bench bench --site campus.localhost execute campus_ext.setup.configure
      docker compose up -d --force-recreate --no-deps --wait api

- This is a trusted local demo. Anyone on the host can use the shared dashboard. Ticket IDs are predictable. Use only fictional information and requester-safe notes. Production deployment would require authentication, access control per ticket and TLS. Email delivery and SLA configuration are outside scope.

## Manual verification

Use a new fictional ticket. On phones, use the Report issue and Track ticket tabs. The two rejection checks call Python directly, since the UI prevents these actions. Use the same PowerShell session for both.

1. [ ] **Create.** Submit “Quiz upload stalls” with description “The PDF upload stops at 80% in Biology 101”, category LMS and `reviewer@example.edu`. Copy the ticket ID. Refresh the dashboard and check it appears first as Open.
2. [ ] **Filter.** Select Open and LMS, search by ID, open the row and verify its fields and timestamped creation entry.
3. [ ] **Reject a skipped step.** While Open, run the following with the numeric ID. Expect HTTP 409. Reopen the ticket and verify just one history entry.

    ~~~powershell
    $id = Read-Host 'Ticket ID without #'
    $url = "http://127.0.0.1:8877/api/tickets/$id/status"
    @{status='Resolved'; note='Skip test'} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
    ~~~

4. [ ] **Reject a blank note.** Click Start progress on the open ticket. While In Progress, run the following. Expect HTTP 400. Clear filters, reopen the ticket and verify exactly two history entries.

    ~~~powershell
    @{status='Resolved'; note='   '} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
    ~~~

5. [ ] **Resolve and reload.** Enter a nonblank resolution, click Resolve ticket and reload. Reopen the ID and confirm Open → In Progress → Resolved with three timestamps and the saved note. Look up the same ID in the portal and confirm the note matches.
6. [ ] **Confirm persistence.** Run `docker compose restart api`, wait for the API to become healthy, then reload the dashboard. In native Frappe Desk, search for HD Ticket and open the same ID. Compare its status, Campus Status History rows and Resolution Details with the dashboard.

## Trace a status update

1. In browser developer tools, open Network and filter by Fetch/XHR. Start progress on an Open ticket. The request goes to `POST /api/tickets/{id}/status` on the React page's origin with `{"status":"In Progress"}`. The browser receives no Frappe token and makes no ticket request to port 8800.
2. [The React request helper](frontend/tickets.jsx) sends JSON. In [server.py](backend/server.py), `validate()` checks required fields and email format for creation. For updates it checks the target and trims the resolution note. `call()` sends the request to a fixed Frappe method using the server's Agent credentials.
3. In [the Frappe Python extension](frappe/campus_ext/campus_ext/api.py), `change_status()` reads the current state under a lock. This is where Python rejects a skipped, repeated or reversed transition. The React buttons guide the user, but the server enforces the workflow.

## Request path and consistency

[React](frontend/tickets.jsx) → [Python](backend/server.py) → [authenticated Frappe methods](frappe/campus_ext/campus_ext/api.py) → MariaDB. The Python service exposes only these operations.

| HTTP route | Purpose |
|---|---|
| GET /api/categories | Enabled campus ticket types |
| POST /api/tickets | Validate title, description, category and requester email, then create Open |
| GET /api/tickets | Newest-first summaries for client-side filtering, pagination and insights |
| GET /api/tickets/{id} | Support details and history |
| GET /api/tickets/{id}/tracking | ID, status, timeline and any resolution, without requester fields |
| POST /api/tickets/{id}/status | Validate a target status and require a trimmed note for resolution |

**Why status and history stay together.** Creation inserts the HD Ticket and its first history row together. On updates, the extension checks permissions and uses `for_update=True` to lock the ticket. It appends a Campus Status History child row, changes the status and, on resolution, writes the same note to `resolution_details`. One `doc.save()` persists these changes in the same database transaction. Frappe commits the successful POST or rolls back on an exception. If MariaDB detects a competing update during locking, the API translates Frappe’s QueryDeadlockError to HTTP 409. Other upstream failures stay errors. There is no local ticket database or fallback. On a lost network response, refresh before retrying.

## Versions

The upstream apps are fetched by commit in [docker/build.sh](docker/build.sh). [Dockerfile](Dockerfile), [API.Dockerfile](docker/API.Dockerfile) and Compose pin image digests. Upstream package registries must remain available for an uncached build.

| Component | Version or revision |
|---|---|
| Frappe | 16.68.0 · 1e59ebb8121933131de8bea83d58e8e6c80ac43b |
| Helpdesk | 16.4.0 · 251c77ee432d943c5bba371a517c7b3c858e8346 |
| Telephony | ce3eed5283b4145c4d9fd9e79f3fc24aff0a5896 |
| Bench | 5.32.0 · Python 3.14.11 |
| MariaDB / Redis | 11.8.10 / 8.12.2 (Alpine), pinned by digest |
| Python API | 3.11.18 standard library |
| Frontend | Node 24.24.0, React 18.3.1, esbuild 0.28.2, lucide-react 1.96.0, npm lockfile |

    docker compose exec bench bench version
    docker compose exec bench bench --site campus.localhost list-apps

## Optional checks

    python -m unittest discover -s tests
    python tests/live.py
    docker compose exec bench bench --site campus.localhost execute campus_ext.checks.rollback_check

The live check adds one fictional ticket and races two resolution requests. The rollback check injects a failed child insert and rolls back its temporary ticket. For a custom API port, pass it to tests/live.py as the first argument. To build the React assets independently, run `npm ci` then `npm run build` inside frontend.

[AI use](AI_USAGE.md) · [Demo walkthrough and Q&A](docs/DEMO.md)
