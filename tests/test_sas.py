"""SAS (sipariş numarası) çekirdeği: üretim, bağlama ve izlenebilirlik.

Calistirma: python3 -m unittest tests.test_sas -v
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
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )

    @property
    def result(self):
        return self.sent[-1]


class SasBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()
        self._part_seq = 0

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def seed_quote(self, quote_id="q1", code="TKF-2026-001", design="P2040"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO quotes(id, code, status, customer_name, quantity, "
                "power_w, design_no, payload, created_at, updated_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?)",
                (
                    quote_id,
                    code,
                    "approved",
                    "Enerji Dağıtım A.Ş.",
                    2,
                    1600,
                    design,
                    '{"inVoltage": "400"}',
                    now,
                    now,
                ),
            )

    def create_order(self, quote_id="q1", **body):
        handler = FakeWorkOrderHandler({"quoteId": quote_id, **body})
        handler.handle_admin_work_order_create()
        return handler.result

    def created_item(self, quote_id="q1", **body):
        data, status = self.create_order(quote_id, **body)
        self.assertEqual(status, 200, data)
        return data["item"]

    def call(self, fn, *args, body=None):
        handler = FakeWorkOrderHandler(body)
        getattr(handler, fn)(*args)
        return handler.result

    def attach_parts(self, path, design="P2040"):
        now = int(time.time())
        ids = []
        with server.db_connect() as conn:
            for ohm in (0.4521, 0.4522, 0.4520):
                self._part_seq += 1
                part_id = "part_sas%04d" % self._part_seq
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
        handler = FakeWorkOrderHandler({"parts": ids})
        handler.handle_admin_work_order_parts(path)
        return ids


class SasModelTests(SasBase):
    def test_format_helpers(self):
        base = server.sas_base(1720)
        self.assertEqual(base, "PRD000000001720")
        self.assertTrue(server.SAS_BASE_RE.match(base))
        self.assertEqual(server.sas_item_code(base, 2), "PRD000000001720-2")
        self.assertEqual(server.sas_item_code("", 1), "")

    def test_first_order_gets_1720(self):
        self.seed_quote()
        item = self.created_item()
        self.assertEqual(item["sasNo"], "PRD000000001720")
        self.assertEqual(
            [unit["sasCode"] for unit in item["units"]],
            ["PRD000000001720-1", "PRD000000001720-2"],
        )
        with server.db_connect() as conn:
            order = conn.execute(
                "SELECT * FROM purchase_orders WHERE work_order_id = ?",
                (item["id"],),
            ).fetchone()
            lines = conn.execute(
                "SELECT * FROM order_items WHERE purchase_order_id = ? "
                "ORDER BY item_no",
                (order["id"],),
            ).fetchall()
            units = conn.execute(
                "SELECT * FROM work_order_units WHERE work_order_id = ? "
                "ORDER BY unit_no",
                (item["id"],),
            ).fetchall()
        self.assertEqual(order["sas_no"], "PRD000000001720")
        self.assertEqual(order["quote_id"], "q1")
        self.assertEqual(
            [line["sas_code"] for line in lines],
            ["PRD000000001720-1", "PRD000000001720-2"],
        )
        self.assertEqual(
            [unit["order_item_id"] for unit in units],
            [line["id"] for line in lines],
        )

    def test_sas_increments_per_order(self):
        self.seed_quote()
        self.created_item()
        self.seed_quote(quote_id="q2", code="TKF-2026-002")
        item = self.created_item("q2")
        self.assertEqual(item["sasNo"], "PRD000000001721")
        with server.db_connect() as conn:
            sequence = server.app_meta_get(conn, server.SAS_SEQ_KEY, "")
        self.assertEqual(str(sequence), "1721")

    def test_search_by_sas(self):
        self.seed_quote()
        item = self.created_item()
        handler = FakeWorkOrderHandler(
            path="/api/admin/work-orders?q=%s" % item["sasNo"]
        )
        handler.handle_admin_work_orders()
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual([row["id"] for row in data["items"]], [item["id"]])

        unit_code = item["units"][ 1]["sasCode"]
        handler = FakeWorkOrderHandler(
            path="/api/admin/work-orders?q=%s" % unit_code
        )
        handler.handle_admin_work_orders()
        data, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual([row["id"] for row in data["items"]], [item["id"]])


class SasLifecycleTests(SasBase):
    def setUp(self):
        super().setUp()
        self.seed_quote()
        self.item = self.created_item()
        self.unit = self.item["units"][0]
        self.unit_path = "%s/units/%s" % (self.item["id"], self.unit["id"])

    def pre(self):
        return self.call(
            "handle_admin_work_order_pre",
            self.unit_path,
            body={"action": "confirm"},
        )

    def final(self):
        return self.call(
            "handle_admin_work_order_final",
            self.unit_path,
            body={"serialNo": "P2040 020432"},
        )

    def test_final_confirm_binds_product_sas(self):
        self.pre()
        self.attach_parts(self.unit_path)
        data, status = self.final()
        self.assertEqual(status, 200, data)
        with server.db_connect() as conn:
            product = conn.execute(
                "SELECT * FROM products WHERE serial_no = 'P2040 020432'"
            ).fetchone()
        self.assertEqual(
            product["sas_no"], "PRD000000001720-1"
        )
        self.assertTrue(product["order_item_id"])

    def test_part_exposes_sas_when_matched(self):
        part_ids = self.attach_parts(self.unit_path)
        with server.db_connect() as conn:
            usage = server.part_usage(conn, part_ids[0])
        self.assertEqual(
            usage["sasNo"], "PRD000000001720-1"
        )
        self.assertEqual(usage["workOrder"], self.item["code"])


class SasBackfillTests(SasBase):
    def test_existing_real_order_gets_sas(self):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO work_orders(id, code, created_at, updated_at, "
                "is_demo) VALUES('wo_legacy', 'IE-2026-900', ?, ?, 0)",
                (now, now),
            )
            conn.execute(
                "INSERT INTO work_order_units(id, work_order_id, unit_no, "
                "created_at, updated_at) VALUES('wu_legacy', 'wo_legacy', 1, ?, ?)",
                (now, now),
            )
            server.migrate_sas(conn)
            order = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'wo_legacy'"
            ).fetchone()
            unit = conn.execute(
                "SELECT * FROM work_order_units WHERE id = 'wu_legacy'"
            ).fetchone()
        self.assertEqual(order["sas_no"], "PRD000000001720")
        self.assertTrue(order["purchase_order_id"])
        self.assertTrue(unit["order_item_id"])

    def test_demo_order_is_not_backfilled(self):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO work_orders(id, code, created_at, updated_at, "
                "is_demo) VALUES('wo_demo', 'IE-2026-901', ?, ?, 1)",
                (now, now),
            )
            server.migrate_sas(conn)
            order = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'wo_demo'"
            ).fetchone()
        self.assertEqual(order["sas_no"], "")


class SasDemoUpgradeTests(SasBase):
    def test_legacy_demo_records_get_reserved_sas(self):
        now = int(time.time())
        with server.db_connect() as conn:
            cur = conn.execute(
                "INSERT INTO products(design_no, serial_no, sas_no, created_by, "
                "created_at, updated_at, is_demo) "
                "VALUES('P9000','DEMO-9000','SAS-2026-TR-0001','Demo',?,?,1)",
                (now, now),
            )
            product_id = cur.lastrowid
            conn.execute(
                "INSERT INTO work_orders(id, code, design_no, customer, created_by, "
                "created_at, updated_at, is_demo) "
                "VALUES('demo-wo-up','IE-2026-999','P9000','Demo Müşteri','Demo',?,?,1)",
                (now, now),
            )
            conn.execute(
                "INSERT INTO work_order_units(id, work_order_id, unit_no, serial_no, "
                "product_id, created_at, updated_at, is_demo) "
                "VALUES('demo-unit-up','demo-wo-up',1,'DEMO-9000',?,?,?,1)",
                (product_id, now, now),
            )
            self.assertTrue(server.demo_sas_pending(conn))
            self.assertEqual(server.demo_sas_assign(conn), 1)
            self.assertFalse(server.demo_sas_pending(conn))
            order = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'demo-wo-up'"
            ).fetchone()
            product = conn.execute(
                "SELECT * FROM products WHERE id = ?", (product_id,)
            ).fetchone()
            unit = conn.execute(
                "SELECT * FROM work_order_units WHERE id = 'demo-unit-up'"
            ).fetchone()
            self.assertEqual(
                order["sas_no"], server.sas_base(server.DEMO_SAS_SEQ_START)
            )
            self.assertEqual(product["sas_no"], order["sas_no"] + "-1")
            self.assertTrue(unit["order_item_id"])
            self.assertEqual(server.sas_sequence_next(conn), 1720)


if __name__ == "__main__":
    unittest.main()
