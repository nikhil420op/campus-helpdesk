"""Frappe commits successful POSTs and rolls back exceptions at request end."""
import html
import re

import frappe
from frappe.utils import escape_html, now_datetime

NEXT_STATUS = {"Open": "In Progress", "In Progress": "Resolved"}
TYPES = ("Account Access", "Email", "LMS", "Software Installation", "Bug", "Incident", "Question")
SUMMARY = ("name", "subject", "raised_by", "ticket_type", "status", "creation")


def _agent():
    frappe.only_for("Agent")


def _plain(value):
    text = re.sub(r"(?i)<br\s*/?>|</p>", "\n", value or "")
    return html.unescape(re.sub("<[^>]*>", "", text)).strip()


def _load(ticket, write=False):
    doc = frappe.get_doc("HD Ticket", ticket, for_update=write)
    doc.check_permission("write" if write else "read")
    if not doc.campus_history:
        # Leave Helpdesk onboarding and unrelated tickets outside the campus demo.
        frappe.throw("Not a campus ticket", frappe.DoesNotExistError)
    return doc


def _events(doc, notes=False):
    events = []
    for row in doc.campus_history:
        event = {"status": row.to_status, "time": row.changed_at}
        if notes and row.to_status == "Resolved":
            event["note"] = row.note
        events.append(event)
    return events


def _detail(doc):
    return dict(name=str(doc.name), subject=doc.subject, description=_plain(doc.description),
                ticket_type=doc.ticket_type, raised_by=doc.raised_by, status=doc.status,
                history=_events(doc, notes=True))


@frappe.whitelist(methods=["GET"])
def categories():
    _agent()
    enabled = frappe.get_list("HD Ticket Type", filters={"disabled": 0},
                              pluck="name", limit_page_length=0)
    return [name for name in TYPES if name in enabled]


@frappe.whitelist(methods=["GET"])
def list_tickets():
    _agent()
    # The child table identifies campus records without hard-coded site-specific IDs.
    ids = frappe.get_all("Campus Status History", filters={"parenttype": "HD Ticket", "idx": 1},
                         pluck="parent", limit_page_length=0)
    rows = frappe.get_list(
        "HD Ticket", fields=list(SUMMARY), filters={"name": ["in", ids]},
        order_by="creation desc, name desc", limit_page_length=0,
    ) if ids else []
    return {"tickets": rows, "categories": list(dict.fromkeys(categories() + [t.ticket_type for t in rows]))}


@frappe.whitelist(methods=["GET"])
def detail(ticket: str):
    _agent()
    return _detail(_load(ticket))


@frappe.whitelist(methods=["GET"])
def track(ticket: str):
    _agent()
    doc = _load(ticket)
    result = dict(name=str(doc.name), status=doc.status, history=_events(doc))
    if doc.status == "Resolved":
        result["resolutionNote"] = doc.campus_history[-1].note
    return result


@frappe.whitelist(methods=["POST"])
def create_ticket(subject: str, description: str, ticket_type: str, raised_by: str):
    _agent()
    if ticket_type not in categories():
        frappe.throw("Unknown ticket type")
    doc = frappe.get_doc({
        "doctype": "HD Ticket",
        "subject": subject,
        "description": escape_html(description).replace("\n", "<br>"),
        "ticket_type": ticket_type,
        "raised_by": raised_by,
        "status": "Open",
        "campus_history": [{"to_status": "Open", "changed_at": now_datetime()}],
    })
    doc.insert()
    return dict(name=str(doc.name), subject=doc.subject,
                ticket_type=doc.ticket_type, raised_by=doc.raised_by)


@frappe.whitelist(methods=["POST"])
def change_status(ticket: str, to_status: str, note: str = ""):
    _agent()
    # Check the current row under a lock even if the browser showed a valid next step.
    doc = _load(ticket, write=True)
    if NEXT_STATUS.get(doc.status) != to_status:
        frappe.throw("Invalid status transition")
    note = note.strip() if to_status == "Resolved" else ""
    if to_status == "Resolved" and not note:
        frappe.throw("A resolution note is required")
    doc.append("campus_history", {
        "from_status": doc.status,
        "to_status": to_status,
        "changed_at": now_datetime(),
        "note": note,
    })
    doc.status = to_status
    if note:
        doc.resolution_details = escape_html(note)
    doc.save()
    return _detail(doc)
