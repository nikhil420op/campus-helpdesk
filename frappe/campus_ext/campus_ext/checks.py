"""Run via bench execute on a demo site. Roll back all temporary writes."""
from unittest.mock import patch

import frappe

from campus_ext.api import change_status, create_ticket, detail


def rollback_check():
    ticket = None
    try:
        ticket = create_ticket("Rollback check", "Temporary test", "Email", "test@example.edu")["name"]
        change_status(ticket, "In Progress")
        before = detail(ticket)
        frappe.db.savepoint("before_resolution")
        history = type(frappe.get_doc("HD Ticket", ticket).campus_history[0])

        def fail_insert(self, *args, **kwargs):
            assert frappe.db.get_value("HD Ticket", ticket, "status") == "Resolved"
            raise RuntimeError("Simulated child insert failure")

        with patch.object(history, "db_insert", fail_insert):
            try:
                change_status(ticket, "Resolved", "Should not persist")
            except RuntimeError as exc:
                assert str(exc) == "Simulated child insert failure"
                frappe.db.rollback(save_point="before_resolution")
            else:
                raise AssertionError("Expected a failed insert")

        assert detail(ticket) == before
        assert not frappe.db.get_value("HD Ticket", ticket, "resolution_details")
    finally:
        frappe.db.rollback()
    assert not frappe.db.exists("HD Ticket", ticket)
    return "PASS: status, history and note rolled back; temporary ticket removed"


def count_tickets():
    return frappe.db.count("Campus Status History", {"parenttype": "HD Ticket", "idx": 1})
