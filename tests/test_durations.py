"""Sessiz sure olcumu: mesai hesabi, standart eslesmesi ve uyarilar.

Calistirma: python3 -m unittest tests.test_durations -v
"""

import datetime
import os
import sqlite3
import sys
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


def stamp(year, month, day, hour=10, minute=0):
    return int(
        time.mktime(datetime.datetime(year, month, day, hour, minute).timetuple())
    )


def duration_conn():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT)")
    conn.execute(
        "CREATE TABLE holidays (day TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '', "
        "created_at INTEGER NOT NULL)"
    )
    conn.execute(
        "CREATE TABLE units (key TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '', "
        "sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)"
    )
    conn.execute(
        "CREATE TABLE work_orders (id TEXT PRIMARY KEY, code TEXT NOT NULL DEFAULT '', "
        "voltage TEXT NOT NULL DEFAULT '')"
    )
    conn.execute(
        "CREATE TABLE work_order_units (id TEXT PRIMARY KEY, "
        "work_order_id TEXT NOT NULL DEFAULT '', unit_no INTEGER NOT NULL DEFAULT 0, "
        "location TEXT NOT NULL DEFAULT '', pre_status TEXT NOT NULL DEFAULT 'pending', "
        "pre_at INTEGER NOT NULL DEFAULT 0, final_status TEXT NOT NULL DEFAULT 'pending')"
    )
    server.migrate_durations(conn)
    return conn


def add_standard(conn, unit_key, operation, voltage, expected, tolerance=50, active=1):
    standard_id = server.duration_sample_id(unit_key + operation, voltage)
    now = 1
    conn.execute(
        "INSERT INTO duration_standards(id, unit_scope_key, operation, voltage_class, "
        "expected_minutes, tolerance_pct, measure_source, active, notes, updated_by, "
        "updated_at, created_at) VALUES(?,?,?,?,?,?,'confirm',?,'','',?,?)",
        (standard_id, unit_key, operation, voltage, expected, tolerance, active, now, now),
    )
    return standard_id


def unit_row(**extra):
    row = {
        "id": "unit-1",
        "work_order_id": "wo-1",
        "unit_no": 1,
        "location": "Üretim",
        "pre_status": "confirmed",
        "pre_at": 0,
        "final_status": "pending",
    }
    row.update(extra)
    return row


class MigrationTests(unittest.TestCase):
    def test_tables_created_and_idempotent(self):
        conn = duration_conn()
        server.migrate_durations(conn)
        tables = {
            row["name"]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")
        }
        self.assertIn("duration_standards", tables)
        self.assertIn("duration_samples", tables)
        conn.close()


class WorkMinutesTests(unittest.TestCase):
    def setUp(self):
        self.conn = duration_conn()

    def tearDown(self):
        self.conn.close()

    def test_same_day_within_shift(self):
        start = stamp(2026, 11, 16, 9)
        end = stamp(2026, 11, 16, 17)
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 480)

    def test_evening_outside_shift_is_zero(self):
        start = stamp(2026, 11, 16, 20)
        end = stamp(2026, 11, 16, 22)
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 0)

    def test_weekend_is_skipped(self):
        server.app_meta_set(self.conn, "work_week", "[0, 1, 2, 3, 4]")
        start = stamp(2026, 11, 20, 17)  # cuma 17:00
        end = stamp(2026, 11, 23, 9, 30)  # pazartesi 09:30
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 150)

    def test_default_week_counts_saturday(self):
        start = stamp(2026, 11, 20, 17)  # cuma 17:00
        end = stamp(2026, 11, 23, 9, 30)  # pazartesi 09:30
        # Varsayilan calisma haftasi cumartesiyi kapsar: cuma 60 + cumartesi 600 + pazartesi 90
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 750)

    def test_holiday_is_skipped(self):
        self.conn.execute(
            "INSERT INTO holidays(day, label, created_at) VALUES(?, '', 1)",
            ("2026-11-16",),
        )
        start = stamp(2026, 11, 16, 9)
        end = stamp(2026, 11, 16, 11)
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 0)

    def test_midnight_end_hour(self):
        server.app_meta_set(self.conn, "work_start_hour", 8)
        server.app_meta_set(self.conn, "work_end_hour", 24)
        start = stamp(2026, 11, 16, 23)
        end = stamp(2026, 11, 17, 1)
        self.assertEqual(server.work_minutes_between(self.conn, start, end), 60)

    def test_invalid_range_is_zero(self):
        self.assertEqual(server.work_minutes_between(self.conn, 0, 100), 0)
        self.assertEqual(server.work_minutes_between(self.conn, 200, 100), 0)


class StandardLookupTests(unittest.TestCase):
    def setUp(self):
        self.conn = duration_conn()

    def tearDown(self):
        self.conn.close()

    def test_exact_voltage_wins(self):
        add_standard(self.conn, "uretim", "Üretim adımı", "", 60)
        wanted = add_standard(self.conn, "uretim", "Üretim adımı", "400/230", 45)
        row = server.duration_standard_for(self.conn, "uretim", "400/230")
        self.assertEqual(row["id"], wanted)

    def test_blank_voltage_is_fallback(self):
        fallback = add_standard(self.conn, "uretim", "Üretim adımı", "", 45)
        row = server.duration_standard_for(self.conn, "uretim", "33/230")
        self.assertEqual(row["id"], fallback)

    def test_voltage_normalization(self):
        wanted = add_standard(self.conn, "uretim", "Üretim adımı", "400/230", 45)
        row = server.duration_standard_for(self.conn, "uretim", "400-230 kv")
        self.assertEqual(row["id"], wanted)

    def test_inactive_is_ignored(self):
        add_standard(self.conn, "uretim", "Üretim adımı", "", 45, active=0)
        self.assertIsNone(server.duration_standard_for(self.conn, "uretim", ""))

    def test_other_unit_is_ignored(self):
        add_standard(self.conn, "bakim", "Bakım adımı", "", 45)
        self.assertIsNone(server.duration_standard_for(self.conn, "uretim", ""))

    def test_limit_uses_tolerance(self):
        self.assertEqual(
            server.duration_limit_minutes({"expected_minutes": 45, "tolerance_pct": 50}),
            67,
        )
        self.assertEqual(
            server.duration_limit_minutes({"expected_minutes": 60, "tolerance_pct": 0}),
            60,
        )

    def test_conflict_blocks_second_active_standard(self):
        add_standard(self.conn, "bakim", "Bakım kesim", "", 30)
        conflict = server.duration_standard_conflict(
            self.conn, "bakim", "", "Bakım adımı"
        )
        self.assertIsNotNone(conflict)
        self.assertEqual(conflict["operation"], "Bakım kesim")

    def test_conflict_allows_same_operation_and_other_voltage(self):
        first = add_standard(self.conn, "bakim", "Bakım kesim", "", 30)
        self.assertIsNone(
            server.duration_standard_conflict(
                self.conn, "bakim", "", "Bakım kesim", exclude_id=first
            )
        )
        self.assertIsNone(
            server.duration_standard_conflict(self.conn, "bakim", "33/230", "Bakım adımı")
        )

    def test_conflict_ignores_inactive_rows(self):
        add_standard(self.conn, "bakim", "Bakım kesim", "", 30, active=0)
        self.assertIsNone(
            server.duration_standard_conflict(self.conn, "bakim", "", "Bakım adımı")
        )


class SampleTests(unittest.TestCase):
    def setUp(self):
        self.conn = duration_conn()
        self.conn.execute(
            "INSERT INTO work_orders(id, code, voltage) VALUES(?,?,?)",
            ("wo-1", "P2040", "400/230"),
        )

    def tearDown(self):
        self.conn.close()

    def test_no_standard_means_no_sample(self):
        work_order = self.conn.execute("SELECT * FROM work_orders").fetchone()
        self.assertIsNone(
            server.record_duration_sample(
                self.conn, unit_row(pre_at=stamp(2026, 11, 16, 9)), work_order,
                stamp(2026, 11, 16, 12),
            )
        )
        self.assertEqual(
            self.conn.execute("SELECT COUNT(*) AS c FROM duration_samples").fetchone()["c"],
            0,
        )

    def test_overrun_sample_written(self):
        standard = add_standard(self.conn, "uretim", "Üretim adımı", "400/230", 60)
        work_order = self.conn.execute("SELECT * FROM work_orders").fetchone()
        sample_id = server.record_duration_sample(
            self.conn,
            unit_row(pre_at=stamp(2026, 11, 16, 9)),
            work_order,
            stamp(2026, 11, 16, 12),
        )
        self.assertEqual(sample_id, server.duration_sample_id(standard, "unit-1"))
        row = self.conn.execute("SELECT * FROM duration_samples").fetchone()
        self.assertEqual(row["elapsed_minutes"], 180)
        self.assertEqual(row["limit_minutes"], 90)
        self.assertEqual(row["status"], "over")
        self.assertEqual(row["operation"], "Üretim adımı")
        self.assertEqual(row["unit_scope_key"], "uretim")

    def test_within_limit_sample_is_ok(self):
        add_standard(self.conn, "uretim", "Üretim adımı", "", 60)
        work_order = self.conn.execute("SELECT * FROM work_orders").fetchone()
        server.record_duration_sample(
            self.conn,
            unit_row(pre_at=stamp(2026, 11, 16, 9)),
            work_order,
            stamp(2026, 11, 16, 10),
        )
        row = self.conn.execute("SELECT * FROM duration_samples").fetchone()
        self.assertEqual(row["status"], "ok")

    def test_upsert_resets_acknowledgement(self):
        add_standard(self.conn, "uretim", "Üretim adımı", "", 60)
        work_order = self.conn.execute("SELECT * FROM work_orders").fetchone()
        unit_id = "unit-1"
        server.record_duration_sample(
            self.conn, unit_row(pre_at=stamp(2026, 11, 16, 9)), work_order,
            stamp(2026, 11, 16, 12),
        )
        self.conn.execute(
            "UPDATE duration_samples SET acknowledged_at = 5, acknowledged_by = 'x' "
            "WHERE work_order_unit_id = ?",
            (unit_id,),
        )
        server.record_duration_sample(
            self.conn, unit_row(pre_at=stamp(2026, 11, 16, 9)), work_order,
            stamp(2026, 11, 16, 12),
        )
        row = self.conn.execute("SELECT * FROM duration_samples").fetchone()
        self.assertEqual(row["acknowledged_at"], 0)
        self.assertEqual(row["acknowledged_by"], "")


class AlertTests(unittest.TestCase):
    def setUp(self):
        self.conn = duration_conn()
        self.conn.execute(
            "INSERT INTO work_orders(id, code, voltage) VALUES(?,?,?)",
            ("wo-1", "P2040", "400/230"),
        )
        self.conn.execute(
            "INSERT INTO work_order_units(id, work_order_id, unit_no, location, "
            "pre_status, pre_at, final_status) VALUES(?,?,?,?,?,?,?)",
            ("unit-1", "wo-1", 1, "Üretim", "confirmed", stamp(2026, 11, 16, 9), "pending"),
        )
        add_standard(self.conn, "uretim", "Üretim adımı", "400/230", 60)
        self.work_order = self.conn.execute("SELECT * FROM work_orders").fetchone()

    def tearDown(self):
        self.conn.close()

    def test_active_overrun_alert(self):
        with mock.patch("server.time.time", return_value=stamp(2026, 11, 16, 12)):
            alerts = server.duration_alerts(self.conn)
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]["state"], "active")
        self.assertEqual(alerts[0]["elapsedMinutes"], 180)
        self.assertEqual(alerts[0]["limitMinutes"], 90)
        self.assertEqual(alerts[0]["unitKey"], "uretim")

    def test_active_alert_absent_below_limit(self):
        with mock.patch("server.time.time", return_value=stamp(2026, 11, 16, 10)):
            alerts = server.duration_alerts(self.conn)
        self.assertEqual(alerts, [])

    def test_completed_overrun_needs_acknowledgement(self):
        server.record_duration_sample(
            self.conn,
            self.conn.execute("SELECT * FROM work_order_units").fetchone(),
            self.work_order,
            stamp(2026, 11, 16, 12),
        )
        self.conn.execute(
            "UPDATE work_order_units SET final_status = 'confirmed' WHERE id = 'unit-1'"
        )
        alerts = server.duration_alerts(self.conn)
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]["state"], "completed")
        sample_id = alerts[0]["id"]
        self.conn.execute(
            "UPDATE duration_samples SET acknowledged_at = 1, acknowledged_by = 'lead' "
            "WHERE id = ?",
            (sample_id,),
        )
        self.assertEqual(server.duration_alerts(self.conn), [])

    def test_scope_filters_other_units(self):
        with mock.patch("server.time.time", return_value=stamp(2026, 11, 16, 12)):
            self.assertEqual(server.duration_alerts(self.conn, "bakim"), [])
            self.assertEqual(len(server.duration_alerts(self.conn, "uretim")), 1)

    def test_stats_counts(self):
        server.record_duration_sample(
            self.conn,
            self.conn.execute("SELECT * FROM work_order_units").fetchone(),
            self.work_order,
            stamp(2026, 11, 16, 12),
        )
        with mock.patch("server.time.time", return_value=stamp(2026, 11, 16, 12)):
            stats = server.duration_stats(self.conn)
        self.assertEqual(stats["measured"], 1)
        self.assertEqual(stats["onTime"], 0)
        self.assertEqual(stats["over"], 1)
        self.assertEqual(stats["openOverruns"], 1)


def insert_sample(
    conn, sample_id, unit_key, elapsed, expected, status, ended_at,
    acknowledged_at=0,
):
    conn.execute(
        "INSERT INTO duration_samples(id, standard_id, work_order_unit_id, "
        "unit_scope_key, elapsed_minutes, expected_minutes, tolerance_pct, "
        "limit_minutes, status, acknowledged_at, ended_at, created_at) "
        "VALUES(?,?,?,?,?,?,50,?,?,?,?,?)",
        (
            sample_id,
            "std-" + sample_id,
            "u-" + sample_id,
            unit_key,
            elapsed,
            expected,
            server.duration_limit_minutes(
                {"expected_minutes": expected, "tolerance_pct": 50}
            ),
            status,
            acknowledged_at,
            ended_at,
            ended_at,
        ),
    )


class StatsTests(unittest.TestCase):
    """KPI'lar ornekteki standart fotoğrafından (snapshot) hesaplanir."""

    def setUp(self):
        self.conn = duration_conn()
        self.now = stamp(2026, 11, 16, 12)

    def tearDown(self):
        self.conn.close()

    def test_empty_stats_are_zero(self):
        with mock.patch("server.time.time", return_value=self.now):
            stats = server.duration_stats(self.conn)
        self.assertEqual(
            stats,
            {
                "measured": 0,
                "onTime": 0,
                "over": 0,
                "openOverruns": 0,
                "onTimePct": 0.0,
                "avgElapsed": 0.0,
                "avgExpected": 0.0,
                "avgDeviationPct": 0.0,
                "days": 0,
            },
        )

    def test_kpi_snapshot_metrics(self):
        insert_sample(self.conn, "s1", "uretim", 50, 60, "ok", self.now)
        insert_sample(self.conn, "s2", "uretim", 120, 60, "over", self.now)
        with mock.patch("server.time.time", return_value=self.now):
            stats = server.duration_stats(self.conn)
        self.assertEqual(stats["measured"], 2)
        self.assertEqual(stats["onTime"], 1)
        self.assertEqual(stats["over"], 1)
        self.assertEqual(stats["openOverruns"], 1)
        self.assertEqual(stats["onTimePct"], 50.0)
        self.assertEqual(stats["avgElapsed"], 85.0)
        self.assertEqual(stats["avgExpected"], 60.0)
        # (50-60)/60 = -16.7%, (120-60)/60 = +100% -> ortalama +41.7%
        self.assertEqual(stats["avgDeviationPct"], 41.7)

    def test_acknowledged_overrun_stays_in_history(self):
        insert_sample(
            self.conn, "s1", "uretim", 120, 60, "over", self.now, acknowledged_at=5
        )
        with mock.patch("server.time.time", return_value=self.now):
            stats = server.duration_stats(self.conn)
        self.assertEqual(stats["over"], 1)
        self.assertEqual(stats["openOverruns"], 0)

    def test_period_filter_excludes_old_samples(self):
        old = self.now - 45 * 86400
        insert_sample(self.conn, "old", "uretim", 120, 60, "over", old)
        insert_sample(self.conn, "new", "uretim", 50, 60, "ok", self.now)
        with mock.patch("server.time.time", return_value=self.now):
            windowed = server.duration_stats(self.conn, days=30)
            everything = server.duration_stats(self.conn)
        self.assertEqual(windowed["measured"], 1)
        self.assertEqual(windowed["onTime"], 1)
        self.assertEqual(windowed["days"], 30)
        self.assertEqual(everything["measured"], 2)

    def test_recent_samples_respect_period_and_unit(self):
        old = self.now - 45 * 86400
        insert_sample(self.conn, "old", "uretim", 120, 60, "over", old)
        insert_sample(self.conn, "new", "uretim", 50, 60, "ok", self.now)
        insert_sample(self.conn, "other", "bakim", 50, 60, "ok", self.now)
        with mock.patch("server.time.time", return_value=self.now):
            recent = server.duration_recent_samples(self.conn, "uretim", days=30)
        self.assertEqual([item["id"] for item in recent], ["new"])

    def test_snapshot_is_not_rescored_by_standard_change(self):
        insert_sample(self.conn, "s1", "uretim", 80, 60, "ok", self.now)
        add_standard(self.conn, "uretim", "Üretim adımı", "", 30)
        with mock.patch("server.time.time", return_value=self.now):
            stats = server.duration_stats(self.conn)
        self.assertEqual(stats["onTime"], 1)
        self.assertEqual(stats["avgExpected"], 60.0)

    def test_payload_applies_period_and_recent_limit(self):
        for index in range(3):
            insert_sample(
                self.conn,
                "recent-%d" % index,
                "uretim",
                50,
                60,
                "ok",
                self.now - index * 86400,
            )
        insert_sample(
            self.conn, "old", "uretim", 120, 60, "over", self.now - 45 * 86400
        )
        with mock.patch("server.time.time", return_value=self.now):
            data = server.duration_standards_payload(self.conn, days=30)
            limited = server.duration_standards_payload(
                self.conn, days=30, recent_limit=2
            )
        self.assertEqual(data["stats"]["measured"], 3)
        self.assertEqual(data["stats"]["days"], 30)
        self.assertEqual(len(data["recent"]), 3)
        self.assertEqual(len(limited["recent"]), 2)


class StaffSurfaceTests(unittest.TestCase):
    def test_serialized_unit_task_has_no_duration_fields(self):
        row = {
            "id": "unit-1",
            "work_order_id": "wo-1",
            "wo_code": "P2040",
            "wo_design": "D1",
            "wo_customer": "Musteri",
            "unit_no": 1,
            "serial_no": "",
            "location": "Üretim",
            "pre_status": "confirmed",
            "final_status": "pending",
            "pre_by": "a",
            "final_by": "",
            "quarantine": 0,
            "assigned_staff_id": "",
            "assigned_name": "",
            "assigned_by": "",
            "assigned_at": 0,
            "updated_at": 1,
        }
        serialized = server.serialize_work_unit_task(None, row)
        lowered = {key.lower() for key in serialized}
        self.assertFalse(any("duration" in key or "elapsed" in key for key in lowered))
        self.assertNotIn("expectedMinutes", serialized)


if __name__ == "__main__":
    unittest.main()
