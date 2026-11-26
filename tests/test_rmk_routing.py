"""Ramak kala bildirimlerinin yalnız İş Sağlığı ve Güvenliği birimine gitmesi.

Calistirma: python3 -m unittest tests.test_rmk_routing -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeRmkHandler:
    def __init__(self, row, body):
        self.row = row
        self.body = body
        self.sent = []

    def active_staff_row(self):
        return self.row

    def report_rate_ok(self, key):
        return True

    def read_json(self, limit=server.MAX_BODY):
        return self.body

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    handle_near_miss = server.ProfesörHandler.handle_near_miss

    @property
    def result(self):
        return self.sent[-1]


class RmkRoutingTests(unittest.TestCase):
    BODY = {
        "title": "Kaygan zemin",
        "description": "Alt montaj koridorunda yağ birikintisi vardi.",
        "hazard": "slip",
        "location": "Alt montaj",
    }

    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()
        self.add_staff("s1", "Ayse Kaya", department="Alt montaj")
        self.add_staff(
            "isg1", "Kemal Ucar", department="İş Sağlığı ve Güvenliği"
        )
        self.add_staff(
            "isg2", "Derya Sahin", department="İş Sağlığı ve Güvenliği"
        )
        self.add_staff(
            "isgadmin",
            "Burak Aslan",
            department="İş Sağlığı ve Güvenliği",
            role="unit_admin",
        )
        self.add_staff("boss", "Kalite Muduru", department="Kalite", role="admin")

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def add_staff(self, staff_id, name, department, role="staff"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, first_name, last_name, department, "
                "role, status, created_at, registered_at, approved_at, last_seen) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                (
                    staff_id,
                    name,
                    name.split(" ")[0],
                    name.split(" ")[-1],
                    department,
                    role,
                    "active",
                    now,
                    now,
                    now,
                    now,
                ),
            )

    def submit(self, staff_id="s1"):
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM staff WHERE id = ?", (staff_id,)
            ).fetchone()
        handler = FakeRmkHandler(row, dict(self.BODY))
        handler.handle_near_miss()
        return handler.result

    def notices(self):
        with server.db_connect() as conn:
            return [
                dict(row)
                for row in conn.execute(
                    "SELECT staff_id, title FROM notices WHERE kind = 'near_miss'"
                )
            ]

    def test_notices_go_only_to_isg_unit(self):
        data, status = self.submit()
        self.assertEqual(status, 200)
        self.assertTrue(data["ok"])
        self.assertTrue(data["routed"])
        self.assertEqual(data["status"], "open")
        self.assertEqual(data["notified"], 3)
        self.assertEqual(data["ownerName"], "Burak Aslan")
        recipients = {notice["staff_id"] for notice in self.notices()}
        self.assertEqual(recipients, {"isg1", "isg2", "isgadmin"})
        self.assertTrue(
            all(
                notice["title"] == "Ramak kala · İSG değerlendirmesi"
                for notice in self.notices()
            )
        )

    def test_without_isg_unit_no_admin_broadcast(self):
        with server.db_connect() as conn:
            conn.execute("DELETE FROM staff WHERE department LIKE '%Güvenli%'")
        data, status = self.submit()
        self.assertEqual(status, 200)
        self.assertFalse(data["routed"])
        self.assertEqual(data["status"], "new")
        self.assertEqual(data["notified"], 0)
        self.assertEqual(data["ownerName"], "")
        self.assertEqual(self.notices(), [])

    def test_record_owner_is_isg_unit_admin(self):
        data, _ = self.submit()
        with server.db_connect() as conn:
            record = conn.execute(
                "SELECT owner_id, status FROM near_misses WHERE id = ?",
                (data["id"],),
            ).fetchone()
        self.assertEqual(record["owner_id"], "isgadmin")
        self.assertEqual(record["status"], "open")


if __name__ == "__main__":
    unittest.main()
