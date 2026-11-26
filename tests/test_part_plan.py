"""3'lü parça gruplama önerisi ve uygunsuzluk sonrası yedek değişimi.

Calistirma: python3 -m unittest tests.test_part_plan -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeHandler:
    def __init__(self, body=None, path=None, admin=None):
        self.body = body
        self.sent = []
        self.path = path or "/api/admin/work-orders/x/part-plan"
        self.command = "POST"
        self.admin = admin

    def admin_context(self):
        if self.admin is not None:
            return self.admin
        return {"mode": "owner", "owner": True, "staff": None}

    def require_admin(self, owner=False):
        return self.admin_context()

    def read_json(self, limit=0):
        return self.body

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    handle_admin_work_order_part_plan = (
        server.ProfesörHandler.handle_admin_work_order_part_plan
    )
    handle_admin_work_order_part_replacement = (
        server.ProfesörHandler.handle_admin_work_order_part_replacement
    )
    handle_admin_work_order_part_replacement_apply = (
        server.ProfesörHandler.handle_admin_work_order_part_replacement_apply
    )
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )
    work_order_unit_target = server.ProfesörHandler.work_order_unit_target
    work_order_unit_response = server.ProfesörHandler.work_order_unit_response

    @property
    def result(self):
        return self.sent[-1]


class PlanBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()
        self._seq = 0

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def seed(self, quantity=2, design="P2040"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO quotes(id, code, status, customer_name, quantity, "
                "power_w, design_no, payload, created_at, updated_at) "
                "VALUES('q1','TKF-2026-010','approved','Enerji A.Ş.',"
                "?,1600,?,'{}',?,?)",
                (quantity, design, now, now),
            )
            conn.execute(
                "INSERT INTO work_orders(id, code, quote_id, design_no, "
                "customer, quantity, rating, voltage, notes, created_by, "
                "created_at, updated_at) VALUES('wo1','IE-2026-001','q1',?, "
                "'Enerji A.Ş.',?,'1600 W','400','','Test',?,?)",
                (design, quantity, now, now),
            )
            for unit_no in range(1, quantity + 1):
                conn.execute(
                    "INSERT INTO work_order_units(id, work_order_id, unit_no, "
                    "created_at, updated_at) VALUES(?,?,?,?,?)",
                    ("wu%d" % unit_no, "wo1", unit_no, now, now),
                )
        self.work_order = self.load()
        self.units = self.work_order["units"]

    def load(self):
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'wo1'"
            ).fetchone()
            return server.serialize_work_order(conn, row)

    def project(self, in_side=0.452, out_side=0.0021):
        now = int(time.time())
        with server.db_connect() as conn:
            server.design_subassemblies_save(
                conn,
                "P2040",
                [
                    {"label": "Giriş", "role": "in", "voltage_kv": 34.5,
                     "r75_ohm": None, "r20_ohm": in_side, "ff20_ohm": None},
                    {"label": "Çıkış", "role": "out", "voltage_kv": 0.4,
                     "r75_ohm": None, "r20_ohm": out_side, "ff20_ohm": None},
                ],
                "Test",
                now,
            )

    def parts(self, in_values, out_values=None, design="P2040"):
        now = int(time.time())
        ids = []
        with server.db_connect() as conn:
            for index, ohm in enumerate(in_values):
                self._seq += 1
                part_id = "part_p%04d" % self._seq
                serial = "%s-BP%05d" % (design, self._seq)
                conn.execute(
                    "INSERT INTO parts(id, serial, seq_no, design_no, "
                    "material, created_by, created_at, updated_at) "
                    "VALUES(?,?,?,?,'cu','Test',?,?)",
                    (part_id, serial, self._seq, design, now, now),
                )
                values = [
                    ("Giriş", "in", ohm),
                    (
                        "Çıkış",
                        "out",
                        (out_values or [0.0021] * len(in_values))[index],
                    ),
                ]
                for label, role, value in values:
                    conn.execute(
                        "INSERT INTO part_subassemblies(part_id, label, role, "
                        "material, rt_ohm, temp_c, r20_ohm, measured_by, "
                        "measured_at) VALUES(?,?,?,'cu',?,20,?,'Test',?)",
                        (part_id, label, role, value, value, now),
                    )
                conn.execute(
                    "UPDATE parts SET measured_by = 'Test', measured_at = ? "
                    "WHERE id = ?",
                    (now, part_id),
                )
                ids.append(part_id)
        return ids

    def plan(self):
        handler = FakeHandler()
        handler.handle_admin_work_order_part_plan("wo1")
        return handler.result

    def apply_plan(self):
        handler = FakeHandler()
        handler.handle_admin_work_order_part_plan("wo1", apply=True)
        return handler.result

    def replacement(self, unit, slot):
        handler = FakeHandler({"slot": slot})
        handler.handle_admin_work_order_part_replacement(
            "wo1/units/%s" % unit["id"]
        )
        return handler.result

    def replace(self, unit, slot, part_id, reason=""):
        handler = FakeHandler({"slot": slot, "partId": part_id, "reason": reason})
        handler.handle_admin_work_order_part_replacement_apply(
            "wo1/units/%s" % unit["id"]
        )
        return handler.result

    def bind(self, unit, ids):
        now = int(time.time())
        with server.db_connect() as conn:
            for slot, part_id in enumerate(ids, start=1):
                conn.execute(
                    "INSERT INTO unit_parts(unit_id, slot, part_id, "
                    "created_by, created_at) VALUES(?,?,?,'Test',?)",
                    (unit["id"], slot, part_id, now),
                )

    def audit_actions(self):
        with server.db_connect() as conn:
            return [
                row["action"]
                for row in conn.execute(
                    "SELECT action FROM audit_log ORDER BY created_at, rowid"
                )
            ]


class PartPlanTests(PlanBase):
    def test_groups_closest_triples_per_unit(self):
        self.seed(quantity=2)
        self.project()
        self.parts([0.4520, 0.4521, 0.4522, 0.4600, 0.4601, 0.4602])
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        self.assertEqual([row["unitNo"] for row in plan["plans"]], [1, 2])
        first = [row["serial"].rsplit("-", 1)[1] for row in plan["plans"][0]["slots"]]
        second = [row["serial"].rsplit("-", 1)[1] for row in plan["plans"][1]["slots"]]
        self.assertEqual(first, ["BP00001", "BP00002", "BP00003"])
        self.assertEqual(second, ["BP00004", "BP00005", "BP00006"])
        self.assertEqual(plan["pool"]["spares"], 0)
        self.assertTrue(all(row["passed"] for row in plan["plans"]))

    def test_fifteen_units_leave_five_spares(self):
        self.seed(quantity=15)
        self.project()
        self.parts([0.4520 + index * 0.0001 for index in range(50)])
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        self.assertEqual(len(plan["plans"]), 15)
        self.assertEqual(plan["pool"]["spares"], 5)
        self.assertEqual(plan["shortfall"], 0)
        self.assertEqual(
            sum(len(row["slots"]) for row in plan["plans"]), 45
        )

    def test_locked_units_are_reported_and_untouched(self):
        self.seed(quantity=2)
        self.project()
        self.parts([0.4520, 0.4521, 0.4522, 0.4530, 0.4531, 0.4532])
        self.bind(self.units[0], self.parts([0.4540, 0.4541, 0.4542]))
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE work_order_units SET final_status = 'confirmed' "
                "WHERE id = ?",
                (self.units[1]["id"],),
            )
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        self.assertEqual(plan["plans"], [])
        reasons = {row["unitNo"]: row["reason"] for row in plan["locked"]}
        self.assertEqual(reasons, {1: "reserved", 2: "final"})
        self.assertEqual(plan["pool"]["eligible"], 6)

    def test_rejected_parts_stay_out_of_plan(self):
        self.seed(quantity=2)
        self.project()
        self.parts([0.4520, 0.4521, 0.4522, 0.4900])
        incomplete = "P2040-BPX"
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO parts(id, serial, seq_no, design_no, created_by, "
                "created_at, updated_at) VALUES('part_none','%s',99,'P2040',"
                "'Test',?,?)" % incomplete,
                (now, now),
            )
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        self.assertEqual(len(plan["plans"]), 1)
        self.assertEqual(plan["shortfall"], 1)
        self.assertEqual(plan["pool"]["eligible"], 3)
        reasons = {row["serial"]: row["reason"] for row in plan["rejected"]}
        self.assertEqual(reasons["P2040-BP00004"], "deviation")
        self.assertEqual(reasons[incomplete], "measurement")

    def test_apply_writes_slots_and_audits(self):
        self.seed(quantity=2)
        self.project()
        ids = self.parts([0.4520, 0.4521, 0.4522, 0.4600, 0.4601, 0.4602])
        data, status = self.apply_plan()
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["item"]["units"][0]["partMatch"]["parts"]), 3)
        self.assertEqual(data["item"]["units"][1]["partMatch"]["count"], 3)
        with server.db_connect() as conn:
            rows = conn.execute(
                "SELECT unit_id, slot, part_id FROM unit_parts ORDER BY unit_id, slot"
            ).fetchall()
        self.assertEqual(len(rows), 6)
        self.assertEqual({row["part_id"] for row in rows}, set(ids))
        self.assertIn("work_order.part_plan", self.audit_actions())


class PartReplacementTests(PlanBase):
    def setUp(self):
        super().setUp()
        self.seed(quantity=1)
        self.project()
        ids = self.parts([0.4520, 0.4521, 0.4530, 0.4522])
        self.bound = ids[:3]
        self.spare = ids[3]
        self.bind(self.units[0], self.bound)

    def test_ranking_prefers_spare_that_fixes_spread(self):
        data, status = self.replacement(self.units[0], 3)
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        self.assertEqual(plan["current"]["serial"], "P2040-BP00003")
        self.assertEqual([row["id"] for row in plan["candidates"]], [self.spare])
        self.assertTrue(plan["candidates"][0]["passed"])

    def test_apply_swaps_slot_and_retires_old_part(self):
        data, status = self.replace(self.units[0], 3, self.spare, "TTR testi")
        self.assertEqual(status, 200, data)
        match = data["item"]["units"][0]["partMatch"]
        self.assertEqual([row["serial"] for row in match["parts"]][2], "P2040-BP00004")
        self.assertTrue(match["passed"])
        with server.db_connect() as conn:
            old = conn.execute(
                "SELECT * FROM parts WHERE id = ?", (self.bound[2],)
            ).fetchone()
        self.assertEqual(old["retired"], 1)
        self.assertIn("TTR testi", old["retired_reason"])
        self.assertIn("work_order.part_replace", self.audit_actions())
        plan, _ = self.plan()
        serials = {row["serial"] for row in plan["plan"]["spares"]}
        self.assertNotIn(old["serial"], serials)

    def test_retired_part_cannot_be_bound_manually(self):
        self.replace(self.units[0], 3, self.spare, "TTR testi")
        handler = FakeHandler(
            {"parts": [self.bound[0], self.bound[1], self.bound[2]]}
        )
        handler.handle_admin_work_order_parts(
            "wo1/units/%s" % self.units[0]["id"]
        )
        data, status = handler.result
        self.assertEqual(status, 409)
        self.assertIn("hizmet dışı", data["error"])

    def test_final_confirmed_unit_cannot_be_replaced(self):
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE work_order_units SET final_status = 'confirmed' "
                "WHERE id = ?",
                (self.units[0]["id"],),
            )
        data, status = self.replace(self.units[0], 3, self.spare)
        self.assertEqual(status, 409)
        self.assertIn("Son teyit", data["error"])


if __name__ == "__main__":
    unittest.main()
