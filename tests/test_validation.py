"""Run from the repository root with python -m unittest discover -s tests."""
import unittest

from backend.server import validate


class ValidationTests(unittest.TestCase):
    valid = dict(title="Quiz fails", category="LMS", email="sam@example.edu", description="Blank page")

    def test_frappe_field_mapping(self):
        self.assertEqual(validate(self.valid), dict(subject="Quiz fails", ticket_type="LMS",
                         raised_by="sam@example.edu", description="Blank page"))

    def test_required(self):
        for field in self.valid:
            for value in (None, " ", 123):
                with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                    validate({**self.valid, field: value})

    def test_email(self):
        for value in ("sam", "@example.edu", "sam@localhost", "sam..q@example.edu", "x y@z.com"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate(dict(self.valid, email=value))

    def test_status(self):
        for data in ({"status": "Open"}, {"status": "Resolved"},
                     {"status": "Resolved", "note": "   "}, {"status": "Closed"}):
            with self.subTest(data=data), self.assertRaises(ValueError):
                validate(data, True)
        self.assertEqual(validate(dict(status="Resolved", note=" Fixed "), True)["note"], "Fixed")
