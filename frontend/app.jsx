import ThemeSwitch from "./ThemeSwitch";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
  BarChart3,
  Inbox,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  Ticket,
  Clock3,
  CircleCheck,
  CircleDot,
  X,
  ArrowRight,
} from "lucide-react";
import Portal from "./Portal";
import { states, date, Badge, api } from "./tickets";
function Select({ value, change, items }) {
  return (
    <div className="select">
      <select
        aria-label={items[0]}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {items.map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </div>
  );
}
function Modal({ t, close, done }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const next = { Open: "In Progress", "In Progress": "Resolved" }[t.status];
  useEffect(() => {
    const d = document.querySelector("dialog");
    d.showModal();
    return () => d.close();
  }, []);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (next === "Resolved" && !d.note?.trim()) {
      setError("Enter a resolution note before resolving.");
      setBusy(false);
      return;
    }
    try {
      done(await api("/" + t.name + "/status", { status: next, note: d.note }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
      aria-labelledby="detailSubject"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="line">
          <div className="ticketKey">
            <Ticket size={19} />
            Ticket #{t.name}
            <Badge s={t.status} />
          </div>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        <h2 id="detailSubject">{t.subject}</h2>
        <dl>
          <dt>Requester</dt>
          <dd>{t.raised_by}</dd>
          <dt>Category</dt>
          <dd>{t.ticket_type || "Unspecified"}</dd>
        </dl>
        <h3>Description</h3>
        <p className="detailText">{t.description}</p>
        <h3>Ticket history</h3>
        {t.history.length ? (
          t.history.map((h, i) => (
            <article key={i} className={"tone" + states.indexOf(h.status)}>
              <strong>
                {i || h.status !== "Open" ? h.status : "Created · " + h.status}
              </strong>
              <small>{date(h.time, true)}</small>
              {h.note && (
                <p>
                  <strong>Resolution note</strong>
                  {h.note}
                </p>
              )}
            </article>
          ))
        ) : (
          <p>No history recorded through this app.</p>
        )}
        {next === "Resolved" && (
          <label>
            Resolution note
            <textarea
              name="note"
              onChange={() => setError("")}
              required
              maxLength="4000"
              placeholder="How was this issue resolved?"
            />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        {next && (
          <footer>
            <button type="button" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy
                ? "Saving\u2026"
                : next === "Resolved"
                  ? "Resolve ticket"
                  : "Start progress"}
              <ArrowRight size={16} />
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
function App() {
  const support = location.pathname === "/support";
  document.title =
    (support ? "Support dashboard" : "Submit a ticket") + " | Campus Helpdesk";
  return support ? <Dashboard /> : <Portal />;
}

function StatusPie({ rows }) {
  const total = rows.length;
  let offset = 0;
  const slices = states.slice(1).map((status, i) => {
    const count = rows.filter((ticket) => ticket.status === status).length;
    const share = total ? (100 * count) / total : 0;
    const slice = { status, count, share, offset, tone: "tone" + (i + 1) };
    offset += share;
    return slice;
  });
  return (
    <div className="panel breakdown statusPie">
      <h2>Tickets by status</h2>
      <div className="ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="41" stroke="#f5ede6" />
          {slices.map(({ status, share, offset, tone }) => (
            <circle key={status} className={tone} cx="50" cy="50" r="41"
              pathLength="100" stroke="var(--bar)" strokeDasharray={share + " 100"}
              strokeDashoffset={-offset} />
          ))}
        </svg>
        <div><strong>{total}</strong>Total tickets</div>
      </div>
      {slices.map(({ status, count, share, tone }) => (
        <div className={"slice " + tone} key={status}>
          <i />{status}<strong>{count}</strong><span>{Number(share.toFixed(1))}%</span>
        </div>
      ))}
    </div>
  );
}

function Breakdown({ rows, categories }) {
  const grouped = categories
    .map((name) => ({
      name,
      tickets: rows.filter((t) => t.ticket_type === name),
    }))
    .sort((a, b) => b.tickets.length - a.tickets.length);
  const largest = Math.max(1, ...grouped.map((g) => g.tickets.length));
  return (
    <div className="panel breakdown">
      <h2>Tickets by category</h2>
      <div className="legend">
        {states.slice(1).map((status, i) => (
          <span key={status} className={"tone" + (i + 1)}>
            <i />
            {status}
          </span>
        ))}
      </div>
      {grouped.map(({ name, tickets }) => (
        <div className="barRow" key={name}>
          <strong>{name}</strong>
          <div className="chart">
            {states.slice(1).map((status, i) => {
              const count = tickets.filter((t) => t.status === status).length;
              const label = status + " " + count;
              return (
                <div
                  className={"tone" + (i + 1)}
                  key={status}
                  style={{ width: (100 * count) / largest + "%" }}
                  title={label}
                >
                  <span className="srOnly">{label}</span>
                </div>
              );
            })}
          </div>
          <span>{tickets.length}</span>
        </div>
      ))}
    </div>
  );
}

function Dashboard() {
  const [overview, setOverview] = useState(false);
  const [updated, setUpdated] = useState(null);
  const [data, setData] = useState(null),
    [status, setStatus] = useState("All statuses"),
    [category, setCategory] = useState("All categories"),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [ticket, setTicket] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const rows = data?.tickets || [],
    categories = data?.categories || [];
  async function load(id) {
    setLoading(true);
    setError("");
    try {
      if (id) setTicket(await api("/" + id));
      else {
        setData(await api());
        setUpdated(new Date());
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const change = (f) => (v) => {
    f(v);
    setPage(0);
  };
  const filtered = rows.filter(
    (t) =>
      (status === "All statuses" || status === t.status) &&
      (category === "All categories" ||
        category === (t.ticket_type || "Unspecified")) &&
      ("#" + t.name + " " + t.subject + " " + t.raised_by)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  useEffect(() => {
    if (page && page * 8 >= filtered.length)
      setPage(Math.max(0, Math.ceil(filtered.length / 8) - 1));
  }, [page, filtered.length]);
  const start = page * 8;
  function reset() {
    setStatus("All statuses");
    setCategory("All categories");
    setQuery("");
    setPage(0);
  }
  return (
    <div className="desk">
      <div className="deskTop"><div className="deskBar">
        <div className="logo">
          <b>
            <GraduationCap size={26} />
          </b>
          Campus Desk
        </div>
        <nav aria-label="Support workspace">
          <button aria-pressed={!overview} onClick={() => setOverview(false)}>
            <Inbox size={18} />
            Ticket queue
          </button>
          <button aria-pressed={overview} onClick={() => setOverview(true)}>
            <BarChart3 size={18} />
            Insights
          </button>
        </nav>
        <ThemeSwitch />
      </div></div>
      <main>
        <div className="deskHeading">
          <div>
            <h1>{overview ? "Insights" : "Ticket queue"}</h1>
            <small aria-live="polite">
              {updated
                ? "Updated " +
                  updated.toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit",
                  })
                : "Connecting to Helpdesk…"}
            </small>
          </div>
          <button
            className="refresh"
            aria-label="Refresh tickets"
            disabled={loading}
            onClick={() => load()}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!overview && <section aria-label="Ticket totals">
          {states.map((s, i) => {
            const Icon = [Ticket, CircleDot, Clock3, CircleCheck][i];
            return (
              <div key={s} className={"card tone" + i}>
                <b>
                  <Icon size={22} />
                </b>
                <div>
                  {s}
                  <strong>
                    {data
                      ? i
                        ? rows.filter((t) => t.status === s).length
                        : rows.length
                      : "–"}
                  </strong>
                </div>
              </div>
            );
          })}
        </section>}
        {overview ? (
          <div className="insightGrid">
            <StatusPie rows={rows} />
            <Breakdown rows={rows} categories={categories} />
          </div>
        ) : (
          <div className="panel">
            <div className="toolbar">
              <div className="search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Search tickets"
                  placeholder="Search tickets…"
                  value={query}
                  onChange={(e) => change(setQuery)(e.target.value)}
                />
              </div>
              <Select
                items={[
                  "All statuses",
                  ...new Set([
                    ...states.slice(1),
                    ...rows.map((r) => r.status),
                  ]),
                ]}
                value={status}
                change={change(setStatus)}
              />
              <Select
                items={["All categories", ...categories]}
                value={category}
                change={change(setCategory)}
              />
              <button
                className="clearFilters"
                onClick={reset}
                disabled={
                  !query &&
                  status === "All statuses" &&
                  category === "All categories"
                }
              >
                <X size={15} />
                Clear filters
              </button>
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Ticket ID",
                      "Subject",
                      "Category",
                      "Status",
                      "Requester",
                      "Created ↓",
                      "",
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody key={JSON.stringify([page, status, category])}>
                  {filtered.slice(start, start + 8).map((t) => (
                    <tr key={t.name} onClick={() => !loading && load(t.name)}>
                      <td>#{t.name}</td>
                      <td>
                        <button aria-disabled={loading}>{t.subject}</button>
                      </td>
                      <td>{t.ticket_type || "Unspecified"}</td>
                      <td>
                        <Badge s={t.status} />
                      </td>
                      <td>
                        <div className="person">
                          <span
                            className={"initial tone" + (Number(t.name) % 4)}
                            aria-hidden="true"
                          >
                            {t.raised_by?.[0]?.toUpperCase() || "?"}
                          </span>
                          <span title={t.raised_by}>
                            {t.raised_by || "Unknown"}
                          </span>
                        </div>
                      </td>
                      <td>{date(t.creation)}</td>
                      <td>
                        <ChevronRight size={17} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && (
              <center role="status">
                {loading ? (
                  "Loading tickets…"
                ) : (
                  <>
                    <Search size={24} />
                    <h3>No matching tickets</h3>
                    <p>Try another search or clear the filters.</p>
                  </>
                )}
              </center>
            )}
            <footer>
              <span>
                Showing {filtered.length ? start + 1 : 0}–
                {Math.min(start + 8, filtered.length)} of {filtered.length}{" "}
                tickets
              </span>
              <button
                aria-label="Previous page"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              {page + 1}
              <button
                aria-label="Next page"
                disabled={start + 8 >= filtered.length}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </footer>
          </div>
        )}
      </main>
      {ticket && (
        <Modal
          key={ticket.name}
          t={ticket}
          close={() => setTicket(null)}
          done={(t) => {
            setTicket(t);
            load();
          }}
        />
      )}
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
