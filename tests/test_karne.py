"""Ürün dijital karnesi: sema, arama, agregasyon ve demo yonetimi.

Calistirma: python3 -m unittest tests.test_karne -v
"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class KarneDbTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self._previous_db = server.DB_PATH
        server.DB_PATH = os.path.join(self.tmp.name, "profesor.db")
        self.addCleanup(self._restore_db)
        server.db_init()
        self.conn = server.db_connect()
        self.addCleanup(self.conn.close)
        self.seeded = server.karne_demo_seed(
            self.conn, ("test-actor", "Test", "owner")
        )
        self.conn.commit()

    def _restore_db(self):
        server.DB_PATH = self._previous_db

    def product(self, serial):
        return self.conn.execute(
            "SELECT * FROM products WHERE serial_no = ?", (serial,)
        ).fetchone()

    def detail(self, serial):
        return server.karne_build(self.conn, self.product(serial))


class MigrationTests(KarneDbTestCase):
    def test_columns_and_stage_table(self):
        product_columns = {
            row["name"]
            for row in self.conn.execute("PRAGMA table_info(products)")
        }
        for column in (
            "sas_no",
            "connection_type",
            "coolant_type",
            "power_w",
            "status",
            "shipped_at",
            "is_demo",
        ):
            self.assertIn(column, product_columns)
        for table in (
            "work_orders",
            "work_order_units",
            "parts",
            "unit_parts",
            "nonconformities",
            "capa_reports",
            "test_measurements",
        ):
            columns = {
                row["name"]
                for row in self.conn.execute("PRAGMA table_info(%s)" % table)
            }
            self.assertIn("is_demo", columns, table)
        part_columns = {
            row["name"] for row in self.conn.execute("PRAGMA table_info(parts)")
        }
        self.assertIn("supplier", part_columns)
        tables = {
            row["name"]
            for row in self.conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }
        self.assertIn("product_stage_events", tables)

    def test_migration_is_idempotent(self):
        server.migrate_karne(self.conn)
        server.migrate_karne(self.conn)
        self.conn.commit()
        columns = {
            row["name"]
            for row in self.conn.execute("PRAGMA table_info(products)")
        }
        self.assertIn("is_demo", columns)

    def test_karne_api_requires_engineering_module(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/karne"),
            ("module", "engineering", "view"),
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/karne/demo"),
            ("module", "engineering", "edit"),
        )


class SearchTests(KarneDbTestCase):
    def test_compact_normalizes_case_and_punctuation(self):
        self.assertEqual(server.karne_compact("P3010 123456"), "P3010123456")
        self.assertEqual(server.karne_compact(" p3010-123456 "), "P3010123456")
        self.assertEqual(server.karne_compact(None), "")

    def test_find_by_serial_compact_and_id(self):
        exact = server.karne_find(self.conn, "P2040 020432")
        self.assertEqual(exact["serial_no"], "P2040 020432")
        compact = server.karne_find(self.conn, "p3010 123456")
        self.assertEqual(compact["serial_no"], "P3010 123456")
        by_id = server.karne_find(self.conn, str(compact["id"]))
        self.assertEqual(by_id["serial_no"], "P3010 123456")
        self.assertIsNone(server.karne_find(self.conn, "YOK-0000"))

    def test_list_search_and_status_filters(self):
        by_serial = server.karne_list(self.conn, term="p3010 123456")
        self.assertEqual(
            [item["serialNo"] for item in by_serial["items"]], ["P3010 123456"]
        )
        target_sas = self.product("P2040 020432")["sas_no"]
        self.assertRegex(target_sas, r"^PRD\d{12}-1$")
        by_sas = server.karne_list(self.conn, term=target_sas.lower())
        self.assertEqual(
            [item["serialNo"] for item in by_sas["items"]], ["P2040 020432"]
        )
        by_customer = server.karne_list(self.conn, term="meridian")
        self.assertEqual(
            sorted(item["serialNo"] for item in by_customer["items"]),
            ["P3010 123458", "P3010 123459", "P3010 123460"],
        )
        shipped = server.karne_list(self.conn, status="shipped")
        self.assertEqual(len(shipped["items"]), 13)
        self.assertEqual(shipped["counts"]["total"], 20)
        self.assertEqual(shipped["counts"]["shipped"], 13)
        self.assertEqual(shipped["counts"]["in_progress"], 5)
        self.assertEqual(shipped["counts"]["quarantined"], 2)


class DemoScopeTests(KarneDbTestCase):
    def test_demo_and_real_scopes_are_separate(self):
        demo = server.karne_list(self.conn, demo="demo")
        real = server.karne_list(self.conn, demo="real")
        self.assertEqual(demo["counts"]["total"], 20)
        self.assertEqual(demo["counts"]["demo"], 20)
        self.assertEqual(len(demo["items"]), 20)
        self.assertTrue(all(item["isDemo"] for item in demo["items"]))
        self.assertEqual(len(set(demo["demoSerials"])), 20)
        self.assertEqual(real["counts"]["total"], 0)
        self.assertEqual(len(real["items"]), 0)

    def test_seed_is_idempotent(self):
        server.karne_demo_seed(self.conn, ("test-actor", "Test", "owner"))
        self.conn.commit()
        rows = self.conn.execute(
            "SELECT serial_no FROM products WHERE is_demo = 1 ORDER BY serial_no"
        ).fetchall()
        self.assertEqual(
            [row["serial_no"] for row in rows], sorted(server.KARNE_DEMO_SERIALS)
        )
        orders = self.conn.execute(
            "SELECT COUNT(*) AS n FROM work_orders WHERE is_demo = 1"
        ).fetchone()["n"]
        units = self.conn.execute(
            "SELECT COUNT(*) AS n FROM work_order_units WHERE is_demo = 1"
        ).fetchone()["n"]
        parts = self.conn.execute(
            "SELECT COUNT(*) AS n FROM parts WHERE is_demo = 1"
        ).fetchone()["n"]
        self.assertEqual((orders, units, parts), (20, 20, 60))
        statuses = dict(
            self.conn.execute(
                "SELECT status, COUNT(*) FROM products WHERE is_demo = 1 "
                "GROUP BY status"
            ).fetchall()
        )
        self.assertEqual(
            statuses, {"shipped": 13, "in_progress": 5, "quarantined": 2}
        )
        non_demo_events = self.conn.execute(
            "SELECT COUNT(*) AS n FROM product_stage_events WHERE is_demo = 0"
        ).fetchone()["n"]
        self.assertEqual(non_demo_events, 0)

    def test_demo_sas_uses_reserved_range(self):
        rows = self.conn.execute(
            "SELECT o.sas_no, o.purchase_order_id, p.sas_no AS po_sas, "
            "u.order_item_id, t.sas_no AS product_sas "
            "FROM work_orders o "
            "JOIN purchase_orders p ON p.work_order_id = o.id "
            "JOIN work_order_units u ON u.work_order_id = o.id "
            "JOIN products t ON t.id = u.product_id "
            "WHERE o.is_demo = 1"
        ).fetchall()
        self.assertEqual(len(rows), 20)
        self.assertEqual(
            {row["sas_no"] for row in rows},
            {
                server.sas_base(seq)
                for seq in range(
                    server.DEMO_SAS_SEQ_START,
                    server.DEMO_SAS_SEQ_START + server.DEMO_SAS_COUNT,
                )
            },
        )
        for row in rows:
            self.assertEqual(row["sas_no"], row["po_sas"])
            self.assertEqual(row["product_sas"], row["sas_no"] + "-1")
            self.assertTrue(row["order_item_id"])
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM order_items WHERE sas_code LIKE 'SAS-%'"
            ).fetchone()["n"],
            0,
        )
        with server.db_connect() as conn:
            self.assertEqual(server.sas_sequence_next(conn), 1720)

    def test_clear_removes_only_demo_rows(self):
        now = server.karne_stamp(2026, 1, 5, 9, 0)
        cur = self.conn.execute(
            "INSERT INTO products(design_no, serial_no, created_by, "
            "created_at, updated_at, is_demo) VALUES('P9000','REAL-9000','Test',?,?,0)",
            (now, now),
        )
        real_id = cur.lastrowid
        server.karne_stage_insert(
            self.conn,
            real_id,
            "",
            "REAL-9000",
            "P9000",
            "design",
            "done",
            now,
            "Test",
            source="RECORD",
            is_demo=0,
        )
        self.conn.commit()
        cleared = server.karne_demo_clear(self.conn)
        self.conn.commit()
        self.assertEqual(cleared["products"], 20)
        self.assertEqual(cleared["workOrders"], 20)
        self.assertEqual(cleared["units"], 20)
        self.assertEqual(cleared["parts"], 60)
        self.assertEqual(cleared["purchaseOrders"], 20)
        self.assertEqual(cleared["nonconformities"], 3)
        self.assertEqual(cleared["capas"], 3)
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM products WHERE is_demo = 1"
            ).fetchone()["n"],
            0,
        )
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM purchase_orders "
                "WHERE work_order_id LIKE 'demo-%'"
            ).fetchone()["n"],
            0,
        )
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM order_items "
                "WHERE purchase_order_id LIKE 'demo-po-%'"
            ).fetchone()["n"],
            0,
        )
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM product_stage_events WHERE is_demo = 1"
            ).fetchone()["n"],
            0,
        )
        self.assertIsNotNone(
            self.conn.execute(
                "SELECT id FROM products WHERE id = ?", (real_id,)
            ).fetchone()
        )
        self.assertEqual(
            self.conn.execute(
                "SELECT COUNT(*) AS n FROM product_stage_events "
                "WHERE product_id = ? AND is_demo = 0",
                (real_id,),
            ).fetchone()["n"],
            1,
        )
        again = server.karne_demo_clear(self.conn)
        self.assertEqual(
            again,
            {
                "products": 0,
                "workOrders": 0,
                "units": 0,
                "parts": 0,
                "purchaseOrders": 0,
                "nonconformities": 0,
                "capas": 0,
            },
        )


class AggregationTests(KarneDbTestCase):
    def test_complete_shipped_card(self):
        card = self.detail("P3010 123456")
        self.assertEqual(card["status"], "shipped")
        self.assertTrue(card["identity"]["isDemo"])
        self.assertEqual(
            card["identity"]["sasNo"], self.product("P3010 123456")["sas_no"]
        )
        self.assertRegex(card["identity"]["sasNo"], r"^PRD\d{12}-1$")
        self.assertEqual(card["identity"]["connectionType"], "IP54")
        self.assertEqual(card["identity"]["powerW"], 1600)
        self.assertEqual(len(card["parts"]), 3)
        self.assertTrue(all(part["supplier"] for part in card["parts"]))
        self.assertTrue(all(part["subassemblies"] for part in card["parts"]))
        keys = [stage["key"] for stage in card["timeline"] if stage["key"] != "quarantine"]
        self.assertEqual(keys, list(server.KARNE_STAGE_KEYS))
        self.assertTrue(all(stage["finishedAt"] for stage in card["timeline"]))
        self.assertGreater(card["cycleMinutes"], 0)
        confirms = {stage["key"]: stage["confirm"] for stage in card["timeline"]}
        self.assertEqual(confirms["pre_confirm"], "pre")
        self.assertEqual(confirms["enclosure_assembly"], "final")
        self.assertEqual(card["preConfirm"]["status"], "confirmed")
        self.assertEqual(card["finalConfirm"]["status"], "confirmed")
        self.assertTrue(card["preConfirm"]["by"])
        self.assertTrue(card["preConfirm"]["note"])
        self.assertTrue(card["finalConfirm"]["by"])
        self.assertTrue(card["finalConfirm"]["note"])
        self.assertEqual(card["warnings"], [])
        self.assertFalse(card["quality"]["hasAny"])
        groups = {item["group"] for item in card["measurements"]}
        self.assertIn("part", groups)
        self.assertIn("continuity", groups)
        self.assertIn("pressure", groups)
        self.assertIn("laboratory", groups)

    def test_duration_metrics_between_confirmations_and_shipping(self):
        card = self.detail("P2000 041023")
        durations = card["durations"]
        for key in (
            "workMinutes",
            "waitMinutes",
            "preToFinalMinutes",
            "finalToNextStageMinutes",
            "finalToShippingMinutes",
        ):
            self.assertIn(key, durations)
            self.assertGreaterEqual(durations[key], 0)
        self.assertGreater(durations["workMinutes"], 0)
        self.assertGreater(durations["waitMinutes"], 0)
        self.assertGreater(durations["preToFinalMinutes"], 0)
        self.assertGreater(durations["finalToNextStageMinutes"], 0)
        self.assertGreater(durations["finalToShippingMinutes"], 0)
        self.assertEqual(durations["nextStage"], "functional_test")
        self.assertTrue(durations["nextStageActor"])
        final_at = card["finalConfirm"]["at"]
        next_stage = [
            stage for stage in card["timeline"] if stage["key"] == "functional_test"
        ][0]
        self.assertGreaterEqual(next_stage["startedAt"], final_at)
        self.assertEqual(
            (next_stage["startedAt"] - final_at) // 60,
            durations["finalToNextStageMinutes"],
        )

    def test_timeline_links_each_work_center_to_previous(self):
        card = self.detail("P3010 123456")
        timeline = card["timeline"]
        for previous, stage in zip(timeline, timeline[1:]):
            self.assertEqual(stage["handoverFrom"], previous["key"])
            self.assertEqual(stage["handoverFromActor"], previous["actorName"])
            self.assertEqual(stage["handoverAt"], previous["finishedAt"])
            self.assertGreaterEqual(stage["waitMinutes"], 0)
        design = [stage for stage in timeline if stage["key"] == "design"][0]
        planning = [stage for stage in timeline if stage["key"] == "planning"][0]
        self.assertEqual(planning["handoverFrom"], "design")
        self.assertEqual(planning["handoverFromActor"], design["actorName"])
        self.assertEqual(planning["handoverAt"], design["finishedAt"])
        planning_point = planning["startedAt"] or planning["finishedAt"]
        self.assertEqual(
            planning["waitMinutes"],
            (planning_point - design["finishedAt"]) // 60,
        )

    def test_resolved_quarantine_history_card(self):
        card = self.detail("P2040 020432")
        self.assertEqual(card["status"], "shipped")
        self.assertEqual(card["warnings"], [])
        self.assertTrue(card["quality"]["hasAny"])
        self.assertFalse(card["quality"]["quarantine"]["active"])
        self.assertGreater(card["quality"]["quarantine"]["releasedAt"], 0)
        ncs = card["quality"]["nonconformities"]
        self.assertTrue(ncs)
        self.assertTrue(all(item["status"] == "closed" for item in ncs))
        self.assertTrue(card["quality"]["capas"])

    def test_active_quarantine_and_missing_stage_warnings(self):
        card = self.detail("P3010 123458")
        self.assertEqual(card["status"], "quarantined")
        self.assertEqual(card["currentStage"], "pressure")
        codes = {warning["code"] for warning in card["warnings"]}
        self.assertIn("active_quarantine", codes)
        self.assertIn("open_nc", codes)
        self.assertTrue(card["quality"]["quarantine"]["active"])
        self.assertTrue(
            any(item["status"] != "closed" for item in card["quality"]["nonconformities"])
        )
        quarantine = [
            stage for stage in card["timeline"] if stage["key"] == "quarantine"
        ]
        self.assertEqual(len(quarantine), 1)
        self.assertTrue(quarantine[0]["active"])
        pressure = [
            stage for stage in card["timeline"] if stage["key"] == "pressure"
        ]
        self.assertTrue(pressure[0]["finishedAt"])
        laboratory = [
            stage for stage in card["timeline"] if stage["key"] == "laboratory"
        ]
        self.assertFalse(laboratory[0]["finishedAt"])
        failed = [
            item
            for item in card["measurements"]
            if item["group"] == "pressure" and item["status"] == "fail"
        ]
        self.assertTrue(failed)
        self.assertEqual(failed[0]["source"], "DEVICE_AUTO")
        self.assertTrue(failed[0]["deviceCode"])
        self.assertTrue(failed[0]["deviceName"])

    def test_real_record_without_data_reports_no_record(self):
        now = server.karne_stamp(2026, 11, 22, 9, 0)
        cur = self.conn.execute(
            "INSERT INTO products(design_no, serial_no, created_by, "
            "created_at, updated_at, is_demo) VALUES('R9000','REAL01','Test',?,?,0)",
            (now, now),
        )
        real_id = cur.lastrowid
        server.karne_stage_insert(
            self.conn,
            real_id,
            "",
            "REAL01",
            "R9000",
            "design",
            "done",
            now,
            "Test",
            source="RECORD",
            is_demo=0,
        )
        self.conn.commit()
        card = server.karne_build(
            self.conn,
            self.conn.execute(
                "SELECT * FROM products WHERE id = ?", (real_id,)
            ).fetchone(),
        )
        self.assertEqual(card["status"], "in_progress")
        design = [stage for stage in card["timeline"] if stage["key"] == "design"][0]
        self.assertEqual(design["finishedAt"], now)
        self.assertEqual(design["actorName"], "Test")
        planning = [stage for stage in card["timeline"] if stage["key"] == "planning"][0]
        self.assertFalse(planning["finishedAt"])
        self.assertEqual(planning["actorName"], "")
        self.assertEqual(planning["status"], "pending")
        self.assertEqual(card["measurements"], [])
        self.assertFalse(card["quality"]["hasAny"])


if __name__ == "__main__":
    unittest.main()
