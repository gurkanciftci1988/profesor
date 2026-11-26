"""Montaja aktarım: birim düzeyi rezerv, ön teyit bağlama, parti kapanışı.

Calistirma: python3 -m unittest tests.test_part_reserve -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_part_stock import StockBase, StockHandler  # noqa: E402


class ReserveHandler(StockHandler):
    handle_admin_work_order_pre = server.ProfesörHandler.handle_admin_work_order_pre
    handle_admin_work_order_final = (
        server.ProfesörHandler.handle_admin_work_order_final
    )


class ReserveBase(StockBase):
    def pre(self, unit, action="confirm", note=""):
        handler = ReserveHandler({"action": action, "note": note})
        handler.handle_admin_work_order_pre("wo1/units/%s" % unit["id"])
        return handler.result

    def final(self, unit, serial="P2040 204320"):
        handler = ReserveHandler({"action": "confirm", "serialNo": serial})
        handler.handle_admin_work_order_final("wo1/units/%s" % unit["id"])
        return handler.result

    def state_of(self, part_id):
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM parts WHERE id = ?", (part_id,)
            ).fetchone()
            usage = server.part_usage(conn, part_id)
            return server.part_stock_state(row, usage)

    def summaries(self, action="part.stock"):
        with server.db_connect() as conn:
            return [
                row["summary"]
                for row in conn.execute(
                    "SELECT summary FROM audit_log WHERE action = ? "
                    "ORDER BY rowid",
                    (action,),
                )
            ]


class PartReserveTests(ReserveBase):
    def test_pre_confirm_binds_reserved_parts(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids)
        self.assertEqual(self.state_of(ids[0]), "reserved")
        data, status = self.pre(self.units[0])
        self.assertEqual(status, 200, data)
        for part_id in ids:
            self.assertEqual(self.state_of(part_id), "assigned")
        summary = self.summaries()
        self.assertEqual(len(summary), 3)
        self.assertTrue(
            all("rezerve → birime bağlı" in text for text in summary), summary
        )

    def test_pre_reset_returns_parts_to_reserved(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids)
        self.assertEqual(self.pre(self.units[0])[1], 200)
        data, status = self.pre(self.units[0], action="reset")
        self.assertEqual(status, 200, data)
        self.assertEqual(self.state_of(ids[0]), "reserved")
        self.assertTrue(
            any("birime bağlı → rezerve" in text for text in self.summaries())
        )

    def test_batch_close_releases_unused_reservations(self):
        first = self.parts([0.4520, 0.4521, 0.4522])
        second = self.parts([0.4530, 0.4531, 0.4532])
        self.bind(self.units[0], first)
        self.bind(self.units[1], second)
        spare = self.parts([0.4540])[0]
        self.assertEqual(self.reserve(spare)[1], 200)
        self.assertEqual(self.pre(self.units[0])[1], 200)
        data, status = self.final(self.units[0])
        self.assertEqual(status, 200, data)
        self.assertEqual(self.part_row(spare)["reserved_wo_id"], "wo1")
        self.assertNotIn("parti kapandı", data["message"])
        self.assertEqual(self.pre(self.units[1])[1], 200)
        data, status = self.final(self.units[1], serial="P2040 204321")
        self.assertEqual(status, 200, data)
        self.assertIn("parti kapandı", data["message"])
        self.assertIn("1 rezerv", data["message"])
        self.assertEqual(self.part_row(spare)["reserved_wo_id"], "")
        self.assertEqual(self.state_of(spare), "stock")
        self.assertTrue(
            any("parti kapandı (otomatik)" in text for text in self.summaries())
        )

    def test_replacement_refused_after_pre_confirm(self):
        ids = self.parts([0.4520, 0.4521, 0.4522, 0.4530])
        self.bind(self.units[0], ids[:3])
        self.assertEqual(self.pre(self.units[0])[1], 200)
        data, status = self.replacement(self.units[0], 2)
        self.assertEqual(status, 409, data)
        self.assertIn("Montaj kabulü", data["error"])
        data, status = self.replace(self.units[0], 2, ids[3])
        self.assertEqual(status, 409, data)
        self.assertIn("Montaj kabulü", data["error"])


if __name__ == "__main__":
    unittest.main()
