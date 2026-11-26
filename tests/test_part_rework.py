"""Personel yeniden işleme sonrası parçayı stoğa kazandırır.

Calistirma: python3 -m unittest tests.test_part_rework -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_part_plan import FakeHandler  # noqa: E402
from tests.test_part_stock import StockBase  # noqa: E402


class StaffHandler(FakeHandler):
    staff = {
        "id": "s1",
        "name": "Ayşe Yılmaz",
        "role": "staff",
        "status": "active",
    }

    def current_staff(self, conn):
        return self.staff

    active_staff_row = server.ProfesörHandler.active_staff_row
    handle_my_part_rework = server.ProfesörHandler.handle_my_part_rework


class ReworkTests(StockBase):
    def mark_rework(self, part_id, nc_ref="", nc_id=0):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE parts SET disposition = 'rework', "
                "disposition_nc_id = ?, disposition_nc_ref = ?, "
                "disposition_reason = 'Alt montaj yeniden işlemede', "
                "disposition_by = 'Test', disposition_at = ? WHERE id = ?",
                (nc_id, nc_ref, now, part_id),
            )

    def open_nc(self, part_id):
        row = self.part_row(part_id)
        now = int(time.time())
        with server.db_connect() as conn:
            cursor = conn.execute(
                "INSERT INTO nonconformities(ref_no, category, title, "
                "description, part_id, serial_no, status, created_at) "
                "VALUES('UGN-RW1','subassembly','Alt montaj sapması','Alt montaj sapması',"
                "?,?,'open',?)",
                (part_id, row["serial"], now),
            )
            return "UGN-RW1", cursor.lastrowid

    def rework(self, part_id, body=None):
        handler = StaffHandler(body if body is not None else {})
        handler.handle_my_part_rework(part_id)
        return handler.result

    def test_requires_descriptive_note(self):
        ids = self.parts([0.4520])
        self.mark_rework(ids[0])
        data, status = self.rework(ids[0], {"note": "bitti"})
        self.assertEqual(status, 400, data)
        self.assertIn("en az 10 karakter", data["error"])
        self.assertEqual(self.part_row(ids[0])["disposition"], "rework")

    def test_returns_reworked_part_to_stock(self):
        ids = self.parts([0.4520])
        ref, nc_id = self.open_nc(ids[0])
        self.mark_rework(ids[0], nc_ref=ref, nc_id=nc_id)
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE nonconformities SET status = 'closed' WHERE id = ?",
                (nc_id,),
            )
        data, status = self.rework(
            ids[0], {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 200, data)
        self.assertTrue(data["ok"])
        self.assertEqual(data["item"]["stockState"], "stock")
        row = self.part_row(ids[0])
        self.assertEqual(row["disposition"], "")
        self.assertEqual(row["disposition_nc_ref"], "")
        self.assertEqual(row["rework_note"], "Alt montaj makinesinde yeniden sarıldı")
        self.assertEqual(row["rework_done_by"], "Ayşe Yılmaz")
        self.assertGreater(row["rework_done_at"], 0)
        self.assertIn("part.rework.done", self.audit_actions())

    def test_refuses_part_with_open_nonconformity(self):
        ids = self.parts([0.4520])
        ref, nc_id = self.open_nc(ids[0])
        self.mark_rework(ids[0], nc_ref=ref, nc_id=nc_id)
        data, status = self.rework(
            ids[0], {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 409, data)
        self.assertIn(ref, data["error"])
        self.assertEqual(self.part_row(ids[0])["disposition"], "rework")

    def test_refuses_part_not_in_rework(self):
        ids = self.parts([0.4520])
        data, status = self.rework(
            ids[0], {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 409, data)
        self.assertIn("yeniden işlemede değil", data["error"])

    def test_refuses_scrapped_part(self):
        ids = self.parts([0.4520])
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE parts SET retired = 1, retired_reason = 'Hurda', "
                "retired_at = ?, disposition = 'scrap' WHERE id = ?",
                (now, ids[0]),
            )
        data, status = self.rework(
            ids[0], {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 409, data)
        self.assertIn("hurda", data["error"])

    def test_refuses_part_bound_to_a_unit(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.mark_rework(ids[0])
        self.bind(self.units[0], ids)
        data, status = self.rework(
            ids[0], {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 409, data)
        self.assertIn("birime bağlı", data["error"])
        self.assertEqual(self.part_row(ids[0])["disposition"], "rework")

    def test_unknown_part_is_reported(self):
        data, status = self.rework(
            "part_missing", {"note": "Alt montaj makinesinde yeniden sarıldı"}
        )
        self.assertEqual(status, 404, data)


if __name__ == "__main__":
    unittest.main()
