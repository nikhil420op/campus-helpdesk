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
        ("Library proxy denies journal access", "My staff login works on campus but returns access denied from home.", "Account Access", "leena", 0, ""),
        ("Lab timetable exports duplicate classes", "Importing the physics timetable into Calendar duplicates every Friday practical.", "Bug", "dev", 1, ""),
        ("Where can I download my transcript?", "I need a signed digital copy for an internship application.", "Question", "mia", 2,
         "Shared the Academic Records export steps and confirmed the signed PDF downloaded."),
        ("Thesis attachments stuck in outbox", "A 6 MB PDF stays queued in webmail even after signing in again.", "Email", "ria", 0, ""),
        ("Lecture capture service unavailable", "Both lecture halls in Block C show a service timeout when starting a recording.", "Incident", "arun", 1, ""),
        ("RStudio cannot find R", "The statistics lab image opens RStudio but reports no R installation.", "Software Installation", "nina", 2,
         "Corrected the R executable path in the lab image and ran a sample regression."),
        ("Attendance export omits last row", "The CSV for CS204 has 39 names while the register shows 40.", "Bug", "ira", 0, ""),
        ("Can teaching assistants publish quizzes?", "I need to schedule a practice quiz for the evening section without releasing grades.", "Question", "dan", 1, ""),
        ("Research drive missing after transfer", "My new department folder is missing from the staff portal.", "Account Access", "sana", 2,
         "Synced the approved department membership and confirmed access to the research folder."),
        ("Lecture captions still processing", "Monday's economics recording plays but captions have been pending for two days.", "LMS", "noah", 1, ""),
        ("QGIS missing from virtual lab", "The geography practical requires QGIS but it is absent from the application list.", "Software Installation", "asha", 0, ""),
        ("Room booking page times out", "The library booking system times out for everyone at the circulation desk.", "Incident", "zoe", 2,
         "Restarted the stalled booking worker and verified a reservation and cancellation."),
        ("Department mailing list rejects posts", "My faculty address receives announcements but cannot send to the seminar list.", "Email", "kiran", 1, ""),
        ("Fee receipt shows wrong semester", "The PDF shows last semester even though the payment history is correct.", "Bug", "liam", 2,
         "Updated the receipt template to use the payment term and verified the regenerated PDF."),
        ("How do I share a reading list?", "Can I share my library reading list with my seminar group without granting edit access?", "Question", "tara", 0, ""),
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
