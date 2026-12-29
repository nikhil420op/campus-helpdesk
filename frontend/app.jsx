import Skyline from "./Skyline";
import React, { useState as use, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
  LayoutDashboard,
  SquarePen,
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
  const [busy, B] = use(false),
    [error, E] = use("");
  const next = { Open: "In Progress", "In Progress": "Resolved" }[t.status];
  useEffect(() => {
    const d = document.querySelector("dialog");
    d.showModal();
    return () => d.close();
  }, []);
  async function submit(e) {
    e.preventDefault();
    B(true);
    E("");
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (next === "Resolved" && !d.note?.trim()) {
      E("Enter a resolution note before resolving.");
      B(false);
      return;
    }
    try {
      done(await api("/" + t.name + "/status", { status: next, note: d.note }));
    } catch (err) {
      E(err.message);
    } finally {
      B(false);
    }
  }
  return (
    <dialog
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
        <small>
          {t.raised_by} · {t.ticket_type || "Unspecified"}
        </small>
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
              onChange={() => E("")}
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
function Hero({ connected, online }) {
  return (
    <div className="welcome">
      <div className="frame">
        <div className="intro">
          <h1>
            Support <em>dashboard</em>
          </h1>
          <span className="connection" data-online={online}>
            <i />
            {connected}
          </span>
        </div>
        <Skyline />
      </div>
    </div>
  );
}
function App() {
  const support = location.pathname === "/support";
  document.title =
    (support ? "Support dashboard" : "Submit a ticket") + " | Campus Helpdesk";
  if (!support) return <Portal />;
  return (
    <div className="desk">
      <header>
        <div className="wrap line">
          <div className="brand">
            <b>
              <GraduationCap size={27} />
            </b>
            Campus Helpdesk
          </div>
          <nav>
            <a href="/submit">
              <SquarePen size={16} />
              Submit a ticket
            </a>
            <a href="/support" aria-current="page">
              <LayoutDashboard size={16} />
              Support dashboard
            </a>
          </nav>
        </div>
      </header>
      <Dashboard />
    </div>
  );
}
function Dashboard() {
  const [data, set] = use(null),
    [status, S] = use("All statuses"),
    [cat, C] = use("All categories"),
    [q, Q] = use(""),
    [page, P] = use(0),
    [ticket, T] = use(null),
    [error, E] = use(""),
    [loading, L] = use(false);
  const rows = data?.tickets || [],
    cats = data?.categories || [];
  async function load(id) {
    L(true);
    E("");
    try {
      if (id) T(await api("/" + id));
      else set(await api());
    } catch (e) {
      E(e.message);
    } finally {
      L(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const change = (f) => (v) => {
    f(v);
    P(0);
  };
  const filtered = rows.filter(
    (t) =>
      (status === "All statuses" || status === t.status) &&
      (cat === "All categories" || cat === (t.ticket_type || "Unspecified")) &&
      ("#" + t.name + " " + t.subject + " " + t.raised_by)
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  useEffect(() => {
    if (page && page * 8 >= filtered.length)
      P(Math.max(0, Math.ceil(filtered.length / 8) - 1));
  }, [page, filtered.length]);
  const start = page * 8;
  function reset() {
    S("All statuses");
    C("All categories");
    Q("");
    P(0);
  }
  return (
    <>
      <Hero
        online={!!data && !error}
        connected={
          data && !error
            ? "Frappe connected"
            : error
              ? "Check connection"
              : "Connecting\u2026"
        }
      />
      <main className="wrap">
        <section aria-label="Ticket totals">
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
        </section>
        <div className="panel">
          <div className="toolbar">
            <h2>
              Ticket queue <span aria-live="polite">{filtered.length}</span>
            </h2>
            <div className="search">
              <Search size={17} />
              <input
                type="search"
                aria-label="Search tickets"
                placeholder="Search tickets…"
                value={q}
                onChange={(e) => change(Q)(e.target.value)}
              />
            </div>
            <Select
              items={[
                "All statuses",
                ...new Set([...states.slice(1), ...rows.map((r) => r.status)]),
              ]}
              value={status}
              change={change(S)}
            />
            <Select
              items={["All categories", ...cats]}
              value={cat}
              change={change(C)}
            />
            <button
              className="clearFilters"
              onClick={reset}
              disabled={
                !q && status === "All statuses" && cat === "All categories"
              }
            >
              <X size={15} />
              Clear filters
            </button>
            <button
              className="refresh"
              aria-label="Refresh tickets"
              title="Refresh tickets"
              disabled={loading}
              onClick={() => {
                P(0);
                load();
              }}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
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
              <tbody key={JSON.stringify([page, status, cat])}>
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
              onClick={() => P(page - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            {page + 1}
            <button
              aria-label="Next page"
              disabled={start + 8 >= filtered.length}
              onClick={() => P(page + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </footer>
        </div>
      </main>
      {ticket && (
        <Modal
          key={ticket.name}
          t={ticket}
          close={() => T(null)}
          done={(t) => {
            T(t);
            load();
          }}
        />
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
