"""İş emri üretim rotası: aşama devri, sert birim bloğu ve bildirimler.

Calistirma: python3 -m unittest tests.test_work_order_route -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeAdminHandler:
    path = "/api/admin/work-orders"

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

    handle_admin_work_order_create = (
        server.ProfesörHandler.handle_admin_work_order_create
    )
    handle_admin_work_order_detail = (
        server.ProfesörHandler.handle_admin_work_order_detail
    )
    handle_admin_work_order_pre = server.ProfesörHandler.handle_admin_work_order_pre
    handle_admin_work_order_final = (
        server.ProfesörHandler.handle_admin_work_order_final
    )
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )
    work_order_unit_target = server.ProfesörHandler.work_order_unit_target
    work_order_unit_response = server.ProfesörHandler.work_order_unit_response

    @property
    def result(self):
        return self.sent[-1]


class FakeStaffHandler(FakeAdminHandler):
    def __init__(self, row, body=None):
        super().__init__(body)
        self.row = row

    def active_staff_row(self):
        return self.row

    handle_my_work_unit = server.ProfesörHandler.handle_my_work_unit
    handle_my_assign = server.ProfesörHandler.handle_my_assign


class RouteBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO quotes(id, code, status, customer_name, quantity, "
                "power_w, design_no, payload, created_at, updated_at) "
                "VALUES('q1', 'TKF-2026-001', 'approved', 'Enerji Dağıtım A.Ş.', "
                "1, 1600, 'P2040', '{\"inVoltage\": \"400\"}', ?, ?)",
                (now, now),
            )
        handler = FakeAdminHandler({"quoteId": "q1"})
        handler.handle_admin_work_order_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.item = data["item"]
        self.unit = self.item["units"][0]

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def add_staff(self, staff_id, name, department="Operasyon", role="staff", unit=""):
        now = int(time.time())
        key = server.unit_scope_key(unit) if unit else ""
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, first_name, last_name, department, "
                "role, status, unit_scope, unit_scope_key, created_at, "
                "registered_at, approved_at, last_seen) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    staff_id,
                    name,
                    name.split(" ")[0],
                    name.split(" ")[-1],
                    department,
                    role,
                    "active",
                    unit,
                    key,
                    now,
                    now,
                    now,
                    now,
                ),
            )

    def staff_row(self, staff_id):
        with server.db_connect() as conn:
            return conn.execute(
                "SELECT * FROM staff WHERE id = ?", (staff_id,)
            ).fetchone()

    def assign(self, staff_id):
        row = self.staff_row(staff_id)
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE work_order_units SET assigned_staff_id = ?, "
                "assigned_name = ?, assigned_by = 'Test', assigned_at = ?, "
                "updated_at = ? WHERE id = ?",
                (row["id"], row["name"], int(time.time()), int(time.time()),
                 self.unit["id"]),
            )

    def staff_call(self, staff_id, action, note=""):
        handler = FakeStaffHandler(
            self.staff_row(staff_id),
            {"id": self.unit["id"], "action": action, "note": note},
        )
        handler.handle_my_work_unit()
        return handler.result

    def stage_rows(self):
        with server.db_connect() as conn:
            return server.work_order_stage_rows(conn, self.unit["id"])

    def detail_unit(self):
        handler = FakeAdminHandler(None)
        handler.handle_admin_work_order_detail(self.item["id"])
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data["item"]["units"][0]

    def attach_parts(self):
        now = int(time.time())
        ids = []
        with server.db_connect() as conn:
            for index, ohm in enumerate((0.4521, 0.4522, 0.4520), start=1):
                part_id = "part_r%04d" % index
                conn.execute(
                    "INSERT INTO parts(id, serial, seq_no, design_no, "
                    "material, dc_in_ohm, dc_out_ohm, dc_temp_c, measured_by, "
                    "measured_at, created_by, created_at, updated_at) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        part_id,
                        "P2040 R%05d" % index,
                        index,
                        "P2040",
                        "cu",
                        ohm,
                        0.0021,
                        20,
                        "Test",
                        now,
                        "Test",
                        now,
                        now,
                    ),
                )
                ids.append(part_id)
        handler = FakeAdminHandler({"parts": ids})
        handler.handle_admin_work_order_parts(
            "%s/units/%s" % (self.item["id"], self.unit["id"])
        )
        data, status = handler.result
        self.assertEqual(status, 200, data)


class RouteModelTest(RouteBase):
    def test_new_order_opens_four_stages(self):
        rows = self.stage_rows()
        self.assertEqual(
            [(row["seq"], row["stage_key"], row["label"], row["unit_scope"])
             for row in rows],
            [
                (1, "alt montaj", "Talep", "Operasyon"),
                (2, "ara_test", "İnceleme", "Kalite"),
                (3, "montaj", "Uygulama", "Operasyon"),
                (4, "son_test", "Doğrulama", "Kalite"),
            ],
        )
        unit = self.detail_unit()
        self.assertTrue(unit["routed"])
        self.assertEqual(unit["stageKey"], "alt montaj")
        self.assertEqual(unit["stageUnit"], "Operasyon")
        self.assertEqual(unit["stageTotal"], 4)
        self.assertEqual(
            [step["state"] for step in unit["route"]],
            ["active", "waiting", "waiting", "waiting"],
        )
        self.assertEqual(unit["location"], "")

    def test_admin_one_shot_closes_route(self):
        pre = FakeAdminHandler({"action": "confirm"})
        pre.handle_admin_work_order_pre(
            "%s/units/%s" % (self.item["id"], self.unit["id"])
        )
        self.assertEqual(pre.result[1], 200, pre.result[0])
        self.attach_parts()
        final = FakeAdminHandler({"serialNo": "P2040 020432"})
        final.handle_admin_work_order_final(
            "%s/units/%s" % (self.item["id"], self.unit["id"])
        )
        data, status = final.result
        self.assertEqual(status, 200, data)
        self.assertEqual(
            [row["final_status"] for row in self.stage_rows()],
            ["confirmed"] * 4,
        )
        self.assertEqual(data["item"]["status"], "completed")
        with server.db_connect() as conn:
            actions = {
                row["action"] for row in conn.execute("SELECT action FROM audit_log")
            }
        self.assertIn("work_order.route_complete", actions)


class RouteHandoffTest(RouteBase):
    def setUp(self):
        super().setUp()
        self.add_staff("bob", "Talep Personel", "Operasyon")
        self.add_staff("test", "İnceleme Personel", "Kalite")
        self.add_staff("montaj", "Uygulama Personel", "Operasyon")
        self.add_staff(
            "test_lead", "İnceleme Sorumlu", "Kalite", role="unit_admin", unit="Kalite"
        )
        self.add_staff(
            "bob_lead", "Talep Sorumlu", "Operasyon", role="team_lead", unit="Operasyon"
        )

    def test_final_hands_off_to_next_unit(self):
        self.assign("bob")
        data, status = self.staff_call("bob", "pre")
        self.assertEqual(status, 200, data)
        data, status = self.staff_call("bob", "final", "Sarım bitti")
        self.assertEqual(status, 200, data)
        self.assertIn("Talep tamamlandı", data["message"])
        self.assertIn("Kalite", data["message"])

        rows = self.stage_rows()
        self.assertEqual(rows[0]["final_status"], "confirmed")
        self.assertEqual(rows[1]["final_status"], "pending")
        unit = self.detail_unit()
        self.assertEqual(unit["stageKey"], "ara_test")
        self.assertEqual(unit["location"], "Kalite")
        self.assertEqual(unit["preStatus"], "pending")
        self.assertEqual(unit["assignedStaffId"], "")
        self.assertEqual(
            [step["state"] for step in unit["route"]],
            ["done", "active", "waiting", "waiting"],
        )
        with server.db_connect() as conn:
            notices = conn.execute(
                "SELECT * FROM notices WHERE staff_id = 'test_lead'"
            ).fetchall()
            actions = {
                row["action"] for row in conn.execute("SELECT action FROM audit_log")
            }
        self.assertEqual(len(notices), 1)
        self.assertEqual(notices[0]["kind"], "work_order")
        self.assertEqual(notices[0]["ref_id"], self.unit["id"])
        self.assertIn("work_order.stage_final", actions)
        self.assertIn("work_order.stage_handoff", actions)

    def test_other_unit_cannot_take_the_job(self):
        self.assign("bob")
        self.staff_call("bob", "pre")
        self.staff_call("bob", "final")
        data, status = self.staff_call("bob", "pre")
        self.assertEqual(status, 409)
        self.assertEqual(data["code"], "wrong_stage")
        self.assertIn("şu an Kalite biriminde", data["error"])
        self.assertIn("iletişime geçin", data["error"])

        # İş artık Alt montaj personeline atanmış olsa bile blok geçerli.
        self.assign("bob")
        data, status = self.staff_call("bob", "final")
        self.assertEqual(status, 409)
        self.assertEqual(data["code"], "wrong_stage")

    def test_wrong_unit_lead_cannot_assign_moved_job(self):
        self.assign("bob")
        self.staff_call("bob", "pre")
        self.staff_call("bob", "final")
        handler = FakeStaffHandler(
            self.staff_row("bob_lead"),
            {"kind": "work", "id": self.unit["id"], "staffId": "bob"},
        )
        handler.handle_my_assign()
        data, status = handler.result
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "wrong_stage")
        self.assertIn("Kalite", data["currentUnit"])

    def test_station_scope_follows_active_stage(self):
        with server.db_connect() as conn:
            bob = server.build_station(conn, self.staff_row("bob_lead"))
            test = server.build_station(conn, self.staff_row("test_lead"))
        self.assertEqual([item["id"] for item in bob["workUnits"]], [self.unit["id"]])
        self.assertEqual(test["workUnits"], [])
        self.assign("bob")
        self.staff_call("bob", "pre")
        self.staff_call("bob", "final")
        with server.db_connect() as conn:
            bob = server.build_station(conn, self.staff_row("bob_lead"))
            test = server.build_station(conn, self.staff_row("test_lead"))
        self.assertEqual(bob["workUnits"], [])
        self.assertEqual(
            [item["stageKey"] for item in test["workUnits"]], ["ara_test"]
        )

    def test_full_route_completes_unit(self):
        self.assign("bob")
        self.staff_call("bob", "pre")
        self.staff_call("bob", "final")

        self.assign("test")
        data, status = self.staff_call("test", "pre")
        self.assertEqual(status, 200, data)
        self.attach_parts()
        data, status = self.staff_call("test", "final", "DC testi geçti")
        self.assertEqual(status, 200, data)
        self.assertIn("İnceleme tamamlandı", data["message"])
        self.assertIn("Operasyon", data["message"])

        self.assign("montaj")
        self.staff_call("montaj", "pre")
        data, status = self.staff_call("montaj", "final")
        self.assertEqual(status, 200, data)
        self.assertIn("Uygulama tamamlandı", data["message"])

        self.assign("test")
        self.staff_call("test", "pre")
        data, status = self.staff_call("test", "final", "Son test tamam")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["workUnit"]["finalStatus"], "confirmed")
        self.assertEqual(data["workUnit"]["route"][-1]["state"], "done")
        self.assertEqual(
            data["workUnit"]["serialNo"], "P2040 000001", data
        )
        with server.db_connect() as conn:
            tr = conn.execute(
                "SELECT serial_no, design_no FROM products"
            ).fetchone()
        self.assertEqual(tr["serial_no"], "P2040 000001")
        self.assertEqual(tr["design_no"], "P2040")

        detail = FakeAdminHandler(None)
        detail.handle_admin_work_order_detail(self.item["id"])
        data, status = detail.result
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["status"], "completed")
        self.assertEqual(
            [step["state"] for step in data["item"]["units"][0]["route"]],
            ["done"] * 4,
        )

    def test_stage_requires_its_own_pre_confirmation(self):
        self.assign("bob")
        self.staff_call("bob", "pre")
        self.staff_call("bob", "final")
        self.assign("test")
        data, status = self.staff_call("test", "final")
        self.assertEqual(status, 409)
        self.assertIn("ön teyit", data["error"].lower())


if __name__ == "__main__":
    unittest.main()
