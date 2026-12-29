import io
import os
import unittest
from unittest.mock import patch

from backend.server import call


@patch.dict(os.environ, FRAPPE_URL="http://localhost", FRAPPE_SITE="demo",
            FRAPPE_API_KEY="test", FRAPPE_API_SECRET="test")
class SubmissionTests(unittest.TestCase):
    @patch("backend.server.build_opener")
    def test_uncertain_submission(self, opener):
        send = opener.return_value.open
        for result in (TimeoutError(), io.BytesIO(b"null"), io.BytesIO(b"{}"),
                       io.BytesIO(b'{"message":{}}')):
            with self.subTest(result=result):
                send.reset_mock()
                send.side_effect = [result]
                code, body = call("create_ticket", {"subject": "Login issue"}, write=True)
                self.assertEqual(code, 502)
                self.assertIn("Check with support before submitting again", body["error"])
                send.assert_called_once()

    @patch("backend.server.build_opener")
    def test_confirmed_submission(self, opener):
        opener.return_value.open.return_value = io.BytesIO(b'{"message":{"name":"0042"}}')
        self.assertEqual(call("create_ticket", {"subject": "Login issue"}, write=True),
                         (200, {"name": "0042"}))
