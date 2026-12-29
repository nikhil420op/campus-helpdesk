# Campus Helpdesk

Students and staff submit and track tickets in React. Support agents filter the queue and resolve tickets. A Python API connects both views to Frappe Helpdesk, which stores the tickets and their history.

**Request path**: [React](frontend/tickets.jsx) → [Python API](backend/server.py) → [Frappe Helpdesk](frappe/campus_ext/campus_ext/api.py) → MariaDB. Python sends the service credentials to Frappe over the internal Docker network. The browser never needs the Frappe API secret.

## Setup and run

Use Python 3.11+ and Docker Desktop running Linux containers with Docker Compose v2.20+ or v5. Start Docker first. The initial build needs internet access and about 30 GB of free disk space. Docker builds the frontend, so no local Node installation is needed.

Open PowerShell in the repository root and run the [setup helper](setup_demo.py).

```powershell
python setup_demo.py
```

The script creates a private `.env` with random credentials on the first run, builds the images, starts the services and waits for health checks. Keep `.env` with the local data volumes and exclude it from submissions. If a default port is busy, run `python setup_demo.py --configure-only` before setup, edit `APP_PORT`, `BENCH_PORT` and `SOCKET_PORT` in `.env`, then run the setup command above. For a second clone on the same machine, also choose a unique `COMPOSE_PROJECT_NAME` before starting it. This keeps its database and site volumes separate.

[.env.example](.env.example) contains placeholders. Leave it unchanged. The helper generates the private API key and secret. [Site setup](frappe/campus_ext/campus_ext/setup.py) assigns them to `campus-api@example.edu` with the Agent role. The Python API uses token authentication at `http://bench:8000` inside Docker. No manual key generation is needed.

| Local service | Default address |
| --- | --- |
| Student portal | [http://127.0.0.1:8877/](http://127.0.0.1:8877/) |
| Support dashboard | [http://127.0.0.1:8877/support](http://127.0.0.1:8877/support) |
| Frappe Desk | [http://campus.localhost:8800/app](http://campus.localhost:8800/app) |

**Use fictional data only.** This local demo allows access to the dashboard without a sign-in. For Frappe Desk, sign in as `Administrator` with `ADMIN_PASSWORD` from your private `.env`. If you changed `APP_PORT`, replace `8877` in the links and commands.

```powershell
docker compose ps                      # Check service health
docker compose logs --tail 80 bench api # Diagnose startup problems
```

To stop and later restart the project without losing tickets, run these commands separately.

```powershell
docker compose stop
docker compose up -d --wait            # Start again
```

Run `python setup_demo.py` again after code changes to rebuild.

## Verify the Frappe connection

Check that all four services are healthy. Compare the number of tickets returned by the API with a direct count of initial history entries in Frappe.

```powershell
(Invoke-RestMethod 'http://127.0.0.1:8877/api/tickets').tickets.Count
docker compose exec bench bench --site campus.localhost execute campus_ext.checks.count_tickets
```

Both counts should match. On a fresh site, [setup](frappe/campus_ext/campus_ext/setup.py) creates **21 tickets**, one per status in each of seven categories. After a new submission, both counts should increase by one.

To restore missing examples, run the following. The loader skips existing subject and requester pairs.

```powershell
docker compose exec bench bench --site campus.localhost execute campus_ext.setup.seed
```

## Ticket workflow

[Site setup](frappe/campus_ext/campus_ext/setup.py) creates the HD Ticket Types and the **In Progress** record in **HD Ticket Status**. In Frappe Desk, verify its agent label is `In Progress`, its category is `Open`, its color is Amber and it is enabled. If an existing record is disabled or has the wrong category, correct it before retrying setup. This status category is independent of the issue type.

| Action | Status change | History recorded |
| --- | --- | --- |
| Submit ticket | New ticket → Open | Initial status and creation time |
| Start progress | Open → In Progress | Previous status, new status and time |
| Resolve ticket | In Progress → Resolved | Status change, time and required resolution note |

The selected category maps to `HD Ticket.ticket_type`. An LMS ticket stays in LMS through all three stages.

## Manual verification

Use one ticket and the same PowerShell window throughout. The two API checks use `curl.exe` to test actions the dashboard prevents.

- [ ] **Create a ticket.** In the student portal, enter a unique title such as “Quiz video freezes 42”, choose **LMS**, enter `reviewer@example.edu` and describe the issue. Select **Submit ticket** and copy the numeric ID.
- [ ] **Filter the queue.** Refresh the support dashboard and confirm the new ticket appears first as Open. Select **Open** and **LMS**. Search for the title and open the matching ID. Confirm the history has one entry for creation.
- [ ] **Reject a skipped step.** While the ticket is Open, run the following and enter the numeric ID. Expect **HTTP 409**. Refresh and reopen the ticket. It should still be Open with one history entry.

  ```powershell
  $ticketId = Read-Host "Numeric ticket ID"
  $url = "http://127.0.0.1:8877/api/tickets/$ticketId/status"
  @{status='Resolved'; note='Fixed the video link.'} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
  ```

- [ ] **Reject a blank note.** Select **Start progress**, then send a note containing only spaces. Expect **HTTP 400**. Clear filters and reopen the ticket. It should still be In Progress with two history entries.

  ```powershell
  @{status='Resolved'; note='   '} | ConvertTo-Json -Compress | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' $url
  ```

- [ ] **Resolve the ticket.** Enter “Fixed the video link.” and select **Resolve ticket**. Confirm the ticket now shows Resolved.
- [ ] **Check persisted history.** Run `docker compose restart api` and wait for `docker compose ps` to show a healthy API. Reload the dashboard, filter by **Resolved** and **LMS**, and reopen the same ID. Confirm exactly three timestamped entries in order, **Open → In Progress → Resolved**, with the note on the last entry. In the student portal, choose **Track ticket**, enter the ID and select **Check status**. Confirm the timeline and note match.

For an independent check, open **HD Ticket** in Frappe Desk, find the same ID and compare its status and history with the dashboard.

## How status and history stay consistent

[The Frappe extension](frappe/campus_ext/campus_ext/api.py) creates each HD Ticket with its first Open history entry. For updates, it locks the ticket and checks the saved status before allowing the next step. Resolving requires a nonblank note.

The extension appends a [history row](frappe/campus_ext/campus_ext/campus_ext/doctype/campus_status_history/campus_status_history.json), updates the status and saves the resolution details in one document save. Frappe commits them together or rolls them back if the request fails. A rejected change leaves the existing history intact.

## Versions

| Component | Version or pinned revision |
| --- | --- |
| Frappe Framework | 16.68.0 (`1e59ebb81219`) |
| Frappe Helpdesk | 16.4.0 (`251c77ee432d`) |
| Telephony | `ce3eed5283b4` |
| Campus extension | 0.0.1 |
| Bench / Bench Python | 5.32.0 / 3.14.11 |
| Python API | 3.11.18 |
| React / React DOM | 18.3.1 |
| esbuild / lucide-react | 0.28.2 / 1.96.0 |
| MariaDB / Redis | 11.8.10 / 8.12.2 |

See [upstream commits](docker/build.sh), [container images](compose.yaml), [API image](docker/API.Dockerfile) and [frontend dependencies](frontend/package.json). To check the running installation:

```powershell
docker compose exec bench bench version
docker compose exec bench bench --site campus.localhost list-apps
docker compose exec api python --version
```

## Optional automated checks

Run the unit tests without Docker. The last two commands require a running site. The [live test](tests/live.py) creates one fictional ticket and checks that only one of two competing resolutions succeeds. The [rollback check](frappe/campus_ext/campus_ext/checks.py) simulates a failed history write and verifies that the status and note roll back together.

```powershell
python -m unittest discover -s tests
python tests/live.py
docker compose exec bench bench --site campus.localhost execute campus_ext.checks.rollback_check
```

For a custom API port, pass it to the live test, for example `python tests/live.py 8878`.

[AI usage and verification](AI_USAGE.md)
