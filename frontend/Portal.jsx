import ThemeSwitch from "./ThemeSwitch";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Copy,
  GraduationCap,
  Hash,
  LayoutDashboard,
  LoaderCircle,
  Mail,
  Send,
  ShieldCheck,
  SquarePen,
  Ticket,
  X,
} from "lucide-react";
import Skyline from "./Skyline";
import { api, date, Badge } from "./tickets";

const questions = [
  [
    "What should I include in my report?",
    "Name the app and device, describe what you tried, and include the exact error message. Leave out passwords and verification codes.",
  ],
  [
    "Where can I find my ticket ID?",
    "Your ticket ID appears on the confirmation screen after you submit. Copy it before leaving the page so you can check back later.",
  ],
  [
    "How do I know my issue is resolved?",
    "Check your ticket ID here. When the status changes to Resolved, you can read the support team’s resolution note below the timeline.",
  ],
];

function Questions() {
  const [open, setOpen] = useState(-1);
  return (
    <div className="questions">
      <h2>
        <CircleHelp size={19} />
        Common questions
      </h2>
      {questions.map(([q, a], i) => (
        <div key={q} className="question">
          <button
            type="button"
            aria-expanded={open === i}
            aria-controls={"answer" + i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            {q}
            <ChevronDown size={17} />
          </button>
          <div id={"answer" + i} aria-hidden={open !== i} className="answer">
            <div>
              <p>{a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Notice({ children, id }) {
  return children ? (
    <div className="notice" role="alert" id={id}>
      <CircleAlert size={15} />
      {children}
    </div>
  ) : null;
}

function Report({ done, returning }) {
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [length, setLength] = useState(0);
  const formRef = useRef(null);

  async function load() {
    setLoadError(false);
    try {
      setCategories(await api("/categories"));
    } catch {
      setLoadError(true);
    }
  }
  useEffect(() => {
    load();
    if (returning) formRef.current.elements.title.focus();
  }, []);
  function clearError(e) {
    const name = e.target.name;
    if (errors[name]) setErrors({ ...errors, [name]: "" });
    setMessage("");
  }
  function field(name) {
    return {
      name,
      id: name,
      required: true,
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? name + "Error" : undefined,
    };
  }

  async function submit(e) {
    e.preventDefault();
    if (sending || !categories.length) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const invalid = {};
    if (!data.title.trim()) invalid.title = "Give your issue a short title.";
    if (!data.category) invalid.category = "Choose a category.";
    if (
      !data.email.trim() ||
      !form.elements.email.validity.valid ||
      !/\..+$/.test(data.email.split("@")[1] || "")
    )
      invalid.email = "Enter a valid email address.";
    if (!data.description.trim())
      invalid.description = "Describe what happened.";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      form.elements[first].focus();
      return;
    }
    setSending(true);
    try {
      done(await api("", data));
    } catch (err) {
      setMessage(
        err.message ||
          "Unable to submit right now. Your entries are still here.",
      );
      setSending(false);
    }
  }

  return (
    <form
      className="paper report"
      onSubmit={submit}
      noValidate
      ref={formRef}
      onChange={clearError}
      aria-busy={sending}
    >
      <div className="heading">
        <h2>
          <span className="seal">
            <SquarePen size={20} />
          </span>
          Report an issue
        </h2>
        <small>All fields required</small>
      </div>
      <fieldset disabled={sending}>
        <div className="wide">
          <label htmlFor="title">Issue title</label>
          <input
            {...field("title")}
            maxLength={140}
            placeholder="e.g. Portal sign-in fails"
          />
          <Notice id="titleError">{errors.title}</Notice>
        </div>
        <div>
          <label htmlFor="category">Category</label>
          <div className="control">
            <select
              {...field("category")}
              defaultValue=""
              disabled={!categories.length}
            >
              <option value="" disabled>
                {loadError
                  ? "Categories unavailable"
                  : categories.length
                    ? "Select a category"
                    : "Loading categories…"}
              </option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <ChevronDown size={17} />
          </div>
          {loadError && (
            <button type="button" className="retry" onClick={load}>
              Retry loading categories
            </button>
          )}
          <Notice id="categoryError">{errors.category}</Notice>
        </div>
        <div>
          <label htmlFor="email">Your email</label>
          <div className="control leading">
            <Mail size={17} />
            <input
              {...field("email")}
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="you@example.edu"
            />
          </div>
          <Notice id="emailError">{errors.email}</Notice>
        </div>
        <div className="wide">
          <label htmlFor="description">Description</label>
          <textarea
            {...field("description")}
            maxLength={10000}
            onChange={(e) => setLength(e.target.value.length)}
            placeholder="What happened? Include the app name and any error messages."
          />
          {length >= 9500 && (
            <small>{10000 - length} characters remaining</small>
          )}
          <Notice id="descriptionError">{errors.description}</Notice>
        </div>
      </fieldset>
      <Notice>{message}</Notice>
      <div className="actions">
        <small>
          <ShieldCheck size={17} />
          Keep passwords and codes private.
        </small>
        <button className="sendTicket" disabled={sending || !categories.length}>
          {sending ? (
            <>
              <LoaderCircle className="spin" size={17} />
              Submitting…
            </>
          ) : (
            <>
              <Send size={17} />
              Submit ticket
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function TrackingResult({ ticket }) {
  return (
    <div className="summary">
      <div className="heading">
        <h3>Ticket #{ticket.name}</h3>
        <Badge s={ticket.status} />
      </div>
      {ticket.history.length > 0 && (
        <ol>
          {ticket.history.map((h, i) => (
            <li key={i}>
              <strong>{h.status}</strong>
              <small>{date(h.time, true)}</small>
            </li>
          ))}
        </ol>
      )}
      {ticket.status === "Resolved" && (
        <div className="resolution">
          <strong>
            <CircleCheck size={18} />
            Resolution note from support
          </strong>
          <p>
            {ticket.resolutionNote ||
              "No resolution note was recorded for this ticket."}
          </p>
        </div>
      )}
    </div>
  );
}

function Tracker({ initial }) {
  const [id, setId] = useState(initial);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);

  function change(value) {
    setId(value.replace(/^\s*#\s*/, ""));
    setResult(null);
    setError("");
  }
  async function check(e) {
    e.preventDefault();
    if (busy) return;
    const key = id.trim();
    setError("");
    if (!/^[0-9]{1,20}$/.test(key)) {
      setError("Enter the numbers from your ticket ID.");
      input.current.focus();
      return;
    }
    setBusy(true);
    try {
      setResult(await api("/" + key + "/tracking"));
    } catch (err) {
      setResult(null);
      setError(
        err.message === "Ticket not found."
          ? "Ticket not found. Check the ID on your receipt."
          : "Unable to check this ticket. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="paper lookup">
      <h2>
        <span className="seal">
          <Ticket size={22} />
        </span>
        Track a ticket
      </h2>
      <p>Use your ticket ID to check for updates.</p>
      <form onSubmit={check} aria-busy={busy}>
        <label className="srOnly" htmlFor="trackingId">
          Ticket ID
        </label>
        <div className="control leading">
          <Hash size={17} />
          <input
            ref={input}
            id="trackingId"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Enter ticket ID"
            value={id}
            readOnly={busy}
            aria-invalid={!!error}
            aria-describedby={error ? "lookupError" : undefined}
            onChange={(e) => change(e.target.value)}
          />
          {id && !busy && (
            <button
              type="button"
              className="erase"
              aria-label="Clear ticket ID"
              onClick={() => {
                change("");
                input.current.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <Notice id="lookupError">{error}</Notice>
        <button className="lookupButton" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={17} />
              Checking…
            </>
          ) : (
            <>
              Check status
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {result && <TrackingResult ticket={result} />}
      </div>
    </div>
  );
}

function Receipt({ ticket, another, track }) {
  const [copyState, setCopy] = useState("");
  const heading = useRef(null);
  const timer = useRef(null);
  useEffect(() => {
    heading.current.focus();
    return () => clearTimeout(timer.current);
  }, []);
  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText("#" + ticket.name);
      setCopy("Copied");
      timer.current = setTimeout(() => setCopy(""), 2200);
    } catch {
      setCopy("manual");
    }
  }
  return (
    <div className="paper confirmation">
      <CircleCheck size={48} />
      <h2 ref={heading} tabIndex={-1}>
        Ticket submitted
      </h2>
      <p>
        Save this ID to check your status and read the support team’s response.
      </p>
      <div className="stub">
        <div>
          <small>Ticket ID</small>
          <strong>#{ticket.name}</strong>
        </div>
        <button type="button" onClick={copy} aria-live="polite">
          {copyState === "Copied" ? (
            <>
              <Check size={16} />
              Copied
            </>
          ) : (
            <>
              <Copy size={16} />
              Copy ID
            </>
          )}
        </button>
      </div>
      {copyState === "manual" && (
        <p role="status">Select the ticket ID above to copy it manually.</p>
      )}
      <h3>{ticket.subject}</h3>
      <p>
        {ticket.ticket_type} · {ticket.raised_by}
      </p>
      <div className="nextActions">
        <button className="sendTicket" onClick={another}>
          Submit another ticket
        </button>
        <button className="mobileTrack" onClick={track}>
          Track ticket
        </button>
      </div>
    </div>
  );
}

export default function Portal() {
  const [ticket, setTicket] = useState(null);
  const [mode, setMode] = useState("report");
  const [returning, setReturning] = useState(false);
  function created(data) {
    setTicket(data);
    setMode("report");
  }
  function goToReport(e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (ticket) {
      setReturning(true);
      setTicket(null);
    } else document.getElementById("title")?.focus();
    setMode("report");
  }
  return (
    <div className="userPage">
      <header>
        <div className="frame">
          <div className="brand">
            <b>
              <GraduationCap size={27} />
            </b>
            Campus Helpdesk
          </div>
          <div className="portalTools"><nav>
            <a href="/submit" aria-current="page" onClick={goToReport}>
              <SquarePen size={16} />
              Submit a ticket
            </a>
            <a href="/support">
              <LayoutDashboard size={16} />
              <span>
                Support<span className="longLink"> dashboard</span>
              </span>
            </a>
          </nav><ThemeSwitch /></div>
        </div>
      </header>
      <main>
        <div className="welcome">
          <div className="frame">
            <div className="intro">
              <h1>
                How can we <em>help?</em>
              </h1>
              <p>Report a software issue or check the status of a ticket.</p>
            </div>
            <Skyline />
          </div>
        </div>
        <div className="frame">
          <div
            className="modeSwitch"
            aria-label="Ticket actions"
            role="group"
            data-active={mode}
          >
            <button
              type="button"
              aria-pressed={mode === "report"}
              onClick={() => setMode("report")}
            >
              <SquarePen size={16} />
              {ticket ? "Receipt" : "Report issue"}
            </button>
            <button
              type="button"
              aria-pressed={mode === "track"}
              onClick={() => setMode("track")}
            >
              <Ticket size={17} />
              Track ticket
            </button>
          </div>
          <div className="workspace" data-active={mode}>
            <div className="entry">
              {ticket ? (
                <Receipt
                  ticket={ticket}
                  another={() => {
                    setTicket(null);
                    setReturning(true);
                  }}
                  track={() => setMode("track")}
                />
              ) : (
                <Report done={created} returning={returning} />
              )}
            </div>
            <aside>
              <Tracker
                key={ticket?.name || "initial"}
                initial={ticket?.name || ""}
              />
            </aside>
            <Questions />
          </div>
        </div>
      </main>
    </div>
  );
}
