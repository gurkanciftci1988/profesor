"""Tolerans dışı ölçümde tek işlemde hizmet dışı + uygunsuzluk (Paket B).

Calistirma: python3 -m unittest tests.test_part_reject -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_part_stock import StockBase, StockHandler  # noqa: E402


class RejectHandler(StockHandler):
    handle_admin_part_reject = server.ProfesörHandler.handle_admin_part_reject


class PartRejectTests(StockBase):
    def reject(self, part_id, **body):
        handler = RejectHandler(body)
        handler.handle_admin_part_reject(part_id)
        return handler.result

    def nc_rows(self, serial):
        with server.db_connect() as conn:
            return conn.execute(
                "SELECT * FROM nonconformities WHERE serial_no = ? "
                "ORDER BY created_at",
                (serial,),
            ).fetchall()

    def serial_of(self, part_id):
        return self.part_row(part_id)["serial"]

    def test_retires_part_and_opens_nc(self):
        ids = self.parts([0.5000])
        serial = self.serial_of(ids[0])
        data, status = self.reject(
            ids[0], subassemblyNo="Giriş", reason="TTR sonrası ölçüm"
        )
        self.assertEqual(status, 200, data)
        self.assertTrue(data["refNo"].startswith("UGN-"))
        row = self.part_row(ids[0])
        self.assertEqual(row["retired"], 1)
        self.assertIn(data["refNo"], row["retired_reason"])
        self.assertIn("TTR sonrası ölçüm", row["retired_reason"])
        ncs = self.nc_rows(serial)
        self.assertEqual(len(ncs), 1)
        nc = ncs[0]
        self.assertEqual(nc["design_no"], "P2040")
        self.assertEqual(nc["subassembly_no"], "Giriş")
        self.assertEqual(nc["test_type"], "contact_resistance")
        self.assertIn("+10.62%", nc["technical_detail"])
        self.assertIn("TTR sonrası ölçüm", nc["technical_detail"])
        self.assertIn("hizmet dışı bırakıldı", nc["description"])
        actions = self.audit_actions()
        self.assertIn("part.retire", actions)
        self.assertIn("report.create", actions)

    def test_within_tolerance_is_refused(self):
        ids = self.parts([0.4521])
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("tolerans", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        self.assertEqual(self.nc_rows(self.serial_of(ids[0])), [])

    def set_unit(self, unit, **fields):
        sets = ", ".join("%s = ?" % key for key in fields)
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE work_order_units SET %s WHERE id = ?" % sets,
                tuple(fields.values()) + (unit["id"],),
            )

    def unit_part_ids(self, unit):
        with server.db_connect() as conn:
            return [
                row["part_id"]
                for row in conn.execute(
                    "SELECT part_id FROM unit_parts WHERE unit_id = ? "
                    "ORDER BY slot",
                    (unit["id"],),
                )
            ]

    def test_planned_part_is_removed_from_unit(self):
        ids = self.parts([0.5000, 0.4520, 0.4521])
        self.bind(self.units[0], ids)
        serial = self.serial_of(ids[0])
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 200, data)
        self.assertIn("plandan çıkarıldı", data["message"])
        self.assertEqual(self.unit_part_ids(self.units[0]), ids[1:])
        self.assertEqual(self.part_row(ids[0])["retired"], 1)
        nc = self.nc_rows(serial)[0]
        self.assertEqual(nc["work_ref"], "IE-2026-001")
        summaries = []
        with server.db_connect() as conn:
            summaries = [
                row["summary"]
                for row in conn.execute(
                    "SELECT summary FROM audit_log WHERE action = 'part.stock' "
                    "ORDER BY rowid"
                )
            ]
        self.assertTrue(
            any("planından çıkarıldı" in text for text in summaries), summaries
        )

    def test_accepted_part_is_refused(self):
        ids = self.parts([0.5000, 0.4520, 0.4521])
        self.bind(self.units[0], ids)
        self.set_unit(self.units[0], pre_status="confirmed")
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("birime bağlı", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        self.assertEqual(self.nc_rows(self.serial_of(ids[0])), [])
        self.assertEqual(len(self.unit_part_ids(self.units[0])), 3)

    def test_quarantined_unit_part_is_refused(self):
        ids = self.parts([0.5000, 0.4520, 0.4521])
        self.bind(self.units[0], ids)
        self.set_unit(self.units[0], quarantine=1)
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("birime bağlı", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        self.assertEqual(len(self.unit_part_ids(self.units[0])), 3)

    def test_retired_part_is_refused(self):
        ids = self.parts([0.5000])
        self.retire(ids[0])
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("zaten hizmet dışı", data["error"])

    def test_open_nc_blocks_retire(self):
        ids = self.parts([0.5000])
        serial = self.serial_of(ids[0])
        with server.db_connect() as conn:
            error, _, _ = server.create_nonconformity(
                conn,
                {"owner": True, "staff": None},
                ("owner", "Sahip", "owner"),
                {
                    "category": "subassembly",
                    "description": "Mevcut açık uygunsuzluk kaydı",
                    "designNo": "P2040",
                    "serialNo": serial,
                    "subassemblyNo": "Giriş",
                    "testType": "contact_resistance",
                },
            )
        self.assertIsNone(error)
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("açık uygunsuzluk", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        self.assertEqual(len(self.nc_rows(serial)), 1)

    def test_reserved_part_is_cleared_and_nc_links_work_order(self):
        ids = self.parts([0.5000])
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 200, data)
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 200, data)
        row = self.part_row(ids[0])
        self.assertEqual(row["reserved_wo_id"], "")
        self.assertEqual(row["reserved_at"], 0)
        nc = self.nc_rows(row["serial"])[0]
        self.assertEqual(nc["work_ref"], "IE-2026-001")

    def test_unmeasured_part_is_refused(self):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO parts(id, serial, seq_no, design_no, material, "
                "created_by, created_at, updated_at) VALUES("
                "'part_raw','P2040 B09999',999,'P2040','cu','Test',?,?)",
                (now, now),
            )
        data, status = self.reject("part_raw", subassemblyNo="Giriş")
        self.assertEqual(status, 409, data)
        self.assertIn("ölçümü tamamlanmadan", data["error"])

    def test_unknown_subassembly_is_refused(self):
        ids = self.parts([0.5000])
        data, status = self.reject(ids[0], subassemblyNo="Ara")
        self.assertEqual(status, 409, data)
        self.assertIn("ölçümü tamamlanmamış", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)

    def test_missing_part_returns_404(self):
        data, status = self.reject("part_yok", subassemblyNo="Giriş")
        self.assertEqual(status, 404, data)


if __name__ == "__main__":
    unittest.main()
