"""Test on kontrolu payload dogrulamasi icin birim testleri.

Calistirma: python3 -m unittest tests.test_precheck -v
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class NormalizePrecheckTests(unittest.TestCase):
    def test_requires_known_test_type(self):
        self.assertIsNone(server.normalize_precheck({"status": "reviewed"}, ""))
        self.assertIsNone(server.normalize_precheck({"status": "reviewed"}, "bogus"))
        self.assertIsNone(server.normalize_precheck(None, "continuity"))
        self.assertIsNone(server.normalize_precheck("reviewed", "continuity"))

    def test_requires_known_status(self):
        self.assertIsNone(server.normalize_precheck({"status": "done"}, "continuity"))
        self.assertIsNone(server.normalize_precheck({}, "continuity"))

    def test_reviewed_payload_is_kept(self):
        out = server.normalize_precheck(
            {"status": "Reviewed", "checked": ["continuity.1", "continuity.2"], "total": 4},
            "continuity",
        )
        self.assertEqual(
            out,
            {
                "testType": "continuity",
                "status": "reviewed",
                "checked": ["continuity.1", "continuity.2"],
                "total": 4,
            },
        )

    def test_skipped_payload_has_no_checks(self):
        out = server.normalize_precheck(
            {"status": "skipped", "checked": [], "total": 4}, "insulation"
        )
        self.assertEqual(out["status"], "skipped")
        self.assertEqual(out["checked"], [])

    def test_total_is_clamped_and_type_checked(self):
        out = server.normalize_precheck(
            {"status": "reviewed", "checked": None, "total": 99}, "continuity"
        )
        self.assertEqual(out["total"], 20)
        out = server.normalize_precheck(
            {"status": "reviewed", "checked": [], "total": True}, "continuity"
        )
        self.assertEqual(out["total"], 0)

    def test_checked_entries_are_sanitized(self):
        out = server.normalize_precheck(
            {"status": "reviewed", "checked": ["continuity.1", "", 7, "continuity.2"], "total": 4},
            "continuity",
        )
        self.assertEqual(out["checked"], ["continuity.1", "7", "continuity.2"])


if __name__ == "__main__":
    unittest.main()
