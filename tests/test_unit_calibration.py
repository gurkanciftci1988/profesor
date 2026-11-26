"""Birim kalibrasyon sicili kapsam ve ozet testleri.

Calistirma: python3 -m unittest tests.test_unit_calibration -v
"""

import os
import sqlite3
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402

DAY = 86400


def calibration_conn():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        "CREATE TABLE calibration_devices ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, name TEXT, "
        "category TEXT, department TEXT, serial_no TEXT, manufacturer TEXT, "
        "location TEXT, interval_months INTEGER, last_calibrated_at INTEGER, "
        "due_at INTEGER, last_result TEXT, status TEXT, note TEXT, "
        "created_at INTEGER, updated_at INTEGER)"
    )
    conn.execute(
        "CREATE TABLE calibration_records ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT, device_id INTEGER)"
    )
    return conn


def add_device(conn, name, department, state, days_left=90, records=0, result="pass"):
    now = int(time.time())
    today = server.day_start(now)
    due = today + days_left * DAY
    status = "retired" if state == "retired" else "active"
    last = 0 if state == "untested" else today - 30 * DAY
    if state == "failed":
        result = "fail"
    cur = conn.execute(
        "INSERT INTO calibration_devices (code, name, category, department, "
        "serial_no, manufacturer, location, interval_months, "
        "last_calibrated_at, due_at, last_result, status, note, "
        "created_at, updated_at) "
        "VALUES (?, ?, 'general', ?, '', '', ?, 12, ?, ?, ?, ?, '', ?, ?)",
        (
            name.upper().replace(" ", "-"),
            name,
            department,
            "Test laboratuvari",
            last,
            due,
            result,
            status,
            now,
            now,
        ),
    )
    device_id = cur.lastrowid
    for _ in range(records):
        conn.execute(
            "INSERT INTO calibration_records (device_id) VALUES (?)", (device_id,)
        )
    return device_id


class UnitCalibrationScopeTests(unittest.TestCase):
    def setUp(self):
        self.conn = calibration_conn()
        self.unit = {"scope": "Kalite", "scopeKey": server.unit_scope_key("Kalite")}

    def tearDown(self):
        self.conn.close()

    def names(self, devices):
        return [item["name"] for item in devices]

    def test_matches_department_with_case_and_diacritics(self):
        add_device(self.conn, "Kumpas", "KALİTE", "valid")
        add_device(self.conn, "Mikrometre", "Üretim", "valid")
        add_device(self.conn, "Termometre", "kalite", "due", days_left=10)
        devices, _ = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(self.names(devices), ["Termometre", "Kumpas"])

    def test_retired_devices_are_not_tracked(self):
        add_device(self.conn, "Kumpas", "Kalite", "retired")
        devices, totals = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(devices, [])
        self.assertEqual(totals["all"], 0)

    def test_empty_scope_returns_nothing(self):
        add_device(self.conn, "Kumpas", "Kalite", "valid")
        devices, totals = server.unit_calibration_devices(
            self.conn, {"scope": "", "scopeKey": ""}
        )
        self.assertEqual(devices, [])
        self.assertEqual(totals["attention"], 0)

    def test_attention_total_covers_due_overdue_and_failed(self):
        add_device(self.conn, "A", "Kalite", "valid")
        add_device(self.conn, "B", "Kalite", "due", days_left=10)
        add_device(self.conn, "C", "Kalite", "overdue", days_left=-5)
        add_device(self.conn, "D", "Kalite", "failed", days_left=20)
        add_device(self.conn, "E", "Kalite", "untested")
        _, totals = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(totals["all"], 5)
        self.assertEqual(totals["valid"], 1)
        self.assertEqual(totals["due"], 1)
        self.assertEqual(totals["overdue"], 1)
        self.assertEqual(totals["failed"], 1)
        self.assertEqual(totals["untested"], 1)
        self.assertEqual(totals["attention"], 3)

    def test_actionable_states_sort_first(self):
        add_device(self.conn, "Gecerli", "Kalite", "valid")
        add_device(self.conn, "Geciken", "Kalite", "overdue", days_left=-3)
        add_device(self.conn, "Kalan", "Kalite", "failed", days_left=30)
        add_device(self.conn, "Yaklasan", "Kalite", "due", days_left=7)
        devices, _ = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(
            self.names(devices), ["Geciken", "Kalan", "Yaklasan", "Gecerli"]
        )

    def test_all_unit_devices_are_listed_not_only_attention(self):
        add_device(self.conn, "Gecerli", "Kalite", "valid")
        add_device(self.conn, "Yaklasan", "Kalite", "due", days_left=10)
        add_device(self.conn, "Geciken", "Kalite", "overdue", days_left=-5)
        add_device(self.conn, "Kalan", "Kalite", "failed", days_left=20)
        add_device(self.conn, "Yeni", "Kalite", "untested")
        devices, totals = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(
            sorted(self.names(devices)),
            ["Gecerli", "Geciken", "Kalan", "Yaklasan", "Yeni"],
        )
        self.assertEqual(totals["all"], 5)

    def test_newly_added_device_appears_in_payload(self):
        add_device(self.conn, "Kumpas", "Kalite", "valid")
        before = server.build_unit_calibration(self.conn, self.unit)
        add_device(self.conn, "Yeni Mikrometre", "Kalite", "untested")
        after = server.build_unit_calibration(self.conn, self.unit)
        self.assertEqual(before["totals"]["all"], 1)
        self.assertEqual(after["totals"]["all"], 2)
        self.assertIn("Yeni Mikrometre", [item["name"] for item in after["devices"]])

    def test_active_unit_mismatch_stays_hidden(self):
        add_device(self.conn, "Kumpas", "Kalite", "valid")
        add_device(self.conn, "Mikrometre", "Üretim", "untested")
        devices, totals = server.unit_calibration_devices(self.conn, self.unit)
        self.assertEqual(self.names(devices), ["Kumpas"])
        self.assertEqual(totals["all"], 1)

    def test_build_payload_reports_counts_and_records(self):
        device_id = add_device(self.conn, "Kumpas", "Kalite", "valid", records=2)
        payload = server.build_unit_calibration(self.conn, self.unit)
        self.assertGreater(payload["generatedAt"], 0)
        self.assertEqual(payload["totals"]["all"], 1)
        self.assertEqual(payload["devices"][0]["id"], device_id)
        self.assertEqual(payload["devices"][0]["records"], 2)
        self.assertEqual(payload["devices"][0]["state"], "valid")
        self.assertIsInstance(payload["devices"][0]["daysLeft"], int)


if __name__ == "__main__":
    unittest.main()
