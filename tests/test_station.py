"""İş istasyonu (personel ana ekranı) kapsam ve sayaç testleri.

Calistirma: python3 -m unittest tests.test_station -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeStationHandler:
    def __init__(self, row):
        self.row = row
        self.sent = []

    def current_staff(self, conn):
        return self.row

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    active_staff_row = server.ProfesörHandler.active_staff_row
    handle_my_station = server.ProfesörHandler.handle_my_station

    @property
    def result(self):
        return self.sent[-1]


class StationBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def add_staff(
        self, staff_id, name, department="Test", role="staff", status="active", unit=""
    ):
        key = server.unit_scope_key(unit) if unit else ""
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, first_name, last_name, department, "
                "role, status, unit_scope, unit_scope_key, created_at, "
                "registered_at, approved_at, last_seen) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    staff_id,
                    name,
                    name.split(" ")[0],
                    name.split(" ")[-1],
                    department,
                    role,
                    status,
                    unit,
                    key,
                    now,
                    now,
                    now,
                    now,
                ),
            )

    def add_nc(self, title, owner, staff="s1", status="open", closed=False):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO nonconformities(staff_id, staff_name, department, "
                "category, title, owner_id, owner_name, due_at, status, "
                "created_at, closed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                (
                    staff,
                    "Calisan",
                    "Test",
                    "test",
                    title,
                    owner,
                    "Sorumlu",
                    now,
                    status,
                    now,
                    now if closed else None,
                ),
            )

    def add_near(self, title, owner, staff="s1", anonymous=0, status="open"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO near_misses(staff_id, staff_name, department, title, "
                "hazard, anonymous, owner_id, owner_name, due_at, status, created_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                (
                    staff,
                    "Calisan",
                    "Test",
                    title,
                    "fall",
                    anonymous,
                    owner,
                    "Sorumlu",
                    now,
                    status,
                    now,
                ),
            )

    def add_idea(self, title, staff="s1"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO ideas(staff_id, staff_name, department, title, body, "
                "status, created_at) VALUES(?,?,?,?,?,?,?)",
                (staff, "Calisan", "Test", title, "oneri", "new", now),
            )

    def staff_row(self, staff_id):
        with server.db_connect() as conn:
            return conn.execute(
                "SELECT * FROM staff WHERE id = ?", (staff_id,)
            ).fetchone()

    def station_for(self, staff_id):
        row = self.staff_row(staff_id)
        with server.db_connect() as conn:
            return server.build_station(conn, row)


class StationScopeTests(StationBase):
    def setUp(self):
        super().setUp()
        self.add_staff("s1", "Ayse Kaya")
        self.add_staff("s2", "Mehmet Demir")
        self.add_staff("lead", "Leyla Ak", role="unit_admin", unit="Test")
        self.add_staff("out1", "Baska Birim", department="Montaj")
        self.add_nc("Kendi isi", owner="s1")
        self.add_nc("Kapali is", owner="s1", status="closed", closed=True)
        self.add_nc("Is arkadasi", owner="s2")
        self.add_nc("Baska birim isi", owner="out1")
        self.add_near("Kendi ramak kalasi", owner="s1")
        self.add_idea("Kendi fikri", staff="s1")
        self.add_idea("Arkadas fikri", staff="s2")

    def test_self_scope_only_own_records(self):
        data = self.station_for("s1")
        self.assertEqual(data["scope"], "self")
        titles = [task["title"] for task in data["tasks"]]
        self.assertIn("Kendi isi", titles)
        self.assertIn("Kendi ramak kalasi", titles)
        self.assertNotIn("Kapali is", titles)
        self.assertNotIn("Is arkadasi", titles)
        self.assertNotIn("Baska birim isi", titles)
        self.assertEqual([idea["title"] for idea in data["ideas"]], ["Kendi fikri"])
        self.assertEqual(data["counts"]["tasks"], 2)
        self.assertEqual(data["counts"]["ideas"], 1)

    def test_unit_scope_aggregates_members_only(self):
        data = self.station_for("lead")
        self.assertEqual(data["scope"], "unit")
        self.assertEqual(data["memberCount"], 3)
        titles = [task["title"] for task in data["tasks"]]
        self.assertIn("Kendi isi", titles)
        self.assertIn("Is arkadasi", titles)
        self.assertNotIn("Baska birim isi", titles)
        self.assertNotIn("Kapali is", titles)
        self.assertEqual(data["counts"]["tasks"], 3)
        # Fikir hattı birim kapsamına açılmaz; birim yöneticisi fikirleri görmez.
        self.assertEqual(data["ideas"], [])
        self.assertEqual(data["counts"]["ideas"], 0)

    def test_counts_match_lists(self):
        data = self.station_for("lead")
        counts = data["counts"]
        self.assertEqual(counts["tasks"], len(data["tasks"]))
        self.assertEqual(counts["trainings"], len(data["trainings"]))
        self.assertEqual(counts["ideas"], len(data["ideas"]))
        self.assertEqual(counts["nearMisses"], len(data["nearMisses"]))
        self.assertEqual(counts["certificates"], len(data["certificates"]))

    def test_anonymous_near_miss_is_masked(self):
        self.add_near("Anonim kayit", owner=None, staff="s2", anonymous=1)
        data = self.station_for("lead")
        anonymous = [
            item for item in data["nearMisses"] if item["title"] == "Anonim kayit"
        ]
        self.assertEqual(len(anonymous), 1)
        self.assertEqual(anonymous[0]["staffId"], "")
        self.assertEqual(anonymous[0]["staffName"], "Anonim")


class StationEndpointTests(StationBase):
    def test_missing_membership_is_rejected(self):
        handler = FakeStationHandler(None)
        handler.handle_my_station()
        data, status = handler.result
        self.assertEqual(status, 403)

    def test_pending_membership_is_rejected(self):
        self.add_staff("s1", "Ayse Kaya")
        with server.db_connect() as conn:
            conn.execute("UPDATE staff SET status = 'pending' WHERE id = 's1'")
        handler = FakeStationHandler(self.staff_row("s1"))
        handler.handle_my_station()
        data, status = handler.result
        self.assertEqual(status, 403)
        self.assertEqual(data["status"], "pending")

    def test_active_member_gets_payload(self):
        self.add_staff("s1", "Ayse Kaya")
        handler = FakeStationHandler(self.staff_row("s1"))
        handler.handle_my_station()
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(data["scope"], "self")
        self.assertIn("counts", data)


if __name__ == "__main__":
    unittest.main()
