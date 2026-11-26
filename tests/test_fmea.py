"""FMEA RPN, bant ve payload dogrulamasi icin birim testleri.

Calistirma: python3 -m unittest tests.test_fmea -v
"""

import os
import sqlite3
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


def staff_conn():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        "CREATE TABLE staff (id TEXT PRIMARY KEY, name TEXT, status TEXT)"
    )
    conn.execute("INSERT INTO staff VALUES ('u1', 'Ayse', 'active')")
    return conn


class FmeaScoreTests(unittest.TestCase):
    def test_accepts_one_to_ten(self):
        self.assertEqual(server.fmea_score(1), 1)
        self.assertEqual(server.fmea_score(10), 10)
        self.assertEqual(server.fmea_score("7"), 7)

    def test_rejects_out_of_range_and_bad_types(self):
        self.assertEqual(server.fmea_score(0), 0)
        self.assertEqual(server.fmea_score(11), 0)
        self.assertEqual(server.fmea_score(-3), 0)
        self.assertEqual(server.fmea_score(None), 0)
        self.assertEqual(server.fmea_score("x"), 0)
        self.assertEqual(server.fmea_score(True), 0)

    def test_band_thresholds(self):
        self.assertEqual(server.fmea_band(0), "none")
        self.assertEqual(server.fmea_band(39), "low")
        self.assertEqual(server.fmea_band(40), "medium")
        self.assertEqual(server.fmea_band(99), "medium")
        self.assertEqual(server.fmea_band(100), "high")
        self.assertEqual(server.fmea_band(199), "high")
        self.assertEqual(server.fmea_band(200), "critical")

    def test_optional_day_blank_is_zero(self):
        self.assertEqual(server.fmea_optional_day(""), 0)
        self.assertEqual(server.fmea_optional_day(None), 0)
        self.assertEqual(server.fmea_optional_day(0), 0)
        self.assertGreater(server.fmea_optional_day("2026-11-20"), 0)


class FmeaRowPayloadTests(unittest.TestCase):
    def setUp(self):
        self.conn = staff_conn()

    def tearDown(self):
        self.conn.close()

    def base(self):
        return {
            "stepNo": 10,
            "processStep": "Alt montaj",
            "failureMode": "Sarim kisa devresi",
            "effect": "Süreklilik sapması",
            "cause": "Iletken hasari",
            "severity": 8,
            "occurrence": 5,
            "detection": 3,
            "existingControl": "Süreklilik testi",
            "recommendedAction": "Ara kontrol ekle",
            "actionOwnerId": "u1",
            "actionDue": "2026-12-01",
            "actionStatus": "open",
        }

    def test_rpn_is_computed_from_scores(self):
        data, error = server.fmea_row_payload(self.conn, self.base())
        self.assertEqual(error, "")
        self.assertEqual(data["rpn"], 120)
        self.assertEqual(data["action_owner_name"], "Ayse")
        self.assertGreater(data["action_due"], 0)

    def test_required_text_fields(self):
        body = self.base()
        body["effect"] = ""
        data, error = server.fmea_row_payload(self.conn, body)
        self.assertIsNone(data)
        self.assertIn("Etki", error)
        body = self.base()
        body["failureMode"] = " "
        data, error = server.fmea_row_payload(self.conn, body)
        self.assertIsNone(data)

    def test_scores_are_required(self):
        for key in ("severity", "occurrence", "detection"):
            body = self.base()
            body[key] = 0
            data, error = server.fmea_row_payload(self.conn, body)
            self.assertIsNone(data)
            self.assertIn("1–10", error)

    def test_unknown_action_status_falls_back_to_open(self):
        body = self.base()
        body["actionStatus"] = "waiting"
        data, error = server.fmea_row_payload(self.conn, body)
        self.assertEqual(error, "")
        self.assertEqual(data["action_status"], "open")

    def test_unknown_owner_is_rejected(self):
        body = self.base()
        body["actionOwnerId"] = "ghost"
        data, error = server.fmea_row_payload(self.conn, body)
        self.assertIsNone(data)
        self.assertIn("Aksiyon sahibi", error)

    def test_blank_owner_is_allowed(self):
        body = self.base()
        body["actionOwnerId"] = ""
        data, error = server.fmea_row_payload(self.conn, body)
        self.assertEqual(error, "")
        self.assertEqual(data["action_owner_id"], "")

    def test_row_dict_maps_band(self):
        row = {
            "id": 1,
            "study_id": 2,
            "step_no": 10,
            "process_step": "Alt montaj",
            "failure_mode": "Kisa devre",
            "effect": "Süreklilik",
            "cause": "Hasar",
            "severity": 8,
            "occurrence": 5,
            "detection": 5,
            "rpn": 200,
            "existing_control": "Test",
            "recommended_action": "Kontrol",
            "action_owner_id": "u1",
            "action_owner_name": "Ayse",
            "action_due": 0,
            "action_status": "open",
            "updated_at": 1,
        }

        class FakeRow(dict):
            def keys(self):
                return list(super().keys())

        item = server.fmea_row_dict(FakeRow(row))
        self.assertEqual(item["band"], "critical")
        self.assertEqual(item["studyId"], 2)


class FmeaStudyPayloadTests(unittest.TestCase):
    def setUp(self):
        self.conn = staff_conn()

    def tearDown(self):
        self.conn.close()

    def test_title_and_process_required(self):
        data, error = server.fmea_study_payload(
            self.conn, {"title": "A", "process": "Alt montaj"}
        )
        self.assertIsNone(data)
        self.assertIn("başlığı", error)
        data, error = server.fmea_study_payload(
            self.conn, {"title": "Alt montaj FMEA", "process": ""}
        )
        self.assertIsNone(data)
        self.assertIn("Süreç", error)

    def test_owner_is_validated(self):
        data, error = server.fmea_study_payload(
            self.conn,
            {"title": "Alt montaj FMEA", "process": "Alt montaj", "ownerId": "ghost"},
        )
        self.assertIsNone(data)
        data, error = server.fmea_study_payload(
            self.conn, {"title": "Alt montaj FMEA", "process": "Alt montaj", "ownerId": "u1"}
        )
        self.assertEqual(error, "")
        self.assertEqual(data["owner_name"], "Ayse")

    def test_partial_update_keeps_current_values(self):
        data, error = server.fmea_study_payload(
            self.conn,
            {"note": "Revizyon notu"},
            {
                "title": "Alt montaj FMEA",
                "process": "Alt montaj",
                "department": "Üretim",
                "note": "",
                "owner_id": "u1",
                "owner_name": "Ayse",
            },
        )
        self.assertEqual(error, "")
        self.assertEqual(data["title"], "Alt montaj FMEA")
        self.assertEqual(data["department"], "Üretim")
        self.assertEqual(data["note"], "Revizyon notu")
        self.assertEqual(data["owner_id"], "u1")


if __name__ == "__main__":
    unittest.main()
