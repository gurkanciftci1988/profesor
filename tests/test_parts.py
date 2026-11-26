"""Parça sicili, seri üretimi ve QR veri sözleşmesi.

Calistirma: python3 -m unittest tests.test_parts -v
"""

import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakePartHandler:
    path = "/api/admin/parts"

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

    handle_admin_parts = server.ProfesörHandler.handle_admin_parts
    handle_admin_part_detail = server.ProfesörHandler.handle_admin_part_detail
    handle_admin_part_create = server.ProfesörHandler.handle_admin_part_create
    handle_admin_part_save = server.ProfesörHandler.handle_admin_part_save

    @property
    def result(self):
        return self.sent[-1]


class PartBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def create(self, **body):
        body.setdefault("designNo", "P2040")
        handler = FakePartHandler(body)
        handler.handle_admin_part_create()
        return handler.result

    def created(self, **body):
        data, status = self.create(**body)
        self.assertEqual(status, 200, data)
        return data["item"]


class PartModelTests(PartBase):
    def test_serial_sequence_is_per_design(self):
        first = self.created(designNo="P2040")
        second = self.created(designNo="P2040")
        other = self.created(designNo="P3010")
        self.assertEqual(first["serial"], "P2040 B00001")
        self.assertEqual(second["serial"], "P2040 B00002")
        self.assertEqual(second["seqNo"], 2)
        self.assertEqual(other["serial"], "P3010 B00001")

    def test_design_is_normalized_and_required(self):
        item = self.created(designNo="  p2040 ")
        self.assertEqual(item["designNo"], "P2040")

        data, status = self.create(designNo="")
        self.assertEqual(status, 400, data)
        self.assertIn("P####", data["error"])

    def test_qr_payload_is_compact_json(self):
        item = self.created(
            designNo="P2040",
            workCenter="Üretim",
            powerW="1600 W",
            inVoltage="400",
            outVoltage="400 V",
            connectionType="Yıldız",
        )
        payload = json.loads(item["qr"])
        self.assertEqual(payload["type"], "profesor.part.v1")
        self.assertEqual(payload["serial"], "P2040 B00001")
        self.assertEqual(payload["designNo"], "P2040")
        self.assertEqual(payload["workCenter"], "Üretim")
        self.assertEqual(payload["sasNo"], "")
        self.assertNotIn("chassisNo", payload)
        self.assertEqual(payload["powerW"], 1600)
        self.assertEqual(payload["inVoltage"], "400")
        self.assertEqual(payload["outVoltage"], "400 V")
        self.assertEqual(payload["connectionType"], "Yıldız")
        self.assertNotIn(", ", item["qr"])

    def test_power_accepts_decimal_comma(self):
        item = self.created(powerW="2,5")
        self.assertEqual(item["powerW"], 2.5)

    def test_list_filters_by_design_and_term(self):
        self.created(designNo="P2040")
        self.created(designNo="P2040")
        self.created(designNo="P3010")

        handler = FakePartHandler(
            path="/api/admin/parts?design=P2040"
        )
        handler.handle_admin_parts()
        items, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(len(items["items"]), 2)
        self.assertTrue(
            all(row["designNo"] == "P2040" for row in items["items"])
        )

        handler = FakePartHandler(
            path="/api/admin/parts?q=P3010%20B00001"
        )
        handler.handle_admin_parts()
        found, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(len(found["items"]), 1)
        self.assertEqual(found["items"][0]["serial"], "P3010 B00001")

    def test_update_keeps_serial_and_rejects_design_change(self):
        item = self.created(designNo="P2040")
        handler = FakePartHandler(
            {
                "designNo": "P2040",
                "workCenter": "Üretim",
                "powerW": 1000,
                "inVoltage": "400",
                "outVoltage": "230",
                "connectionType": "Üçgen",
                "notes": "Test parçayı",
            }
        )
        handler.handle_admin_part_save(item["id"])
        data, status = handler.result
        self.assertEqual(status, 200, data)
        saved = data["item"]
        self.assertEqual(saved["serial"], "P2040 B00001")
        self.assertEqual(saved["workCenter"], "Üretim")
        self.assertEqual(saved["connectionType"], "Üçgen")
        self.assertEqual(saved["notes"], "Test parçayı")

        handler = FakePartHandler({"designNo": "P3010"})
        handler.handle_admin_part_save(item["id"])
        data, status = handler.result
        self.assertEqual(status, 409, data)
        self.assertIn("tasarım", data["error"])

    def test_detail_and_unknown_part(self):
        item = self.created()
        handler = FakePartHandler()
        handler.handle_admin_part_detail(item["id"])
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(data["item"]["serial"], item["serial"])

        handler = FakePartHandler()
        handler.handle_admin_part_detail("missing")
        data, status = handler.result
        self.assertEqual(status, 404, data)

    def test_audit_entries(self):
        item = self.created(designNo="P2040")
        handler = FakePartHandler({"designNo": "P2040", "workCenter": "Üretim"})
        handler.handle_admin_part_save(item["id"])
        with server.db_connect() as conn:
            rows = conn.execute(
                "SELECT action FROM audit_log WHERE entity = 'part' "
                "AND entity_id = ? ORDER BY id",
                (item["id"],),
            ).fetchall()
        self.assertEqual(
            [row["action"] for row in rows], ["part.create", "part.update"]
        )

    def test_permission_mapping_uses_engineering_module(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/parts"),
            ("module", "engineering", "view"),
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/parts"),
            ("module", "engineering", "edit"),
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/parts/part_1"),
            ("module", "engineering", "edit"),
        )


if __name__ == "__main__":
    unittest.main()
