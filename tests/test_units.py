"""Kurumsal birim kataloğu testleri.

Calistirma: python3 -m unittest tests.test_units -v
"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class UnitCatalogTest(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def test_seed_creates_official_units(self):
        with server.db_connect() as conn:
            rows = conn.execute(
                "SELECT label FROM units ORDER BY sort_order"
            ).fetchall()
        labels = [row["label"] for row in rows]
        self.assertEqual(labels, list(server.DEFAULT_UNITS))
        self.assertEqual(len(labels), 20)
        self.assertIn("Kalite", labels)
        self.assertIn("Finans ve Muhasebe", labels)

    def test_seed_is_idempotent(self):
        server.db_init()
        with server.db_connect() as conn:
            count = conn.execute("SELECT COUNT(*) FROM units").fetchone()[0]
        self.assertEqual(count, len(server.DEFAULT_UNITS))

    def test_catalog_without_staff_returns_all_units(self):
        with server.db_connect() as conn:
            items = server.units_catalog(conn)
        self.assertEqual(len(items), len(server.DEFAULT_UNITS))
        self.assertEqual(items, sorted(items, key=lambda item: item["label"].lower()))

    def test_catalog_adds_active_staff_department(self):
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, department, status, created_at, last_seen) "
                "VALUES('u1','Ayse','Eski Birim','active',1,1)"
            )
            items = server.units_catalog(conn)
        labels = {item["label"] for item in items}
        self.assertIn("Eski Birim", labels)
        self.assertEqual(len(items), len(server.DEFAULT_UNITS) + 1)

    def test_unit_label_valid(self):
        with server.db_connect() as conn:
            self.assertTrue(server.unit_label_valid(conn, "Kalite"))
            self.assertTrue(server.unit_label_valid(conn, "kalite"))
            self.assertTrue(server.unit_label_valid(conn, "  ÜRETİM  "))
            self.assertFalse(server.unit_label_valid(conn, "Uydurma Birim"))
            self.assertFalse(server.unit_label_valid(conn, ""))


class FakeUnitHandler:
    def __init__(self, body=None):
        self.body = body
        self.sent = []

    def admin_context(self):
        return {"mode": "owner", "owner": True, "staff": None}

    def require_admin(self, owner=False):
        return self.admin_context()

    def read_json(self, limit=0):
        return self.body

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    handle_units = server.ProfesörHandler.handle_units
    handle_admin_units = server.ProfesörHandler.handle_admin_units
    handle_admin_unit_add = server.ProfesörHandler.handle_admin_unit_add
    handle_admin_unit_remove = server.ProfesörHandler.handle_admin_unit_remove

    @property
    def result(self):
        return self.sent[-1]


class UnitApiTest(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def active_labels(self):
        with server.db_connect() as conn:
            return [
                row["label"]
                for row in conn.execute(
                    "SELECT label FROM units WHERE active = 1 ORDER BY sort_order"
                )
            ]

    def add(self, label):
        handler = FakeUnitHandler({"label": label})
        handler.handle_admin_unit_add()
        return handler

    def remove(self, key):
        handler = FakeUnitHandler()
        handler.handle_admin_unit_remove(key)
        return handler

    def test_public_list_returns_active_units(self):
        handler = FakeUnitHandler()
        handler.handle_units()
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(len(payload["units"]), len(server.DEFAULT_UNITS))
        self.assertEqual(
            [item["label"] for item in payload["units"]],
            list(server.DEFAULT_UNITS),
        )

    def test_admin_list_includes_usage_counts(self):
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, department, status, created_at, last_seen) "
                "VALUES('u1','Ayse','Kalite','active',1,1)"
            )
        handler = FakeUnitHandler()
        handler.handle_admin_units()
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["summary"]["total"], 20)
        self.assertEqual(payload["summary"]["staffed"], 1)
        self.assertEqual(payload["summary"]["empty"], 19)
        kalite = next(item for item in payload["items"] if item["label"] == "Kalite")
        self.assertEqual(kalite["staffCount"], 1)

    def test_add_unit_appends(self):
        handler = self.add("  Ar-Ge  ")
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["label"], "Ar-Ge")
        self.assertEqual(payload["item"]["key"], "ar-ge")
        labels = self.active_labels()
        self.assertEqual(len(labels), 21)
        self.assertEqual(labels[-1], "Ar-Ge")

    def test_add_rejects_duplicate(self):
        handler = self.add("kalite")
        payload, status = handler.result
        self.assertEqual(status, 409)
        self.assertEqual(len(self.active_labels()), 20)

    def test_add_rejects_short_label(self):
        for label in ("", " ", "a"):
            handler = self.add(label)
            self.assertEqual(handler.result[1], 400)

    def test_add_reactivates_removed_unit(self):
        self.remove("depo ve lojistik")
        self.assertNotIn("Depo ve Lojistik", self.active_labels())
        handler = self.add("Depo ve Lojistik")
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertIn("Depo ve Lojistik", self.active_labels())
        self.assertEqual(len(self.active_labels()), 20)
        self.assertEqual(payload["item"]["key"], "depo ve lojistik")

    def test_remove_unknown_unit(self):
        handler = self.remove("uydurma birim")
        self.assertEqual(handler.result[1], 404)

    def test_remove_blocks_unit_with_active_staff(self):
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, department, status, created_at, last_seen) "
                "VALUES('u1','Ayse','Kalite','active',1,1)"
            )
        handler = self.remove("kalite")
        payload, status = handler.result
        self.assertEqual(status, 409)
        self.assertIn("personel", payload["error"])
        self.assertIn("Kalite", self.active_labels())

    def test_remove_blocks_unit_with_sops(self):
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO sops(id, unit_key, unit_label, title, created_at, updated_at) "
                "VALUES('s1','depo ve lojistik','Depo ve Lojistik','Mal kabul',1,1)"
            )
        handler = self.remove("depo ve lojistik")
        payload, status = handler.result
        self.assertEqual(status, 409)
        self.assertIn("prosedür", payload["error"])
        self.assertIn("Depo ve Lojistik", self.active_labels())

    def test_remove_unused_unit_soft_deletes(self):
        handler = self.remove("depo ve lojistik")
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertTrue(payload["ok"])
        self.assertNotIn("Depo ve Lojistik", self.active_labels())
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT active FROM units WHERE key = 'depo ve lojistik'"
            ).fetchone()
            self.assertEqual(row["active"], 0)

    def test_remove_keeps_last_unit(self):
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE units SET active = 0 WHERE key <> 'depo ve lojistik'"
            )
        handler = self.remove("depo ve lojistik")
        self.assertEqual(handler.result[1], 400)
        self.assertEqual(self.active_labels(), ["Depo ve Lojistik"])

    def test_audit_log_records_add_and_remove(self):
        self.add("Ar-Ge")
        self.remove("ar-ge")
        with server.db_connect() as conn:
            actions = [
                row["action"]
                for row in conn.execute(
                    "SELECT action FROM audit_log WHERE entity = 'unit' ORDER BY id"
                )
            ]
        self.assertEqual(actions, ["unit.add", "unit.remove"])


if __name__ == "__main__":
    unittest.main()
