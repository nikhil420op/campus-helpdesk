"""Each POST request is one database transaction: ticket and history save together
or not at all. Do not call frappe.db.commit() in this file."""
import frappe
from frappe.utils import escape_html, now_datetime

NEXT_STATUS = {"Open": "In Progress", "In Progress": "Resolved"}


@frappe.whitelist(methods=["POST"])
def create_ticket(subject: str, description: str, ticket_type: str, raised_by: str):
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
    return {"name": str(doc.name)}


@frappe.whitelist(methods=["POST"])
def change_status(ticket: str, to_status: str, note: str = ""):
    # for_update locks the row, so two simultaneous requests cannot both pass
    doc = frappe.get_doc("HD Ticket", ticket, for_update=True)
    doc.check_permission("write")

    if NEXT_STATUS.get(doc.status) != to_status:
        frappe.throw(f"Cannot move from {doc.status} to {to_status}")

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
    return {"name": str(doc.name), "status": doc.status}
