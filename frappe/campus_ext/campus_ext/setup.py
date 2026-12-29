"""Local installation helpers. None is exposed as an HTTP method."""
import os

import frappe

from campus_ext.api import TYPES, change_status, create_ticket

AGENT = "campus-api@example.edu"


def configure():
    for name in TYPES:
        if not frappe.db.exists("HD Ticket Type", name):
            frappe.new_doc("HD Ticket Type", description=name).insert(set_name=name)
    if not frappe.db.exists("HD Ticket Status", "In Progress"):
        frappe.get_doc(dict(doctype="HD Ticket Status", label_agent="In Progress",
                            category="Open", color="Amber", enabled=1)).insert()
    status = frappe.get_doc("HD Ticket Status", "In Progress")
    if not status.enabled or status.category != "Open":
        frappe.throw("Enable In Progress in the Open category before continuing.")

    if not frappe.db.exists("User", AGENT):
        frappe.get_doc(dict(doctype="User", email=AGENT, first_name="Campus API",
                            send_welcome_email=0, enabled=1)).insert()
    user = frappe.get_doc("User", AGENT)
    user.add_roles("Agent")
    user.api_key = os.environ["FRAPPE_API_KEY"]
    user.api_secret = os.environ["FRAPPE_API_SECRET"]
    user.save()


def seed():
    samples = [
        ("VPN disconnects in lectures", "Access drops every ten minutes.", "Incident", "maya", 0, ""),
        ("Cannot activate MATLAB", "License expired in Lab 4.", "Software Installation", "eli", 1, ""),
        ("Calendar invites missing", "New events are missing.", "Email", "sara", 2,
         "Reset calendar sync and verified that invitations arrive."),
        ("Grades missing", "My biology grades disappeared.", "LMS", "omar", 0, ""),
        ("Sign-in loop", "The portal redirects me back to sign-in.", "Account Access", "sam", 1, ""),
        ("Quiz page freezes", "The quiz stops after question two.", "LMS", "alex", 2,
         "Repaired the broken question and tested the quiz."),
    ]
    for title, body, category, student, stage, note in samples:
        email = student + "@example.edu"
        if frappe.db.exists("HD Ticket", dict(subject=title, raised_by=email)):
            continue
        ticket = create_ticket(title, body, category, email)["name"]
        if stage:
            change_status(ticket, "In Progress")
        if stage == 2:
            change_status(ticket, "Resolved", note)
