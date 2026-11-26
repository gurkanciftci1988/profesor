"""Parça bertaraf modeli: açık uygunsuzluk, hurda ve yeniden işleme bloğu.

Calistirma: python3 -m unittest tests.test_part_disposition -v
"""

import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402
from tests.test_part_plan import FakeHandler  # noqa: E402
from tests.test_part_reject import RejectHandler  # noqa: E402
from tests.test_part_stock import StockBase, StockHandler  # noqa: E402


class DispositionHandler(StockHandler):
    handle_admin_part_disposition = (
        server.ProfesörHandler.handle_admin_part_disposition
    )


class ClosureHandler(FakeHandler):
    handle_report_close = server.ProfesörHandler.handle_report_close
    handle_report_approve = server.ProfesörHandler.handle_report_approve

    def require_special(self, name):
        return self.admin_context()


def closure_body(disposition, **overrides):
    today = time.strftime("%Y-%m-%d")
    body = {
        "affectedQty": 1,
        "disposition": disposition,
        "dispositionNote": "Bertaraf gerekçesi yeterince açık.",
        "containment": "Parça ayrıldı ve karantina alanına taşındı.",
        "containmentBy": "Kalite",
        "containmentAt": today,
        "scanDone": False,
        "scanResult": "",
        "rootCause": "process",
        "analysisMethod": "five_why",
        "rootCauseChain": [
            "Alt montaj makinesi ayarı kaydı",
            "Operatör kontrolü atlandı",
            "Kontrol listesi güncel değildi",
        ],
        "actionType": "training",
        "actionNote": (
            "Alt montaj ekibine tekrar eğitim verildi ve kontrol listesi "
            "güncellendi."
        ),
        "correctiveOwner": "Kalite Müdürü",
        "correctiveDue": today,
        "verificationMethod": "Sonraki üç parçada ölçüm kontrolü yapıldı.",
        "verificationAt": today,
        "verificationResult": "effective",
        "monitoring": {"fmea": True},
        "monitoringNote": "",
        "qualityCost": 100,
    }
    body.update(overrides)
    return body


class DispositionTests(StockBase):
    def open_nc(self, part_id, subassembly="Giriş", description="Ölçüm sapması"):
        row = self.part_row(part_id)
        with server.db_connect() as conn:
            error, code, nc = server.create_nonconformity(
                conn,
                {"owner": True, "staff": None},
                ("owner", "Sahip", "owner"),
                {
                    "category": "subassembly",
                    "description": description,
                    "designNo": row["design_no"],
                    "serialNo": row["serial"],
                    "subassemblyNo": subassembly,
                    "testType": "contact_resistance",
                },
            )
        self.assertIsNone(error, (error, code))
        return nc

    def close_nc(self, ref_no):
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE nonconformities SET status = 'closed' WHERE ref_no = ?",
                (ref_no,),
            )

    def item_of(self, part_id):
        data, status = self.stock()
        self.assertEqual(status, 200, data)
        return next(item for item in data["items"] if item["id"] == part_id)

    def reject(self, part_id, **body):
        handler = RejectHandler(body)
        handler.handle_admin_part_reject(part_id)
        return handler.result

    def test_open_nc_blocks_part_and_shows_reference(self):
        ids = self.parts([0.4520, 0.4521])
        nc = self.open_nc(ids[0])
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "blocked")
        self.assertEqual(item["openNonconformity"]["refNo"], nc["refNo"])
        self.assertIn(nc["refNo"], item["blockedReason"])
        data, _ = self.stock(state="blocked")
        self.assertEqual([row["id"] for row in data["items"]], [ids[0]])
        self.assertEqual(data["summary"]["blocked"], 1)
        self.assertEqual(self.item_of(ids[1])["stockState"], "stock")

    def test_legacy_nc_without_part_link_blocks_by_serial(self):
        ids = self.parts([0.4520])
        row = self.part_row(ids[0])
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO nonconformities(ref_no, category, title, "
                "description, serial_no, subassembly_no, status, created_at) "
                "VALUES('UGN-LEGACY','subassembly','Eski kayıt','Eski kayıt',?,"
                "'Giriş','open',?)",
                (row["serial"], now),
            )
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "blocked")
        self.assertEqual(item["openNonconformity"]["refNo"], "UGN-LEGACY")

    def test_closing_nc_returns_part_to_stock(self):
        ids = self.parts([0.4520])
        nc = self.open_nc(ids[0])
        self.assertEqual(self.item_of(ids[0])["stockState"], "blocked")
        self.close_nc(nc["refNo"])
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "stock")
        self.assertIsNone(item["openNonconformity"])

    def test_rework_disposition_is_blocked_until_completed(self):
        ids = self.parts([0.4520])
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE parts SET disposition = 'rework', "
                "disposition_reason = 'Alt montaj yeniden işleme', "
                "disposition_by = 'Test', disposition_at = ? WHERE id = ?",
                (int(time.time()), ids[0]),
            )
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "rework")
        self.assertIn("yeniden işlemede", item["blockedReason"])
        self.assertEqual(item["disposition"], "rework")
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 409, data)
        self.assertIn("yeniden işlemede", data["error"])

    def test_blocked_part_is_not_planned(self):
        ids = self.parts(
            [0.4520, 0.4521, 0.4522, 0.4523, 0.4524, 0.4525, 0.4526]
        )
        self.open_nc(ids[2])
        data, status = self.plan()
        self.assertEqual(status, 200, data)
        plan = data["plan"]
        listed = {
            row["serial"]
            for row in (
                plan["spares"]
                + plan["rejected"]
                + [slot for entry in plan["plans"] for slot in entry["slots"]]
            )
        }
        serial = self.part_row(ids[2])["serial"]
        self.assertNotIn(serial, listed)
        self.assertEqual(plan["pool"]["measured"], 6)
        self.assertEqual(len(plan["plans"]), 2)

    def test_plan_apply_never_assigns_a_blocked_part(self):
        ids = self.parts(
            [0.4520, 0.4521, 0.4522, 0.4523, 0.4524, 0.4525, 0.4526]
        )
        blocked = ids[3]
        self.open_nc(blocked)
        with server.db_connect() as conn:
            work_order = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'wo1'"
            ).fetchone()
            plan, message = server.apply_work_order_part_plan(
                conn, work_order, "Test", int(time.time())
            )
            assigned = [
                row["part_id"]
                for row in conn.execute(
                    "SELECT part_id FROM unit_parts ORDER BY part_id"
                )
            ]
        self.assertEqual(len(plan["plans"]), 2, message)
        self.assertNotIn(blocked, assigned)
        self.assertEqual(len(assigned), 6)

    def test_manual_binding_rejects_blocked_part(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.open_nc(ids[1])
        data, status = self.bind_handler(self.units[0], ids)
        self.assertEqual(status, 409, data)
        self.assertIn("açık uygunsuzluk", data["error"])
        self.assertEqual(self.unit_part_ids(), [])

    def unit_part_ids(self):
        with server.db_connect() as conn:
            return [
                row["part_id"]
                for row in conn.execute(
                    "SELECT part_id FROM unit_parts ORDER BY unit_id, slot"
                )
            ]

    def test_reserve_rejects_blocked_part(self):
        ids = self.parts([0.4520])
        self.open_nc(ids[0])
        data, status = self.reserve(ids[0])
        self.assertEqual(status, 409, data)
        self.assertIn("açık uygunsuzluk", data["error"])
        self.assertEqual(self.part_row(ids[0])["reserved_wo_id"], "")

    def test_final_confirmation_is_refused_for_blocked_part(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids)
        nc = self.open_nc(ids[0])
        with server.db_connect() as conn:
            work_order = conn.execute(
                "SELECT * FROM work_orders WHERE id = 'wo1'"
            ).fetchone()
            unit = conn.execute(
                "SELECT * FROM work_order_units WHERE id = ?",
                (self.units[0]["id"],),
            ).fetchone()
            product_id, payload, status = server.work_order_unit_complete(
                conn,
                work_order,
                unit,
                ("owner", "Sahip", "owner"),
                "Sahip",
                "",
                "",
                int(time.time()),
            )
        self.assertIsNone(product_id)
        self.assertEqual(status, 409)
        self.assertEqual(payload["code"], "part_blocked")
        self.assertIn(nc["refNo"], payload["error"])
        self.assertEqual(payload["parts"][0]["serial"], self.part_row(ids[0])["serial"])

    def test_reject_records_scrap_disposition_and_link(self):
        ids = self.parts([0.5000])
        data, status = self.reject(ids[0], subassemblyNo="Giriş")
        self.assertEqual(status, 200, data)
        row = self.part_row(ids[0])
        self.assertEqual(row["disposition"], "scrap")
        self.assertEqual(row["disposition_nc_ref"], data["refNo"])
        self.assertGreater(row["disposition_nc_id"], 0)
        with server.db_connect() as conn:
            nc = conn.execute(
                "SELECT * FROM nonconformities WHERE id = ?",
                (row["disposition_nc_id"],),
            ).fetchone()
        self.assertEqual(nc["part_id"], ids[0])
        self.assertEqual(self.item_of(ids[0])["stockState"], "retired")

    def test_legacy_retired_rows_are_backfilled_as_scrap(self):
        ids = self.parts([0.4520])
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE parts SET retired = 1, disposition = '' WHERE id = ?",
                (ids[0],),
            )
            server.migrate_parts(conn)
        self.assertEqual(self.part_row(ids[0])["disposition"], "scrap")

    def endpoint(self, part_id, body):
        handler = DispositionHandler(body)
        handler.handle_admin_part_disposition(part_id)
        return handler.result

    def close_report(self, nc_id, disposition, **overrides):
        handler = ClosureHandler(closure_body(disposition, **overrides))
        handler.handle_report_close("nonconformities/%d" % nc_id)
        return handler.result

    def approve_report(self, nc_id):
        handler = ClosureHandler({})
        handler.handle_report_approve("nonconformities/%d" % nc_id)
        return handler.result

    def nc_status(self, nc_id):
        with server.db_connect() as conn:
            return conn.execute(
                "SELECT status, closure_state FROM nonconformities WHERE id = ?",
                (nc_id,),
            ).fetchone()

    def test_closure_scrap_retires_part(self):
        ids = self.parts([0.4520])
        nc = self.open_nc(ids[0])
        data, status = self.close_report(nc["id"], "scrap")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["closureState"], "closed")
        row = self.part_row(ids[0])
        self.assertEqual(row["retired"], 1)
        self.assertEqual(row["disposition"], "scrap")
        self.assertEqual(row["disposition_nc_ref"], nc["refNo"])
        self.assertEqual(self.item_of(ids[0])["stockState"], "retired")
        self.assertIn("part.retire", self.audit_actions())

    def test_closure_rework_keeps_part_out_of_stock(self):
        ids = self.parts([0.4520])
        nc = self.open_nc(ids[0])
        data, status = self.close_report(nc["id"], "rework")
        self.assertEqual(status, 200, data)
        self.assertEqual(self.nc_status(nc["id"])["status"], "closed")
        row = self.part_row(ids[0])
        self.assertEqual(row["retired"], 0)
        self.assertEqual(row["disposition"], "rework")
        self.assertEqual(row["disposition_nc_ref"], nc["refNo"])
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "rework")
        self.assertIn("yeniden işlemede", item["blockedReason"])

    def test_closure_use_as_is_clears_rework(self):
        ids = self.parts([0.4520])
        nc = self.open_nc(ids[0])
        data, status = self.endpoint(
            ids[0], {"action": "rework", "reason": "Alt montaj yenilenecek"}
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(self.item_of(ids[0])["stockState"], "rework")
        data, status = self.close_report(nc["id"], "use_as_is")
        self.assertEqual(status, 200, data)
        item = self.item_of(ids[0])
        self.assertEqual(item["disposition"], "")
        self.assertEqual(item["stockState"], "stock")

    def test_closure_on_planned_part_detaches_it(self):
        ids = self.parts([0.5000, 0.4520, 0.4521])
        self.bind(self.units[0], ids)
        nc = self.open_nc(ids[0])
        data, status = self.close_report(nc["id"], "scrap")
        self.assertEqual(status, 200, data)
        self.assertEqual(self.unit_part_ids(), ids[1:])
        with server.db_connect() as conn:
            summary = conn.execute(
                "SELECT summary FROM audit_log WHERE action = 'part.stock' "
                "ORDER BY rowid DESC LIMIT 1"
            ).fetchone()["summary"]
        self.assertIn("planından çıkarıldı", summary)

    def test_closure_on_locked_unit_is_refused(self):
        ids = self.parts([0.4520, 0.4521, 0.4522])
        self.bind(self.units[0], ids)
        with server.db_connect() as conn:
            conn.execute(
                "UPDATE work_order_units SET pre_status = 'confirmed' "
                "WHERE id = ?",
                (self.units[0]["id"],),
            )
        nc = self.open_nc(ids[0])
        data, status = self.close_report(nc["id"], "scrap")
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "part_blocked")
        self.assertIn("birime bağlı", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        self.assertNotEqual(self.nc_status(nc["id"])["status"], "closed")

    def test_high_rpn_closure_applies_disposition_on_approval(self):
        ids = self.parts([0.4520])
        nc = self.open_nc(ids[0])
        data, status = self.close_report(
            nc["id"], "scrap", rpnS=10, rpnO=5, rpnD=3
        )
        self.assertEqual(status, 200, data)
        self.assertTrue(data["approvalRequired"])
        self.assertEqual(self.nc_status(nc["id"])["status"], "review")
        self.assertEqual(self.part_row(ids[0])["retired"], 0)
        data, status = self.approve_report(nc["id"])
        self.assertEqual(status, 200, data)
        self.assertEqual(self.nc_status(nc["id"])["status"], "closed")
        row = self.part_row(ids[0])
        self.assertEqual(row["retired"], 1)
        self.assertEqual(row["disposition"], "scrap")

    def test_endpoint_rejects_scrap_without_open_nc(self):
        ids = self.parts([0.4520])
        data, status = self.endpoint(
            ids[0], {"action": "scrap", "reason": "Hurdaya ayrılacak"}
        )
        self.assertEqual(status, 409, data)
        self.assertIn("açık uygunsuzluk", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)

    def test_endpoint_rework_then_resolved(self):
        ids = self.parts([0.4520])
        self.open_nc(ids[0])
        data, status = self.endpoint(
            ids[0], {"action": "rework", "reason": "Alt montaj yenilenecek"}
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["disposition"], "rework")
        self.assertEqual(self.item_of(ids[0])["stockState"], "rework")
        data, status = self.endpoint(ids[0], {"action": "resolved"})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["disposition"], "")
        item = self.item_of(ids[0])
        self.assertEqual(item["stockState"], "blocked")
        self.assertIsNotNone(item["openNonconformity"])

    def test_endpoint_scrap_requires_reason(self):
        ids = self.parts([0.4520])
        self.open_nc(ids[0])
        data, status = self.endpoint(ids[0], {"action": "scrap"})
        self.assertEqual(status, 400, data)
        self.assertIn("gerekçe", data["error"])
        self.assertEqual(self.part_row(ids[0])["retired"], 0)

    def test_endpoint_unknown_action_is_refused(self):
        ids = self.parts([0.4520])
        data, status = self.endpoint(ids[0], {"action": "bogus"})
        self.assertEqual(status, 400, data)

    def test_reject_can_mark_part_for_rework(self):
        ids = self.parts([0.5000, 0.4520, 0.4521])
        self.bind(self.units[0], ids)
        data, status = self.reject(
            ids[0], subassemblyNo="Giriş", disposition="rework"
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["disposition"], "rework")
        self.assertIn("yeniden işlemede", data["message"])
        row = self.part_row(ids[0])
        self.assertEqual(row["retired"], 0)
        self.assertEqual(row["disposition"], "rework")
        self.assertEqual(row["disposition_nc_ref"], data["refNo"])
        self.assertEqual(self.unit_part_ids(), ids[1:])
        self.assertEqual(self.item_of(ids[0])["stockState"], "rework")

    def test_reject_refuses_invalid_disposition(self):
        ids = self.parts([0.5000])
        data, status = self.reject(
            ids[0], subassemblyNo="Giriş", disposition="bogus"
        )
        self.assertEqual(status, 400, data)
        self.assertEqual(self.part_row(ids[0])["retired"], 0)


if __name__ == "__main__":
    unittest.main()
