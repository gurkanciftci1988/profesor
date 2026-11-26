"""İş emri ve üretim birimi modeli ile uç noktaları.

Calistirma: python3 -m unittest tests.test_work_orders -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeWorkOrderHandler:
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

    handle_admin_work_orders = server.ProfesörHandler.handle_admin_work_orders
    handle_admin_work_order_detail = (
        server.ProfesörHandler.handle_admin_work_order_detail
    )
    handle_admin_work_order_create = (
        server.ProfesörHandler.handle_admin_work_order_create
    )
    work_order_unit_target = server.ProfesörHandler.work_order_unit_target
    work_order_unit_response = server.ProfesörHandler.work_order_unit_response
    handle_admin_work_order_pre = server.ProfesörHandler.handle_admin_work_order_pre
    handle_admin_work_order_final = (
        server.ProfesörHandler.handle_admin_work_order_final
    )
    handle_admin_work_order_quarantine = (
        server.ProfesörHandler.handle_admin_work_order_quarantine
    )
    handle_admin_work_order_location = (
        server.ProfesörHandler.handle_admin_work_order_location
    )
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )
    handle_admin_quote_revise = server.ProfesörHandler.handle_admin_quote_revise

    @property
    def result(self):
        return self.sent[-1]


class WorkOrderBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def seed_quote(
        self,
        quote_id="q1",
        code="TKF-2026-001",
        status="approved",
        quantity=2,
        design="P2040",
        power=1600,
        in_side="400 V",
    ):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO quotes(id, code, status, customer_name, quantity, "
                "power_w, design_no, payload, created_at, updated_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?)",
                (
                    quote_id,
                    code,
                    status,
                    "Enerji Dağıtım A.Ş.",
                    quantity,
                    power,
                    design,
                    '{"inVoltage": "%s"}' % in_side,
                    now,
                    now,
                ),
            )

    def create_order(self, quote_id="q1", **body):
        payload = {"quoteId": quote_id, **body}
        handler = FakeWorkOrderHandler(payload)
        handler.handle_admin_work_order_create()
        return handler

    def created_item(self, **body):
        handler = self.create_order(**body)
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data["item"]

    def call(self, fn, *args, body=None):
        handler = FakeWorkOrderHandler(body)
        getattr(handler, fn)(*args)
        return handler.result

    def attach_parts(
        self,
        path,
        in_side=(0.4521, 0.4522, 0.4520),
        out_side=(0.0021, 0.0021, 0.0021),
        material="cu",
        temp=20,
        design="P2040",
        complete=True,
    ):
        now = int(time.time())
        ids = []
        with server.db_connect() as conn:
            for ohm in in_side:
                self._part_seq = getattr(self, "_part_seq", 0) + 1
                part_id = "part_t%04d" % self._part_seq
                conn.execute(
                    "INSERT INTO parts(id, serial, seq_no, design_no, "
                    "material, dc_in_ohm, dc_out_ohm, dc_temp_c, measured_by, "
                    "measured_at, created_by, created_at, updated_at) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        part_id,
                        "%s B%05d" % (design, self._part_seq),
                        self._part_seq,
                        design,
                        material if complete else "",
                        ohm if complete else None,
                        out_side[len(ids)] if complete else None,
                        temp if complete else None,
                        "Test" if complete else "",
                        now if complete else 0,
                        "Test",
                        now,
                        now,
                    ),
                )
                ids.append(part_id)
        handler = FakeWorkOrderHandler({"parts": ids})
        handler.handle_admin_work_order_parts(path)
        return handler.result


class WorkOrderModelTest(WorkOrderBase):
    def test_code_sequence(self):
        year = time.strftime("%Y")
        with server.db_connect() as conn:
            first = server.work_order_code_next(conn)
            self.assertEqual(first, "IE-%s-001" % year)
            conn.execute(
                "INSERT INTO work_orders(id, code, created_at, updated_at) "
                "VALUES('w1', 'IE-%s-041', 1, 1)" % year
            )
            second = server.work_order_code_next(conn)
        self.assertEqual(second, "IE-%s-042" % year)

    def test_create_opens_one_unit_per_quantity(self):
        self.seed_quote(quantity=3)
        item = self.created_item()
        self.assertEqual(item["status"], "planned")
        self.assertEqual(item["unitCount"], 3)
        self.assertEqual([unit["unitNo"] for unit in item["units"]], [1, 2, 3])
        self.assertEqual(item["designNo"], "P2040")
        self.assertEqual(item["rating"], "1600 W")
        self.assertEqual(item["voltage"], "400 V")
        self.assertEqual(item["quoteCode"], "TKF-2026-001")

    def test_design_falls_back_to_quote_and_can_override(self):
        self.seed_quote(design="P1000")
        item = self.created_item(designNo="")
        self.assertEqual(item["designNo"], "P1000")
        with server.db_connect() as conn:
            conn.execute("DELETE FROM work_orders")
            conn.execute("DELETE FROM work_order_units")
        item = self.created_item(designNo="P2000")
        self.assertEqual(item["designNo"], "P2000")

    def test_create_rejects_unapproved_quote(self):
        self.seed_quote(status="draft")
        data, status = self.create_order().result
        self.assertEqual(status, 409)
        self.assertIn("onaylanmış", data["error"])

    def test_create_is_unique_per_quote(self):
        self.seed_quote()
        self.created_item()
        data, status = self.create_order().result
        self.assertEqual(status, 409)
        self.assertIn("zaten açılmış", data["error"])

    def test_quote_links_back_to_work_order(self):
        self.seed_quote()
        item = self.created_item()
        with server.db_connect() as conn:
            row = conn.execute("SELECT * FROM quotes WHERE id = 'q1'").fetchone()
            public = server.quote_public(row, conn)
        self.assertEqual(public["workOrder"]["id"], item["id"])
        self.assertEqual(public["workOrder"]["code"], item["code"])

    def test_revise_blocked_after_work_order(self):
        self.seed_quote()
        self.created_item()
        handler = FakeWorkOrderHandler(None)
        data, status = handler.handle_admin_quote_revise("q1") or handler.result
        self.assertEqual(status, 409)
        self.assertIn("İş emri", data["error"])

    def test_audit_entries_recorded(self):
        self.seed_quote()
        item = self.created_item()
        unit_id = item["units"][0]["id"]
        self.call(
            "handle_admin_work_order_pre",
            "%s/units/%s" % (item["id"], unit_id),
            body={"action": "confirm"},
        )
        with server.db_connect() as conn:
            actions = {
                row["action"]
                for row in conn.execute("SELECT action FROM audit_log")
            }
        self.assertIn("work_order.create", actions)
        self.assertIn("work_order.pre", actions)


class WorkOrderLifecycleTest(WorkOrderBase):
    def setUp(self):
        super().setUp()
        self.seed_quote(quantity=2)
        self.item = self.created_item()
        self.unit = self.item["units"][0]
        self.unit_path = "%s/units/%s" % (self.item["id"], self.unit["id"])

    def pre(self, path=None):
        return self.call(
            "handle_admin_work_order_pre",
            path or self.unit_path,
            body={"action": "confirm", "note": "Hazır"},
        )

    def final(self, body=None, path=None):
        return self.call(
            "handle_admin_work_order_final",
            path or self.unit_path,
            body=body if body is not None else {"serialNo": "P2040 020432"},
        )

    def test_pre_confirmation(self):
        data, status = self.pre()
        self.assertEqual(status, 200, data)
        unit = data["item"]["units"][0]
        self.assertEqual(unit["preStatus"], "confirmed")
        self.assertEqual(data["item"]["status"], "active")
        data, status = self.pre()
        self.assertEqual(status, 409)

    def test_final_requires_pre(self):
        data, status = self.final()
        self.assertEqual(status, 409)
        self.assertIn("ön teyit", data["error"])

    def test_final_generates_serial_when_blank(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final({"serialNo": ""})
        self.assertEqual(status, 200, data)
        unit = data["item"]["units"][0]
        self.assertEqual(unit["serialNo"], "P2040 000001")

    def test_final_rejects_malformed_serial(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final({"serialNo": "20432"})
        self.assertEqual(status, 400)
        self.assertIn("Seri", data["error"])

    def test_final_links_product(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final()
        self.assertEqual(status, 200, data)
        unit = data["item"]["units"][0]
        self.assertEqual(unit["finalStatus"], "confirmed")
        self.assertEqual(unit["serialNo"], "P2040 020432")
        self.assertTrue(unit["profesorId"].startswith("p2040_"))
        with server.db_connect() as conn:
            tr = conn.execute(
                "SELECT serial_no, design_no, customer FROM products"
            ).fetchone()
        self.assertEqual(tr["serial_no"], "P2040 020432")
        self.assertEqual(tr["design_no"], "P2040")
        self.assertEqual(tr["customer"], "Enerji Dağıtım A.Ş.")

    def test_final_blocks_on_duplicate_serial(self):
        second = self.item["units"][1]
        second_path = "%s/units/%s" % (self.item["id"], second["id"])
        self.pre()
        self.attach_parts(self.unit_path)
        self.final()
        self.pre(second_path)
        self.attach_parts(second_path)
        data, status = self.final({"serialNo": "P2040 020432"}, second_path)
        self.assertEqual(status, 409)
        self.assertIn("başka bir birime", data["error"])

    def test_final_blocks_on_open_nonconformity(self):
        self.pre()
        self.attach_parts(self.unit_path)
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO nonconformities(ref_no, serial_no, status, "
                "created_at, title) VALUES('NCR-1', 'P2040 020432', 'open', 1, 'Test')"
            )
        data, status = self.final()
        self.assertEqual(status, 409)
        self.assertIn("NCR-1", data["error"])

    def test_quarantine_blocks_confirmation_then_release(self):
        self.pre()
        data, status = self.call(
            "handle_admin_work_order_quarantine",
            self.unit_path,
            body={"action": "set", "reason": "İzolasyon hatası"},
        )
        self.assertEqual(status, 200, data)
        self.assertTrue(data["item"]["units"][0]["quarantine"])
        data, status = self.final()
        self.assertEqual(status, 409)
        data, status = self.call(
            "handle_admin_work_order_quarantine",
            self.unit_path,
            body={"action": "release"},
        )
        self.assertEqual(status, 200, data)
        self.assertFalse(data["item"]["units"][0]["quarantine"])
        self.attach_parts(self.unit_path)
        data, status = self.final()
        self.assertEqual(status, 200, data)

    def test_quarantine_requires_reason(self):
        data, status = self.call(
            "handle_admin_work_order_quarantine",
            self.unit_path,
            body={"action": "set", "reason": "kısa"},
        )
        self.assertEqual(status, 400)

    def test_location_update(self):
        data, status = self.call(
            "handle_admin_work_order_location",
            self.unit_path,
            body={"location": "Alt montaj 2", "note": "Vardiya devri"},
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["units"][0]["location"], "Alt montaj 2")
        self.assertEqual(data["item"]["locations"], ["Alt montaj 2"])

    def test_reset_final_then_pre(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final()
        self.assertEqual(status, 200, data)
        data, status = self.call(
            "handle_admin_work_order_final",
            self.unit_path,
            body={"action": "reset"},
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["units"][0]["finalStatus"], "pending")
        data, status = self.call(
            "handle_admin_work_order_pre",
            self.unit_path,
            body={"action": "reset"},
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["units"][0]["preStatus"], "pending")

    def test_pre_reset_blocked_after_final(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final()
        self.assertEqual(status, 200, data)
        data, status = self.call(
            "handle_admin_work_order_pre",
            self.unit_path,
            body={"action": "reset"},
        )
        self.assertEqual(status, 409)

    def test_index_filters_and_detail(self):
        handler = FakeWorkOrderHandler(None)
        handler.handle_admin_work_orders()
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(len(data["items"]), 1)
        self.assertEqual(data["items"][0]["unitCount"], 2)
        data, status = self.call(
            "handle_admin_work_order_detail", self.item["id"]
        )
        self.assertEqual(status, 200)
        self.assertEqual(data["item"]["code"], self.item["code"])

    def test_unknown_unit_returns_404(self):
        data, status = self.call(
            "handle_admin_work_order_pre",
            "%s/units/wu_missing" % self.item["id"],
            body={"action": "confirm"},
        )
        self.assertEqual(status, 404)


class WorkOrderCompletionTest(WorkOrderBase):
    def test_completed_when_all_units_final(self):
        self.seed_quote(quantity=2)
        item = self.created_item()
        for index, unit in enumerate(item["units"]):
            path = "%s/units/%s" % (item["id"], unit["id"])
            self.call(
                "handle_admin_work_order_pre", path, body={"action": "confirm"}
            )
            self.attach_parts(path)
            data, status = self.call(
                "handle_admin_work_order_final",
                path,
                body={"serialNo": "P2040 0200%02d" % (index + 1)},
            )
            self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["status"], "completed")
        self.assertEqual(data["item"]["finalCount"], 2)


if __name__ == "__main__":
    unittest.main()
