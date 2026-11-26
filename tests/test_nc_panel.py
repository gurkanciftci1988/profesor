"""Panelden açılan ön-doldurulmuş uygunsuzluk (Paket 4c).

Calistirma: python3 -m unittest tests.test_nc_panel -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_design_subassemblies import (  # noqa: E402
    DesignSubassembliesBase,
    FakeDesignHandler,
)
from tests.test_work_orders import FakeWorkOrderHandler, WorkOrderBase  # noqa: E402


class FakeNcHandler:
    path = "/api/admin/nonconformities"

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

    handle_admin_nonconformity = server.ProfesörHandler.handle_admin_nonconformity

    @property
    def result(self):
        return self.sent[-1]


def nc_body(**overrides):
    body = {
        "category": "subassembly",
        "title": "Giriş direnç sapması · P2040-BT00001",
        "description": (
            "Parça direnç değeri proje değeri ile kıyaslanmış ve aradaki "
            "fark +10.00% olarak görülmüştür."
        ),
        "technicalDetail": "Alt montaj: Giriş · Ölçülen 20 °C: 0.5000 Ω",
        "designNo": "P2040",
        "serialNo": "P2040-BT00001",
        "subassemblyNo": "Giriş",
        "testType": "contact_resistance",
        "workRef": "IE-2026-001",
    }
    body.update(overrides)
    return body


class PanelNonconformityTest(unittest.TestCase):
    def setUp(self):
        import tempfile

        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def post(self, **overrides):
        handler = FakeNcHandler(nc_body(**overrides))
        handler.handle_admin_nonconformity()
        return handler.result

    def test_creates_prefilled_nonconformity(self):
        data, status = self.post()
        self.assertEqual(status, 200, data)
        self.assertTrue(data["refNo"].startswith("UGN-"))
        self.assertEqual(data["status"], "new")
        self.assertEqual(data["route"], "quality")
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM nonconformities WHERE id = ?", (data["id"],)
            ).fetchone()
            self.assertEqual(row["category"], "subassembly")
            self.assertEqual(row["design_no"], "P2040")
            self.assertEqual(row["serial_no"], "P2040-BT00001")
            self.assertEqual(row["subassembly_no"], "Giriş")
            self.assertEqual(row["test_type"], "contact_resistance")
            self.assertEqual(row["work_ref"], "IE-2026-001")
            self.assertEqual(row["staff_id"], "owner")
            self.assertTrue(row["technical_detail"])
            tr = conn.execute(
                "SELECT serial_no FROM products WHERE id = ?",
                (row["product_id"],),
            ).fetchone()
            self.assertEqual(tr["serial_no"], "P2040-BT00001")
            actions = {
                item["action"]
                for item in conn.execute(
                    "SELECT action FROM audit_log WHERE entity = "
                    "'nonconformity' AND entity_id = ?",
                    (str(data["id"]),),
                )
            }
            self.assertIn("report.create", actions)
            memory = conn.execute(
                "SELECT COUNT(*) c FROM memory_events "
                "WHERE kind = 'incident_pattern' AND ref_id = ?",
                (data["id"],),
            ).fetchone()["c"]
            self.assertEqual(memory, 1)

    def test_duplicate_guard_for_same_part_subassembly(self):
        first, status = self.post()
        self.assertEqual(status, 200, first)
        second, status = self.post()
        self.assertEqual(status, 409)
        self.assertIn(first["refNo"], second["error"])

    def test_spread_guard_without_serial(self):
        first, status = self.post(serialNo="", title="Giriş yayılımı")
        self.assertEqual(status, 200, first)
        second, status = self.post(serialNo="", title="Giriş yayılımı")
        self.assertEqual(status, 409)
        self.assertIn(first["refNo"], second["error"])
        # Farklı alt montaj aynı iş emrinde ayrı kayıt açabilir.
        third, status = self.post(serialNo="", subassemblyNo="Çıkış")
        self.assertEqual(status, 200, third)

    def test_description_required(self):
        data, status = self.post(description="kısa")
        self.assertEqual(status, 400)

    def test_permission_mapping_uses_quality_edit(self):
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/nonconformities"),
            ("module", "quality", "edit"),
        )


class PanelNonconformityGateTest(WorkOrderBase):
    def test_final_stays_blocked_after_nc_opened(self):
        self.seed_quote(quantity=1)
        item = self.created_item()
        unit = item["units"][0]
        path = "%s/units/%s" % (item["id"], unit["id"])
        handler = FakeWorkOrderHandler({"action": "confirm", "note": "Hazır"})
        handler.handle_admin_work_order_pre(path)
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.attach_parts(path, in_side=(0.4521, 0.5000, 0.4521))

        fake = FakeWorkOrderHandler({"serialNo": "20432"})
        fake.handle_admin_work_order_final(path)
        data, status = fake.result
        self.assertEqual(status, 409)
        self.assertEqual(data.get("code"), "part_match")

        nc = FakeNcHandler(
            nc_body(
                serialNo="",
                title="Giriş parçalar arası yayılım",
                workRef=item["code"],
                unitId=unit["id"],
            )
        )
        nc.handle_admin_nonconformity()
        created, status = nc.result
        self.assertEqual(status, 200, created)

        detail = FakeWorkOrderHandler()
        detail.handle_admin_work_order_detail(item["id"])
        data, status = detail.result
        self.assertEqual(status, 200, data)
        unit = data["item"]["units"][0]
        self.assertFalse(unit["canFinal"])
        self.assertEqual(unit["openNcs"][0]["refNo"], created["refNo"])
        types = {blocker["type"] for blocker in unit["blockers"]}
        self.assertIn("part_match", types)
        self.assertIn("nc", types)

        final = FakeWorkOrderHandler({"serialNo": "20432"})
        final.handle_admin_work_order_final(path)
        _, status = final.result
        self.assertEqual(status, 409)

    def test_incident_memory_raises_early_warning(self):
        now = int(time.time())
        with server.db_connect() as conn:
            for idx in range(3):
                nc_id, ref_no = server.insert_with_ref(
                    conn,
                    "nonconformities",
                    "UGN",
                    ["status", "created_at", "title"],
                    ("open", now - 100 + idx, "Geçmiş"),
                )
                server.record_incident_memory(
                    conn,
                    nc_id,
                    ref_no,
                    "Geçmiş",
                    "subassembly",
                    "",
                    "contact_resistance",
                    now - 100 + idx,
                )
        handler = FakeNcHandler(nc_body())
        handler.handle_admin_nonconformity()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.assertTrue(data["earlyWarning"])
        self.assertGreaterEqual(data["patternRepeats"], 4)


class FailingPartBlockerTest(DesignSubassembliesBase):
    def setUp(self):
        super().setUp()
        self.save_design(
            [
                {"label": "Giriş", "role": "in", "r20Ohm": "0.452"},
                {"label": "Çıkış", "role": "out", "r20Ohm": "0.0021"},
            ]
        )
        self.unit_path = self.seed_unit()

    def new_part(self, r_in, r_out=0.0021):
        handler = FakeDesignHandler(
            {
                "designNo": "P1476",
                "subassemblies": [
                    {
                        "label": "Giriş",
                        "material": "cu",
                        "tempC": 20,
                        "rtOhm": r_in,
                    },
                    {
                        "label": "Çıkış",
                        "material": "cu",
                        "tempC": 20,
                        "rtOhm": r_out,
                    },
                ],
            }
        )
        handler.handle_admin_part_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data["item"]["id"]

    def test_blocker_exposes_failing_parts(self):
        ids = [self.new_part(0.4521), self.new_part(0.5000), self.new_part(0.4521)]
        handler = FakeDesignHandler({"parts": ids})
        handler.handle_admin_work_order_parts(self.unit_path)
        self.assertEqual(handler.result[1], 200, handler.result)
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM work_order_units WHERE id = 'u1'"
            ).fetchone()
            unit = server.serialize_work_order_unit(conn, row)
        match = next(b for b in unit["blockers"] if b["type"] == "part_match")
        self.assertTrue(match["subassemblies"])
        bucket = next(b for b in match["subassemblies"] if b["label"] == "Giriş")
        self.assertEqual(len(bucket["parts"]), 3)
        self.assertEqual(len(bucket["failing"]), 1)
        failing = bucket["failing"][0]
        self.assertAlmostEqual(failing["r20Ohm"], 0.5, places=4)
        self.assertGreater(abs(failing["devPct"]), 5)
        self.assertFalse(unit["canFinal"])


if __name__ == "__main__":
    unittest.main()
