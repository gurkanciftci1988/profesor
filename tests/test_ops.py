"""Is takvimi, tatil, dinamik erken uyari esigi ve migrasyon testleri.

Calistirma: python3 -m unittest tests.test_ops -v
"""

import datetime
import os
import sqlite3
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


def ops_conn():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT)")
    conn.execute("CREATE TABLE nonconformities (id INTEGER PRIMARY KEY)")
    conn.execute("CREATE TABLE product_gates (id INTEGER PRIMARY KEY)")
    conn.execute(
        "CREATE TABLE holidays (day TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '', "
        "created_at INTEGER NOT NULL)"
    )
    conn.execute(
        "CREATE TABLE early_warning_thresholds ("
        "category TEXT NOT NULL DEFAULT '', test_type TEXT NOT NULL DEFAULT '', "
        "threshold INTEGER NOT NULL DEFAULT 3, updated_at INTEGER NOT NULL, "
        "PRIMARY KEY(category, test_type))"
    )
    return conn


def stamp(year, month, day, hour=10):
    return int(time.mktime(datetime.datetime(year, month, day, hour).timetuple()))


def day_of(value):
    return datetime.datetime.fromtimestamp(value).strftime("%Y-%m-%d")


class MigrationTests(unittest.TestCase):
    def test_adds_columns_and_tables(self):
        conn = sqlite3.connect(":memory:")
        conn.row_factory = sqlite3.Row
        conn.execute("CREATE TABLE nonconformities (id INTEGER PRIMARY KEY)")
        conn.execute("CREATE TABLE product_gates (id INTEGER PRIMARY KEY)")
        server.migrate_operations(conn)
        nc_cols = {row["name"] for row in conn.execute("PRAGMA table_info(nonconformities)")}
        self.assertIn("component_code", nc_cols)
        self.assertIn("component_lot", nc_cols)
        gate_cols = {
            row["name"] for row in conn.execute("PRAGMA table_info(product_gates)")
        }
        for column in (
            "concession_reason",
            "concession_customer",
            "concession_until",
            "concession_at",
            "concession_by_id",
            "concession_by_name",
        ):
            self.assertIn(column, gate_cols)
        tables = {
            row["name"]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")
        }
        self.assertIn("holidays", tables)
        self.assertIn("early_warning_thresholds", tables)
        conn.close()

    def test_migration_is_idempotent(self):
        conn = ops_conn()
        server.migrate_operations(conn)
        server.migrate_operations(conn)
        conn.close()


class WorkWeekTests(unittest.TestCase):
    def setUp(self):
        self.conn = ops_conn()

    def tearDown(self):
        self.conn.close()

    def test_default_week_excludes_sunday(self):
        self.assertEqual(server.work_week(self.conn), set(range(6)))

    def test_invalid_json_falls_back(self):
        server.app_meta_set(self.conn, "work_week", "not json")
        self.assertEqual(server.work_week(self.conn), set(range(6)))

    def test_sunday_only_is_rejected(self):
        server.app_meta_set(self.conn, "work_week", "[9]")
        self.assertEqual(server.work_week(self.conn), set(range(6)))

    def test_custom_week_is_respected(self):
        server.app_meta_set(self.conn, "work_week", "[0, 1, 2, 3, 4]")
        self.assertEqual(server.work_week(self.conn), {0, 1, 2, 3, 4})


class DueDateTests(unittest.TestCase):
    def setUp(self):
        self.conn = ops_conn()

    def tearDown(self):
        self.conn.close()

    def test_skips_sunday(self):
        start = stamp(2026, 11, 19)  # persembe
        self.assertEqual(day_of(server.due_after_workdays(self.conn, start, 1)), "2026-11-20")
        self.assertEqual(day_of(server.due_after_workdays(self.conn, start, 2)), "2026-11-21")
        self.assertEqual(day_of(server.due_after_workdays(self.conn, start, 3)), "2026-11-23")

    def test_holiday_does_not_advance(self):
        self.conn.execute(
            "INSERT INTO holidays(day, label, created_at) VALUES(?, ?, ?)",
            ("2026-11-20", "Tatil", 1),
        )
        start = stamp(2026, 11, 19)
        self.assertEqual(day_of(server.due_after_workdays(self.conn, start, 1)), "2026-11-21")

    def test_zero_days_keeps_start(self):
        start = stamp(2026, 11, 21)  # cumartesi
        self.assertEqual(server.due_after_workdays(self.conn, start, 0), start)

    def test_is_working_day_checks_holiday(self):
        self.assertTrue(server.is_working_day(self.conn, stamp(2026, 11, 20)))
        self.conn.execute(
            "INSERT INTO holidays(day, label, created_at) VALUES(?, ?, ?)",
            ("2026-11-20", "Tatil", 1),
        )
        self.assertFalse(server.is_working_day(self.conn, stamp(2026, 11, 20)))
        self.assertFalse(server.is_working_day(self.conn, stamp(2026, 11, 22)))


class ThresholdTests(unittest.TestCase):
    def setUp(self):
        self.conn = ops_conn()

    def tearDown(self):
        self.conn.close()

    def add(self, category, test_type, threshold):
        self.conn.execute(
            "INSERT INTO early_warning_thresholds VALUES(?, ?, ?, ?)",
            (category, test_type, threshold, 1),
        )

    def test_default_when_empty(self):
        self.assertEqual(server.early_warning_threshold(self.conn, "test", "routine"), 3)

    def test_exact_match_wins(self):
        self.add("", "", 7)
        self.add("test", "", 5)
        self.add("test", "routine", 2)
        self.assertEqual(server.early_warning_threshold(self.conn, "test", "routine"), 2)
        self.assertEqual(server.early_warning_threshold(self.conn, "test", "type"), 5)
        self.assertEqual(server.early_warning_threshold(self.conn, "paint", "routine"), 7)
        self.assertEqual(server.early_warning_threshold(self.conn, "paint", "type"), 7)

    def test_specific_test_rule_applies(self):
        self.add("", "routine", 1)
        self.assertEqual(server.early_warning_threshold(self.conn, "paint", "routine"), 1)

    def test_clamped(self):
        self.add("test", "", 0)
        self.assertEqual(server.early_warning_threshold(self.conn, "test", "x"), 1)
        self.add("assembly", "", 99)
        self.assertEqual(server.early_warning_threshold(self.conn, "assembly", "x"), 50)


class PayloadTests(unittest.TestCase):
    def setUp(self):
        self.conn = ops_conn()

    def tearDown(self):
        self.conn.close()

    def test_payload_shape(self):
        payload = server.ops_settings_payload(self.conn)
        self.assertEqual(payload["defaultWorkWeek"], [0, 1, 2, 3, 4, 5])
        self.assertEqual(payload["defaultThreshold"], 3)
        self.assertEqual(payload["holidays"], [])
        self.assertEqual(payload["thresholds"], [])
        self.assertIn("componentCodes", payload)
        self.assertEqual(payload["supplierCategories"], payload["componentCategories"])


def supplier_row(index, **extra):
    row = {
        "id": index,
        "status": "closed",
        "created_at": 1000000 + index * 3600,
        "closed_at": 1000000 + index * 3600 + 7200,
        "due_at": 0,
        "design_no": "",
        "lot": "",
        "component_code": "",
        "component_lot": "",
        "rpn": 0,
    }
    row.update(extra)
    return row


class SupplierComponentTests(unittest.TestCase):
    def test_component_lot_drives_repeat_detection(self):
        rows = [
            supplier_row(1, component_code="connector", component_lot="L1"),
            supplier_row(2, component_code="connector", component_lot="L1"),
            supplier_row(3, component_code="connector", component_lot="L2"),
        ]
        card = server.supplier_card(rows, ["2026-11"])
        self.assertEqual(card["repeatCount"], 1)

    def test_component_distribution(self):
        rows = [
            supplier_row(1, component_code="connector", component_lot="L1", status="open"),
            supplier_row(2, component_code="connector", component_lot="L2", status="closed"),
            supplier_row(3, component_code="heatsink", component_lot="R1", status="closed"),
            supplier_row(4, status="closed"),
        ]
        card = server.supplier_card(rows, ["2026-11"])
        by_code = {item["code"]: item for item in card["components"]}
        self.assertEqual(by_code["connector"]["records"], 2)
        self.assertEqual(by_code["connector"]["open"], 1)
        self.assertEqual(by_code["connector"]["share"], 50)
        self.assertEqual(by_code["heatsink"]["records"], 1)
        self.assertEqual(card["components"][0]["code"], "connector")



if __name__ == "__main__":
    unittest.main()
