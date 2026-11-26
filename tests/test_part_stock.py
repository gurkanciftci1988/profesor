"""Parça stok defteri: türetilmiş durum, rezervasyon ve havuz kuralları.

Calistirma: python3 -m unittest tests.test_part_stock -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_part_plan import FakeHandler, PlanBase  # noqa: E402


class StockHandler(FakeHandler):
    handle_admin_part_stock = server.ProfesörHandler.handle_admin_part_stock
    handle_admin_part_stock_update = (
        server.ProfesörHandler.handle_admin_part_stock_update
    )


class StockBase(PlanBase):
    def setUp(self):
        super().setUp()
        self.seed(quantity=2)
        self.project()

    def add_work_order(self, wo_id="wo2", code="IE-2026-002", design="P2040"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO quotes(id, code, status, customer_name, "
                "quantity, power_w, design_no, payload, created_at, "
                "updated_at) VALUES('q2','TKF-2026-011','approved',"
                "'Enerji B.Ş.',1,1600,?,'{}',?,?)",
                (design, now, now),
            )
            conn.execute(
                "INSERT INTO work_orders(id, code, quote_id, design_no, "
                "customer, quantity, rating, voltage, notes, created_by, "
                "created_at, updated_at) VALUES(?,?,'q2',?,'Enerji B.Ş.',1,"
                "'1600 W','400','','Test',?,?)",
                (wo_id, code, design, now, now),
            )
        return wo_id

    def stock(self, state="", design=""):
        query = "?state=%s&design=%s" % (state, design)
        handler = StockHandler(path="/api/admin/part-stock" + query)
        handler.command = "GET"
        handler.handle_admin_part_stock()
        return handler.result

    def reserve(self, part_id, wo_id="wo1"):
        handler = StockHandler({"action": "reserve", "workOrderId": wo_id})
        handler.handle_admin_part_stock_update(part_id)
        return handler.result

    def release(self, part_id):
        handler = StockHandler({"action": "release"})
        handler.handle_admin_part_stock_update(part_id)
        return handler.result

    def set_location(self, part_id, location):
        handler = StockHandler({"action": "location", "location": location})
        handler.handle_admin_part_stock_update(part_id)
        return handler.result

    def retire(self, part_id, reason="Test"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE parts SET retired = 1, retired_reason = ?, "
                "retired_at = ? WHERE id = ?",
                (reason, now, part_id),
            )

    def part_row(self, part_id):
        with server.db_connect() as conn:
            return conn.execute(
                "SELECT * FROM parts WHERE id = ?", (part_id,)
            ).fetchone()

    def bind_handler(self, unit, ids):
        handler = FakeHandler({"parts": ids})
        handler.handle_admin_work_order_parts("wo1/units/%s" % unit["id"])
        return handler.result


class PartStockTests(StockBase):
    def test_snapshot_derives_state_and_counts(self):
        ids = self.parts([0.4520, 0.4521, 0.4522, 0.4523, 0.4524, 0.4525])
        self.bind(self.units[0], ids[:3])
        self.assertEqual(self.reserve(ids[3])[1], 200)
        self.retire(ids[4])
        data, status = self.stock()
        self.assertEqual(status, 200, data)
        summary = data["summary"]
        self.assertEqual(summary["total"], 6)
        self.assertEqual(summary["assigned"], 0)
        self.assertEqual(summary["reserved"], 4)
        self.assertEqual(summary["retired"], 1)
        self.assertEqual(summary["stock"], 1)
        self.assertEqual(summary["pendingMeasure"], 0)
        items = {item["id"]: item for item in data["items"]}
        self.assertEqual(items[ids[0]]["stockState"], "reserved")
        self.assertEqual(items[ids[0]]["reservation"]["source"], "unit")
        self.assertEqual(items[ids[0]]["reservation"]["unitNo"], 1)
        self.assertEqual(items[ids[3]]["stockState"], "reserved")
        self.assertEqual(items[ids[3]]["reservation"]["source"], "manual")
        self.assertEqual(items[ids[4]]["stockState"], "retired")
        self.assertEqual(items[ids[5]]["stockState"], "stock")

    def test_snapshot_filters_by_state_and_design(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.retire(ids[0])
        self.parts([0.3000, 0.3001, 0.3002], design="P3000")
        data, _ = self.stock(state="stock")
        self.assertEqual(len(data["items"]), 5)
        self.assertTrue(all(item["stockState"] == "stock" for item in data["items"]))
        data, _ = self.stock(state="stock", design="P3000")
        self.assertEqual(len(data["items"]), 3)
        self.assertTrue(all(item["designNo"] == "P3000" for item in data["items"]))
        data, status = self.stock(state="bogus")
        self.assertEqual(status, 400)
        self.assertIn("Geçersiz stok durumu", data["error"])

    def test_pending_measurement_is_counted(self):
        self.parts([0.4520, 0.4521, 0.4522])
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO parts(id, serial, seq_no, design_no, created_by, "
                "created_at, updated_at) VALUES('part_x','P2040-BPX',99,"
                "'P2040','Test',?,?)",
                (now, now),
            )
        data, _ = self.stock()
        self.assertEqual(data["summary"]["stock"], 4)
        self.assertEqual(data["summary"]["pendingMeasure"], 1)
        self.assertEqual(self.reserve("part_x")[1], 409)

    def test_reserve_requires_work_order_and_matching_design(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.add_work_order(design="P3000")
        data, status = self.reserve(ids[0], wo_id="")
        self.assertEqual(status, 400)
        data, status = self.reserve(ids[0], wo_id="wo2")
        self.assertEqual(status, 409)
        self.assertIn("tasarımına ait", data["error"])
        data, status = self.reserve(ids[0], wo_id="missing")
        self.assertEqual(status, 404)
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["stockState"], "reserved")
        self.assertEqual(data["item"]["reservation"]["workOrder"], "IE-2026-001")
        self.assertEqual(data["item"]["reservation"]["by"], "Sahip")
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 200)
        self.assertIn("zaten rezerve", data["message"])
        actions = self.audit_actions()
        self.assertEqual(actions.count("part.stock"), 1)

    def test_reserve_conflicts_between_work_orders(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.add_work_order()
        self.assertEqual(self.reserve(ids[0], wo_id="wo1")[1], 200)
        data, status = self.reserve(ids[0], wo_id="wo2")
        self.assertEqual(status, 409)
        self.assertIn("zaten IE-2026-001", data["error"])

    def test_reserve_rejects_unit_matched_and_retired(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids[:3])
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 409)
        self.assertIn("birime eşleştirilmiş", data["error"])
        data, status = self.release(ids[0])
        self.assertEqual(status, 409)
        self.assertIn("birime eşleştirilmiş", data["error"])
        self.retire(ids[0])
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 409)

    def test_release_returns_part_to_stock(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.assertEqual(self.reserve(ids[0])[1], 200)
        data, status = self.release(ids[0])
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["stockState"], "stock")
        self.assertIsNone(data["item"]["reservation"])
        data, status = self.release(ids[0])
        self.assertEqual(status, 409)
        self.assertEqual(
            [row for row in self.audit_actions() if row == "part.stock"],
            ["part.stock", "part.stock"],
        )

    def test_location_is_audited_and_searchable(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        data, status = self.set_location(ids[0], "Raf A-3")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["location"], "Raf A-3")
        self.assertEqual(self.part_row(ids[0])["location"], "Raf A-3")
        handler = StockHandler(path="/api/admin/part-stock?q=Raf")
        handler.command = "GET"
        handler.handle_admin_part_stock()
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual([item["id"] for item in data["items"]], [ids[0]])
        data, status = self.set_location(ids[0], "")
        self.assertEqual(status, 200)
        summaries = []
        with server.db_connect() as conn:
            summaries = [
                row["summary"]
                for row in conn.execute(
                    "SELECT summary FROM audit_log WHERE action = 'part.stock' "
                    "ORDER BY rowid"
                )
            ]
        self.assertEqual(
            summaries,
            [
                "%s · konum: — → Raf A-3" % self.serial_of(ids[0]),
                "%s · konum: Raf A-3 → —" % self.serial_of(ids[0]),
            ],
        )

    def serial_of(self, part_id):
        return self.part_row(part_id)["serial"]


class PartStockPoolTests(StockBase):
    def test_plan_skips_parts_reserved_for_other_work_order(self):
        ids = self.parts(
            [0.4520, 0.4521, 0.4522, 0.4530, 0.4531, 0.4532]
        )
        self.add_work_order()
        self.assertEqual(self.reserve(ids[0], wo_id="wo2")[1], 200)
        self.assertEqual(self.reserve(ids[3], wo_id="wo1")[1], 200)
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        planned = {
            slot["id"] for entry in plan["plans"] for slot in entry["slots"]
        }
        self.assertNotIn(ids[0], planned)
        self.assertIn(ids[3], planned)
        self.assertEqual(plan["pool"]["measured"], 5)

    def test_apply_clears_reservation_of_bound_part(self):
        ids = self.parts(
            [0.4520, 0.4521, 0.4522, 0.4530, 0.4531, 0.4532]
        )
        for part_id in ids:
            self.assertEqual(self.reserve(part_id, wo_id="wo1")[1], 200)
        data, status = self.apply_plan()
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            reserved = conn.execute(
                "SELECT COUNT(*) AS n FROM parts WHERE reserved_wo_id != ''"
            ).fetchone()["n"]
        self.assertEqual(reserved, 0)

    def test_replacement_rejects_spare_reserved_for_other_work_order(self):
        ids = self.parts(
            [0.4520, 0.4521, 0.4522, 0.4530, 0.4531, 0.4532]
        )
        self.bind(self.units[0], ids[:3])
        self.bind(self.units[1], ids[3:6])
        spare = self.parts([0.4540])[0]
        self.add_work_order()
        self.assertEqual(self.reserve(spare, wo_id="wo2")[1], 200)
        data, status = self.replacement(self.units[0], 2)
        self.assertEqual(status, 200, data)
        candidate_ids = {row["id"] for row in data["plan"]["candidates"]}
        self.assertNotIn(spare, candidate_ids)
        data, status = self.replace(self.units[0], 2, spare)
        self.assertEqual(status, 409)
        self.assertIn("adaylar", data["error"])

    def test_replacement_clears_own_reservation_and_reserves(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids)
        spare = self.parts([0.4540])[0]
        self.assertEqual(self.reserve(spare, wo_id="wo1")[1], 200)
        data, status = self.replace(self.units[0], 2, spare)
        self.assertEqual(status, 200, data)
        row = self.part_row(spare)
        self.assertEqual(row["reserved_wo_id"], "")
        self.assertEqual(self.part_stock_state_of(spare), "reserved")
        retired = self.part_row(ids[1])
        self.assertEqual(retired["retired"], 1)
        self.assertEqual(retired["reserved_wo_id"], "")

    def part_stock_state_of(self, part_id):
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM parts WHERE id = ?", (part_id,)
            ).fetchone()
            usage = server.part_usage(conn, part_id)
            return server.part_stock_state(row, usage)

    def test_manual_binding_uses_and_clears_reservation(self):
        ids = self.parts([0.4520, 0.4521, 0.4522, 0.4530, 0.4531, 0.4532])
        self.add_work_order()
        for part_id in ids[:3]:
            self.assertEqual(self.reserve(part_id, wo_id="wo1")[1], 200)
        self.assertEqual(self.reserve(ids[3], wo_id="wo2")[1], 200)
        data, status = self.bind_handler(self.units[0], ids[:3])
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            reserved = conn.execute(
                "SELECT COUNT(*) AS n FROM parts WHERE id IN (?,?,?) "
                "AND reserved_wo_id != ''",
                tuple(ids[:3]),
            ).fetchone()["n"]
        self.assertEqual(reserved, 0)
        data, status = self.bind_handler(self.units[1], [ids[3], ids[4], ids[5]])
        self.assertEqual(status, 409)
        self.assertIn("rezerve", data["error"])


class StaffStockHandler:
    def __init__(self, row=None, path=None):
        self.row = row
        self.sent = []
        self.path = path or "/api/my/part-stock"

    def current_staff(self, conn):
        return self.row

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    active_staff_row = server.ProfesörHandler.active_staff_row
    handle_my_part_stock = server.ProfesörHandler.handle_my_part_stock

    @property
    def result(self):
        return self.sent[-1]


class StaffStockTests(StockBase):
    def call(self, row=None, path=None):
        handler = StaffStockHandler(
            row or {"id": "s1", "name": "Demo Personel", "status": "active"}, path
        )
        handler.handle_my_part_stock()
        return handler.result

    def test_staff_sees_snapshot_with_counts(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        data, status = self.call()
        self.assertEqual(status, 200)
        self.assertEqual(data["summary"]["total"], 3)
        self.assertEqual(data["summary"]["stock"], 3)
        self.assertEqual(
            sorted(item["serial"] for item in data["items"]),
            sorted(self.part_row(part_id)["serial"] for part_id in ids),
        )
        self.assertTrue(all(item["stockState"] == "stock" for item in data["items"]))

    def test_staff_snapshot_honors_filters(self):
        self.parts([0.4520, 0.4521, 0.4522])
        self.parts([0.3000, 0.3001], design="P3000")
        data, status = self.call(path="/api/my/part-stock?design=P3000")
        self.assertEqual(status, 200)
        self.assertEqual(data["summary"]["total"], 2)
        self.assertEqual(
            {item["designNo"] for item in data["items"]}, {"P3000"}
        )
        serial = data["items"][0]["serial"]
        found, status = self.call(path="/api/my/part-stock?q=%s" % serial)
        self.assertEqual(status, 200)
        self.assertEqual([item["serial"] for item in found["items"]], [serial])

    def test_pending_staff_is_refused(self):
        data, status = self.call({"id": "s1", "name": "Demo", "status": "pending"})
        self.assertEqual(status, 403)
        self.assertEqual(data["status"], "pending")

    def test_invalid_state_is_rejected(self):
        data, status = self.call(path="/api/my/part-stock?state=bogus")
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main()
