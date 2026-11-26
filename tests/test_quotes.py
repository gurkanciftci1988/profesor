"""Teklif (tekliflendirme) modeli ve uç noktaları.

Calistirma: python3 -m unittest tests.test_quotes -v
"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


def sample_body(**overrides):
    body = {
        "customerName": "Enerji Dağıtım A.Ş.",
        "contact": "Ayşe Yılmaz",
        "email": "ayse@example.com",
        "phone": "+90 555 000 00 00",
        "location": "Kocaeli",
        "currency": "TRY",
        "quantity": 2,
        "powerW": 1600,
        "overheadPct": 10,
        "profitPct": 20,
        "discountPct": 0,
        "vatPct": 20,
        "designNo": "P2040",
        "productSerial": "20432",
        "payload": {
            "productType": "Dağıtım panosu",
            "inVoltage": "400",
            "outVoltage": "230",
            "connectionType": "Yıldız",
            "accessories": ["Basınç tahliyesi", "Sıcaklık göstergesi"],
        },
        "items": [
            {
                "catalogKey": "core_steel",
                "category": "material",
                "label": "Gövde sacı",
                "unit": "kg",
                "quantity": 100,
                "unitPrice": 0,
            },
            {
                "catalogKey": "copper",
                "category": "material",
                "label": "Bakır iletken",
                "unit": "kg",
                "quantity": 100,
                "unitPrice": 635,
            },
            {
                "catalogKey": "subassembly_labor",
                "category": "labor",
                "label": "Alt montaj işçiliği",
                "unit": "saat",
                "quantity": 10,
                "unitPrice": 500,
            },
        ],
    }
    body.update(overrides)
    return body


class FakeQuoteHandler:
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

    handle_admin_quotes = server.ProfesörHandler.handle_admin_quotes
    quote_body = server.ProfesörHandler.quote_body
    quote_transition = server.ProfesörHandler.quote_transition
    handle_admin_quote_detail = server.ProfesörHandler.handle_admin_quote_detail
    handle_admin_quote_save = server.ProfesörHandler.handle_admin_quote_save
    handle_admin_quote_submit = server.ProfesörHandler.handle_admin_quote_submit
    handle_admin_quote_decision = server.ProfesörHandler.handle_admin_quote_decision
    handle_admin_quote_status = server.ProfesörHandler.handle_admin_quote_status
    handle_admin_quote_revise = server.ProfesörHandler.handle_admin_quote_revise
    handle_admin_quote_delete = server.ProfesörHandler.handle_admin_quote_delete
    handle_admin_quote_catalog = server.ProfesörHandler.handle_admin_quote_catalog
    handle_admin_quote_catalog_save = (
        server.ProfesörHandler.handle_admin_quote_catalog_save
    )

    @property
    def result(self):
        return self.sent[-1]


class QuoteModelTest(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def test_catalog_seeded(self):
        with server.db_connect() as conn:
            rows = conn.execute(
                "SELECT key, category, unit_price FROM quote_catalog ORDER BY key"
            ).fetchall()
        self.assertEqual(len(rows), len(server.QUOTE_CATALOG))
        keys = {row["key"] for row in rows}
        self.assertIn("copper", keys)
        self.assertIn("subassembly_labor", keys)
        copper = next(row for row in rows if row["key"] == "copper")
        self.assertGreater(copper["unit_price"], 0)

    def test_catalog_seed_is_idempotent(self):
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE quote_catalog SET unit_price = 999 WHERE key = 'copper'"
            )
        server.db_init()
        with server.db_connect() as conn:
            price = conn.execute(
                "SELECT unit_price FROM quote_catalog WHERE key = 'copper'"
            ).fetchone()[0]
        self.assertEqual(price, 999)

    def test_compute_totals(self):
        items = server.quote_items_parse(
            [
                {"category": "material", "label": "A", "quantity": 10,
                 "unitPrice": 100},
                {"category": "labor", "label": "B", "quantity": 2,
                 "unitPrice": 500},
            ]
        )
        totals = server.quote_compute(items, 10, 20, 0, 20, 2)
        self.assertEqual(totals["material_total"], 1000)
        self.assertEqual(totals["labor_total"], 1000)
        self.assertEqual(totals["subtotal"], 2000)
        self.assertEqual(totals["overhead_amount"], 200)
        self.assertEqual(totals["cost_total"], 2200)
        self.assertEqual(totals["profit_amount"], 440)
        self.assertEqual(totals["gross_total"], 2640)
        self.assertEqual(totals["net_total"], 2640)
        self.assertEqual(totals["vat_amount"], 528)
        self.assertEqual(totals["grand_total"], 3168)
        self.assertEqual(totals["unit_price"], 1584)

    def test_parse_skips_empty_and_caps(self):
        items = server.quote_items_parse(
            [
                {"label": "", "quantity": 0, "unitPrice": 0},
                "gecersiz",
                {"label": "  ", "quantity": 1, "unitPrice": 5},
            ]
        )
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["label"], "Kalem")
        self.assertEqual(items[0]["category"], "other")

    def test_code_sequence(self):
        import time

        year = time.strftime("%Y")
        with server.db_connect() as conn:
            first = server.quote_code_next(conn)
            self.assertEqual(first, "TKF-%s-001" % year)
            conn.execute(
                "INSERT INTO quotes(id, code, created_at, updated_at) "
                "VALUES('q1', 'TKF-%s-041', 1, 1)" % year
            )
            second = server.quote_code_next(conn)
        self.assertEqual(second, "TKF-%s-042" % year)


class QuoteApiTest(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def create(self, **overrides):
        handler = FakeQuoteHandler(sample_body(**overrides))
        handler.handle_admin_quote_save()
        return handler

    def created_item(self):
        handler = self.create()
        payload, status = handler.result
        self.assertEqual(status, 200)
        return payload["item"]

    def test_create_returns_totals_items_and_code(self):
        item = self.created_item()
        self.assertEqual(item["status"], "draft")
        self.assertEqual(item["revision"], 1)
        self.assertRegex(item["code"], r"^TKF-\d{4}-001$")
        self.assertEqual(item["materialTotal"], 63500)
        self.assertEqual(item["laborTotal"], 5000)
        self.assertEqual(item["subtotal"], 68500)
        self.assertEqual(item["overheadAmount"], 6850)
        self.assertEqual(item["costTotal"], 75350)
        self.assertEqual(item["profitAmount"], 15070)
        self.assertEqual(item["grossTotal"], 90420)
        self.assertEqual(item["vatAmount"], 18084)
        self.assertEqual(item["grandTotal"], 108504)
        self.assertEqual(item["unitPrice"], 54252)
        self.assertEqual(item["items"][1]["label"], "Bakır iletken")
        self.assertEqual(item["payload"]["connectionType"], "Yıldız")
        self.assertEqual(item["payload"]["accessories"][0], "Basınç tahliyesi")

    def test_list_and_detail(self):
        item = self.created_item()
        handler = FakeQuoteHandler()
        handler.handle_admin_quotes()
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(len(payload["items"]), 1)
        self.assertEqual(payload["items"][0]["code"], item["code"])

        handler = FakeQuoteHandler()
        handler.handle_admin_quote_detail(item["id"])
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["id"], item["id"])
        self.assertEqual(len(payload["item"]["items"]), 3)

    def test_update_recomputes(self):
        item = self.created_item()
        body = sample_body(quantity=1, profitPct=0)
        handler = FakeQuoteHandler(body)
        handler.handle_admin_quote_save(item["id"])
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["profitPct"], 0)
        self.assertEqual(payload["item"]["code"], item["code"])
        self.assertEqual(payload["item"]["profitAmount"], 0)
        self.assertEqual(payload["item"]["unitPrice"], 90420)

    def test_save_requires_customer_and_items(self):
        handler = FakeQuoteHandler(sample_body(customerName="x"))
        handler.handle_admin_quote_save()
        self.assertEqual(handler.result[1], 400)
        handler = FakeQuoteHandler(sample_body(items=[]))
        handler.handle_admin_quote_save()
        self.assertEqual(handler.result[1], 400)

    def test_submit_then_pending_blocks_edit(self):
        item = self.created_item()
        handler = FakeQuoteHandler()
        handler.handle_admin_quote_submit(item["id"])
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["status"], "pending")

        handler = FakeQuoteHandler(sample_body())
        handler.handle_admin_quote_save(item["id"])
        self.assertEqual(handler.result[1], 409)

    def test_approve_sets_management_stamp(self):
        item = self.created_item()
        FakeQuoteHandler().handle_admin_quote_submit(item["id"])
        handler = FakeQuoteHandler({"decision": "approve", "note": "uygun"})
        handler.handle_admin_quote_decision(item["id"])
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["status"], "approved")
        self.assertEqual(payload["item"]["approvedBy"], "Sahip")
        self.assertGreater(payload["item"]["approvedAt"], 0)

    def test_reject_then_revise_increments_revision(self):
        item = self.created_item()
        FakeQuoteHandler().handle_admin_quote_submit(item["id"])
        handler = FakeQuoteHandler({"decision": "reject", "note": "fiyat"})
        handler.handle_admin_quote_decision(item["id"])
        self.assertEqual(handler.result[0]["item"]["status"], "rejected")

        handler = FakeQuoteHandler()
        handler.handle_admin_quote_revise(item["id"])
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["status"], "draft")
        self.assertEqual(payload["item"]["revision"], 2)

    def test_status_requires_approved(self):
        item = self.created_item()
        handler = FakeQuoteHandler({"status": "won"})
        handler.handle_admin_quote_status(item["id"])
        self.assertEqual(handler.result[1], 409)

        FakeQuoteHandler().handle_admin_quote_submit(item["id"])
        FakeQuoteHandler({"decision": "approve"}).handle_admin_quote_decision(
            item["id"]
        )
        handler = FakeQuoteHandler({"status": "sent"})
        handler.handle_admin_quote_status(item["id"])
        self.assertEqual(handler.result[0]["item"]["status"], "sent")
        handler = FakeQuoteHandler({"status": "won"})
        handler.handle_admin_quote_status(item["id"])
        self.assertEqual(handler.result[0]["item"]["status"], "won")

    def test_delete_only_draft(self):
        item = self.created_item()
        FakeQuoteHandler().handle_admin_quote_submit(item["id"])
        handler = FakeQuoteHandler()
        handler.handle_admin_quote_delete(item["id"])
        self.assertEqual(handler.result[1], 409)

        handler = FakeQuoteHandler()
        handler.handle_admin_quote_revise(item["id"])
        self.assertEqual(handler.result[1], 409)

        FakeQuoteHandler({"decision": "reject"}).handle_admin_quote_decision(
            item["id"]
        )
        handler = FakeQuoteHandler()
        handler.handle_admin_quote_revise(item["id"])
        self.assertEqual(handler.result[0]["item"]["status"], "draft")
        handler = FakeQuoteHandler()
        handler.handle_admin_quote_delete(item["id"])
        self.assertEqual(handler.result[1], 200)
        with server.db_connect() as conn:
            left = conn.execute(
                "SELECT COUNT(*) FROM quote_items WHERE quote_id = ?",
                (item["id"],),
            ).fetchone()[0]
        self.assertEqual(left, 0)

    def test_catalog_update_persists(self):
        handler = FakeQuoteHandler({"key": "copper", "unitPrice": 700})
        handler.handle_admin_quote_catalog_save()
        payload, status = handler.result
        self.assertEqual(status, 200)
        self.assertEqual(payload["item"]["unitPrice"], 700)

        handler = FakeQuoteHandler()
        handler.handle_admin_quote_catalog()
        payload, status = handler.result
        self.assertEqual(status, 200)
        copper = next(
            item for item in payload["items"] if item["key"] == "copper"
        )
        self.assertEqual(copper["unitPrice"], 700)

    def test_audit_entries_written(self):
        item = self.created_item()
        FakeQuoteHandler().handle_admin_quote_submit(item["id"])
        FakeQuoteHandler({"decision": "approve"}).handle_admin_quote_decision(
            item["id"]
        )
        with server.db_connect() as conn:
            actions = [
                row["action"]
                for row in conn.execute(
                    "SELECT action FROM audit_log WHERE entity = 'quote' "
                    "ORDER BY id"
                )
            ]
        self.assertEqual(
            actions, ["quote.create", "quote.submit", "quote.approve"]
        )


if __name__ == "__main__":
    unittest.main()
