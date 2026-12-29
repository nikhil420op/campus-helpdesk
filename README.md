# Campus Helpdesk

Students and staff submit software issues and track a ticket by its ID. The support team filters the queue, reads the timeline and records a resolution. React calls a same-origin Python API. Frappe Helpdesk owns every ticket and history row.

## Start from a fresh clone

Use Git, Python 3.11+ and Docker Desktop in Linux container mode with Compose v2.20+ or v5. Tested on Windows with 8 GB assigned to Docker. Allow about 30 GB of free space for the first build and caches. The first build downloads upstream code, Python packages and JavaScript dependencies. A local Node installation is optional.

From the root of the clone, run the following in PowerShell or a terminal. On systems where Python is named `python3`, use that name throughout.

    python setup_demo.py

The helper creates a private .env on the first run, then runs Docker Compose with build and health checks. Allow several minutes for the first build. It creates a dedicated site, installs Telephony, Helpdesk and campus_ext, sets up the API user and loads 21 fictional tickets. Once ready, open

- [Student and staff portal](http://127.0.0.1:8877/submit)
- [Support dashboard](http://127.0.0.1:8877/support)
- [Native Frappe](http://campus.localhost:8800/app) for configuration and verification. Use Administrator and the locally generated ADMIN_PASSWORD in .env. The React pages require no login.

The project uses its own Compose network and volumes. It does not connect to a pre-existing bench. If these ports are taken, run `python setup_demo.py --configure-only` first and edit APP_PORT, BENCH_PORT and SOCKET_PORT in .env. Set a different COMPOSE_PROJECT_NAME for a second independent clone. Use the same settings on subsequent runs.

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

The loader skips existing subject and requester pairs. Only use fictional demo data.

## Configuration and private access

- [.env.example](.env.example) lists placeholders. The setup helper generates random independent values for the database root, Administrator and API credentials, or reads your completed .env. Never commit or share .env, authentication headers, site files or database dumps.
- [Compose](compose.yaml) binds host ports to loopback. MariaDB and Redis have no host ports. Only the bench provisions users. The Python container receives the site name and a dedicated Agent key pair, not the database or Administrator passwords. It uses token authentication on the internal Compose network at `http://bench:8000`. There is no Docker socket mount or Docker command execution in the web API.
- [Site setup](frappe/campus_ext/campus_ext/setup.py) configures campus-api@example.edu with the Agent role. Keep the generated keys unchanged when restarting. To rotate only the service token, change both API values in .env, recreate the bench service, run the configure command below and recreate the API. Keep the site and database settings unchanged.

      docker compose up -d --force-recreate --no-deps --wait bench
      docker compose exec bench bench --site campus.localhost execute campus_ext.setup.configure
      docker compose up -d --force-recreate --no-deps --wait api

- In Desk, open **HD Ticket Status**. The custom status **In Progress** must be enabled, labeled In Progress and belong to the Open category. Keep Open as the initial status and Resolved in the Resolved category. An issue category such as LMS maps to the separate HD Ticket Type field. Changing status keeps that type unchanged.
- This is a trusted local demo. Anyone on the host can use the shared dashboard. Ticket IDs are predictable. Use only fictional information and requester-safe notes. Production deployment would require authentication, access control per ticket and TLS. Email delivery and SLA configuration are outside scope.

## Manual verification

Use a new fictional ticket. On phones, use the Report issue and Track ticket tabs. The two rejection checks call Python directly, since the UI prevents these actions. Use the same PowerShell session for both.

1. [ ] **Create.** Submit a title, description, LMS category and `reviewer@example.edu`. Copy the ticket ID. Refresh the dashboard and check it appears first as Open.
2. [ ] **Filter.** Select Open and LMS, search by ID, open the row and verify its fields and timestamped creation entry.
3. [ ] **Reject a skipped step.** While Open, run the following with the numeric ID. Expect HTTP 409. Reopen the ticket and verify just one history entry.

    ~~~powershell
    $id = Read-Host 'Ticket ID without #'
    $url = "http://127.0.0.1:8877/api/tickets/$id/status"
    @{status='Resolved'; note='Skip test'} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
    ~~~

4. [ ] **Reject a blank note.** Click Start progress. While In Progress, run the following. Expect HTTP 400. Clear filters, reopen the ticket and verify exactly two history entries.

    ~~~powershell
    @{status='Resolved'; note='   '} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
    ~~~

5. [ ] **Resolve and reload.** Enter a nonblank resolution, click Resolve ticket and reload. Reopen the ID and confirm Open → In Progress → Resolved with three timestamps and the saved note. Look up the ID in Track ticket and compare it with the HD Ticket's Campus Status History in Frappe Desk. Restarting the API should not affect these records.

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

The Python API validates input and never takes a Frappe method name from a browser. The extension checks permissions, locks the current HD Ticket row with `for_update=True` and checks the exact next state while holding the lock. It updates the status and appends a child row in one document save. Frappe commits the successful POST or rolls back on an exception. If MariaDB detects a competing update during locking, the API translates Frappe’s QueryDeadlockError to HTTP 409. Other upstream failures stay errors. There is no local ticket database or fallback. On a lost network response, refresh before retrying.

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
