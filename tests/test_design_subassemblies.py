"""Proje alt montaj verisi, alt montaj bazlı ölçüm ve proje sapması kapısı.

Calistirma: python3 -m unittest tests.test_design_subassemblies -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeDesignHandler:
    path = "/api/admin/design-subassemblies"

    def __init__(self, body=None, path=None):
        self.body = body
        self.sent = []
        if path:
            self.path = path

    def admin_context(self):
        return {"mode": "owner", "owner": True, "staff": None}

    def require_admin(self, owner=False):
        return self.admin_context()

    def read_json(self, limit=0):
        return self.body

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    handle_admin_design_subassemblies = server.ProfesörHandler.handle_admin_design_subassemblies
    handle_admin_design_subassemblies_save = (
        server.ProfesörHandler.handle_admin_design_subassemblies_save
    )
    handle_admin_part_create = server.ProfesörHandler.handle_admin_part_create
    handle_admin_part_save = server.ProfesörHandler.handle_admin_part_save
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )
    handle_admin_work_order_final = server.ProfesörHandler.handle_admin_work_order_final
    work_order_unit_target = server.ProfesörHandler.work_order_unit_target
    work_order_unit_response = server.ProfesörHandler.work_order_unit_response

    @property
    def result(self):
        return self.sent[-1]


class DesignSubassembliesBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def save_design(self, subassemblies, design="P1476"):
        handler = FakeDesignHandler({"designNo": design, "subassemblies": subassemblies})
        handler.handle_admin_design_subassemblies_save()
        return handler.result

    def read_design(self, design="P1476"):
        handler = FakeDesignHandler(
            path="/api/admin/design-subassemblies?design=%s" % design
        )
        handler.handle_admin_design_subassemblies()
        return handler.result

    def create_part(self, subassemblies, design="P1476", **body):
        payload = {"designNo": design, "subassemblies": subassemblies, **body}
        handler = FakeDesignHandler(payload)
        handler.handle_admin_part_create()
        return handler.result

    def seed_unit(self, design="P1476", pre="confirmed"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO work_orders(id, code, design_no, customer, quantity, "
                "rating, voltage, created_at, updated_at) "
                "VALUES('wo1','IE-2026-001',?,'Enerji',1,'1600 W','400',?,?)",
                (design, now, now),
            )
            conn.execute(
                "INSERT INTO work_order_units(id, work_order_id, unit_no, "
                "pre_status, created_at, updated_at) VALUES('u1','wo1',1,?,?,?)",
                (pre, now, now),
            )
        return "wo1/units/u1"


class DesignPayloadTests(DesignSubassembliesBase):
    def test_save_and_read_rows(self):
        data, status = self.save_design(
            [
                {
                    "label": "Giriş",
                    "role": "in",
                    "voltageKv": "1.0",
                    "r75Ohm": "5.669099",
                    "r20Ohm": "4.629764",
                    "ff20Ohm": "3.0865094",
                },
                {
                    "label": "Çıkış",
                    "role": "out",
                    "voltageKv": "0.4",
                    "r75Ohm": "0.0002179",
                    "r20Ohm": "0.000188",
                    "ff20Ohm": "0.0004032",
                },
            ]
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["activeCount"], 2)
        self.assertEqual([row["label"] for row in data["items"]], ["Giriş", "Çıkış"])
        self.assertEqual(data["items"][0]["role"], "in")
        self.assertAlmostEqual(data["items"][0]["r20Ohm"], 4.629764)
        self.assertTrue(data["items"][0]["active"])

        stored, status = self.read_design()
        self.assertEqual(status, 200, stored)
        self.assertEqual(stored["activeCount"], 2)
        self.assertEqual(stored["designNo"], "P1476")
        with server.db_connect() as conn:
            actions = [
                row["action"]
                for row in conn.execute(
                    "SELECT action FROM audit_log WHERE entity = 'design'"
                )
            ]
        self.assertIn("design_subassembly.update", actions)

    def test_zero_project_row_is_inactive(self):
        data, status = self.save_design(
            [
                {
                    "label": "Giriş",
                    "role": "in",
                    "r20Ohm": "4.629764",
                },
                {"label": "Çıkış", "role": "out", "r20Ohm": "0"},
            ]
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["activeCount"], 1)
        by_label = {row["label"]: row for row in data["items"]}
        self.assertTrue(by_label["Giriş"]["active"])
        self.assertFalse(by_label["Çıkış"]["active"])

    def test_payload_validation(self):
        cases = [
            ([{"label": "Giriş", "role": "in"}, {"label": "Giriş", "role": "out"}], "tekrar"),
            ([{"label": "Giriş"}], "rol"),
            (
                [{"label": "S%d" % index, "role": "in"} for index in range(13)],
                "12",
            ),
        ]
        for subassemblies, expected in cases:
            data, status = self.save_design(subassemblies)
            self.assertEqual(status, 400, data)
            self.assertIn(expected, data["error"])

        handler = FakeDesignHandler({"subassemblies": []})
        handler.handle_admin_design_subassemblies_save()
        data, status = handler.result
        self.assertEqual(status, 400, data)
        self.assertIn("Tasarım", data["error"])

    def test_save_replaces_previous_rows(self):
        self.save_design([{"label": "Giriş", "role": "in", "r20Ohm": "1"}])
        data, status = self.save_design(
            [{"label": "Çıkış", "role": "out", "r20Ohm": "2"}]
        )
        self.assertEqual(status, 200, data)
        self.assertEqual([row["label"] for row in data["items"]], ["Çıkış"])


class PartSubassemblyTests(DesignSubassembliesBase):
    def setUp(self):
        super().setUp()
        self.save_design(
            [
                {
                    "label": "Giriş",
                    "role": "in",
                    "voltageKv": "1.0",
                    "r20Ohm": "0.452",
                },
                {
                    "label": "Çıkış",
                    "role": "out",
                    "voltageKv": "0.4",
                    "r20Ohm": "0.0021",
                },
            ]
        )

    def test_complete_requires_every_design_subassembly(self):
        data, status = self.create_part(
            [
                {
                    "label": "Giriş",
                    "material": "cu",
                    "tempC": 20,
                    "rtOhm": 0.4521,
                }
            ]
        )
        self.assertEqual(status, 200, data)
        self.assertFalse(data["item"]["measurement"]["complete"])

        data, status = self.create_part(
            [
                {
                    "label": "Giriş",
                    "material": "cu",
                    "tempC": 20,
                    "rtOhm": 0.4521,
                },
                {
                    "label": "Çıkış",
                    "material": "cu",
                    "tempC": 20,
                    "rtOhm": 0.0021,
                },
            ]
        )
        self.assertEqual(status, 200, data)
        measure = data["item"]["measurement"]
        self.assertTrue(measure["complete"])
        self.assertAlmostEqual(measure["in20"], 0.4521)
        self.assertAlmostEqual(measure["out20"], 0.0021)

    def test_unknown_label_rejected_when_project_active(self):
        data, status = self.create_part(
            [{"label": "Ara", "material": "cu", "tempC": 20, "rtOhm": 0.4}]
        )
        self.assertEqual(status, 400, data)
        self.assertIn("proje verisinde yok", data["error"])

    def test_legacy_labels_allowed_when_no_active_rows(self):
        self.save_design(
            [
                {"label": "Giriş", "role": "in", "r20Ohm": "0"},
                {"label": "Çıkış", "role": "out", "r20Ohm": "0"},
            ]
        )
        handler = FakeDesignHandler(
            {
                "designNo": "P1476",
                "material": "cu",
                "dcInOhm": 0.4521,
                "dcOutOhm": 0.0021,
                "dcTempC": 20,
            }
        )
        handler.handle_admin_part_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.assertTrue(data["item"]["measurement"]["complete"])
        labels = [row["label"] for row in data["item"]["measurement"]["subassemblies"]]
        self.assertEqual(sorted(labels), ["Giriş", "Çıkış"])


class PartMatchProjectTests(DesignSubassembliesBase):
    def setUp(self):
        super().setUp()
        self.save_design(
            [
                {"label": "Giriş", "role": "in", "r20Ohm": "0.452"},
                {"label": "Çıkış", "role": "out", "r20Ohm": "0.0021"},
            ]
        )
        self.unit_path = self.seed_unit()

    def create_part(self, subassemblies, design="P1476", **body):
        payload = {"designNo": design, "subassemblies": subassemblies, **body}
        handler = FakeDesignHandler(payload)
        handler.handle_admin_part_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data["item"]["id"]

    def attach(self, ids):
        handler = FakeDesignHandler({"parts": ids})
        handler.handle_admin_work_order_parts(self.unit_path)
        return handler.result

    def part_ids(self, in_values, out_values=None, temp=20):
        out_values = out_values or [0.0021, 0.0021, 0.0021]
        return [
            self.create_part(
                [
                    {
                        "label": "Giriş",
                        "material": "cu",
                        "tempC": temp,
                        "rtOhm": in_side,
                    },
                    {
                        "label": "Çıkış",
                        "material": "cu",
                        "tempC": temp,
                        "rtOhm": out_side,
                    },
                ]
            )
            for in_side, out_side in zip(in_values, out_values)
        ]

    def test_within_tolerance_passes(self):
        ids = self.part_ids([0.4521, 0.4522, 0.4520])
        data, status = self.attach(ids)
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            match = server.unit_part_match(conn, "u1")
        self.assertTrue(match["complete"])
        self.assertTrue(match["passed"])
        self.assertTrue(match["project"]["available"])
        self.assertEqual([bucket["label"] for bucket in match["subassemblies"]], ["Giriş", "Çıkış"])
        self.assertTrue(all(bucket["ok"] for bucket in match["subassemblies"]))

    def test_project_deviation_blocks_even_with_low_spread(self):
        with server.db_connect() as conn:
            server.design_subassemblies_save(
                conn,
                "P1476",
                [
                    {
                        "label": "Giriş",
                        "role": "in",
                        "voltage_kv": 1.0,
                        "r75_ohm": 0.5,
                        "r20_ohm": 0.40,
                        "ff20_ohm": None,
                    },
                    {
                        "label": "Çıkış",
                        "role": "out",
                        "voltage_kv": 0.4,
                        "r75_ohm": 0.0023,
                        "r20_ohm": 0.0021,
                        "ff20_ohm": None,
                    },
                ],
                "Test",
                int(time.time()),
            )
        ids = self.part_ids([0.4521, 0.4522, 0.4520])
        data, status = self.attach(ids)
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            match = server.unit_part_match(conn, "u1")
        self.assertTrue(match["complete"])
        self.assertFalse(match["passed"])
        bucket = next(row for row in match["subassemblies"] if row["label"] == "Giriş")
        self.assertTrue(bucket["spreadOk"])
        self.assertFalse(bucket["devOk"])
        self.assertGreater(bucket["maxDevPct"], 5)

    def test_spread_blocks_even_when_project_bucket_matches(self):
        with server.db_connect() as conn:
            server.design_subassemblies_save(
                conn,
                "P1476",
                [
                    {
                        "label": "Giriş",
                        "role": "in",
                        "voltage_kv": 1.0,
                        "r75_ohm": 0.5,
                        "r20_ohm": 0.452,
                        "ff20_ohm": None,
                    },
                    {
                        "label": "Çıkış",
                        "role": "out",
                        "voltage_kv": 0.4,
                        "r75_ohm": 0.0023,
                        "r20_ohm": 0.0021,
                        "ff20_ohm": None,
                    },
                ],
                "Test",
                int(time.time()),
            )
        ids = self.part_ids([0.430, 0.452, 0.474])
        data, status = self.attach(ids)
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            match = server.unit_part_match(conn, "u1")
        self.assertFalse(match["passed"])
        bucket = next(row for row in match["subassemblies"] if row["label"] == "Giriş")
        self.assertFalse(bucket["spreadOk"])
        self.assertGreater(bucket["spreadPct"], 5)

    def test_final_gate_reports_project_deviation(self):
        with server.db_connect() as conn:
            server.design_subassemblies_save(
                conn,
                "P1476",
                [
                    {
                        "label": "Giriş",
                        "role": "in",
                        "voltage_kv": 1.0,
                        "r75_ohm": 0.5,
                        "r20_ohm": 0.40,
                        "ff20_ohm": None,
                    },
                    {
                        "label": "Çıkış",
                        "role": "out",
                        "voltage_kv": 0.4,
                        "r75_ohm": 0.0023,
                        "r20_ohm": 0.0021,
                        "ff20_ohm": None,
                    },
                ],
                "Test",
                int(time.time()),
            )
        ids = self.part_ids([0.4521, 0.4522, 0.4520])
        self.attach(ids)
        handler = FakeDesignHandler({"serialNo": "P1476 020432"})
        handler.handle_admin_work_order_final(self.unit_path)
        data, status = handler.result
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "part_match")
        self.assertIn("proje sapması", data["error"])

    def test_incomplete_subassembly_keeps_match_incomplete(self):
        ids = self.part_ids([0.4521, 0.4522, 0.4520])
        self.attach(ids)
        with server.db_connect() as conn:
            conn.execute(
                "DELETE FROM part_subassemblies WHERE part_id = ? AND label = 'Çıkış'",
                (ids[0],),
            )
        with server.db_connect() as conn:
            match = server.unit_part_match(conn, "u1")
        self.assertFalse(match["complete"])
        self.assertFalse(match["passed"])
        self.assertEqual(match["missing"], ["P1476 B00001"])


class DesignPermissionTests(unittest.TestCase):
    def test_permission_mapping(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/design-subassemblies"),
            ("any",),
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/design-subassemblies"),
            ("owner",),
        )


if __name__ == "__main__":
    unittest.main()
