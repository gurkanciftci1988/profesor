"""DC direnç ölçümü, 20 °C düzeltmesi ve parça eşleştirme kapısı.

Calistirma: python3 -m unittest tests.test_part_match -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class FakeHandler:
    path = "/api/admin/parts"

    def __init__(self, body=None, path=None, command="POST", admin=None):
        self.body = body
        self.sent = []
        self.command = command
        if path:
            self.path = path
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

    handle_admin_part_create = server.ProfesörHandler.handle_admin_part_create
    handle_admin_part_save = server.ProfesörHandler.handle_admin_part_save
    handle_admin_parts = server.ProfesörHandler.handle_admin_parts
    handle_admin_part_detail = server.ProfesörHandler.handle_admin_part_detail
    handle_admin_work_order_create = (
        server.ProfesörHandler.handle_admin_work_order_create
    )
    handle_admin_work_order_pre = server.ProfesörHandler.handle_admin_work_order_pre
    handle_admin_work_order_final = (
        server.ProfesörHandler.handle_admin_work_order_final
    )
    handle_admin_work_order_quarantine = (
        server.ProfesörHandler.handle_admin_work_order_quarantine
    )
    handle_admin_work_order_parts = (
        server.ProfesörHandler.handle_admin_work_order_parts
    )
    handle_ops_settings = server.ProfesörHandler.handle_ops_settings
    work_order_unit_target = server.ProfesörHandler.work_order_unit_target
    work_order_unit_response = server.ProfesörHandler.work_order_unit_response

    @property
    def result(self):
        return self.sent[-1]


class MatchBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved_db = server.DB_PATH
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.db_init()
        self._part_seq = 0

    def tearDown(self):
        server.DB_PATH = self._saved_db
        self._dir.cleanup()

    def seed_quote(self, quantity=1, design="P2040"):
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO quotes(id, code, status, customer_name, quantity, "
                "power_w, design_no, payload, created_at, updated_at) "
                "VALUES('q1','TKF-2026-009','approved','Enerji Dağıtım A.Ş.',"
                "?,1600,?,'{}',?,?)",
                (quantity, design, now, now),
            )

    def create_order(self, quantity=1):
        self.seed_quote(quantity)
        handler = FakeHandler({"quoteId": "q1"})
        handler.handle_admin_work_order_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data["item"]

    def unit_path(self, work_order, unit):
        return "%s/units/%s" % (work_order["id"], unit["id"])

    def pre(self, work_order, unit):
        handler = FakeHandler({"action": "confirm"})
        handler.handle_admin_work_order_pre(self.unit_path(work_order, unit))
        data, status = handler.result
        self.assertEqual(status, 200, data)
        return data

    def final(self, work_order, unit, serial="P2040 020432"):
        handler = FakeHandler({"serialNo": serial})
        handler.handle_admin_work_order_final(self.unit_path(work_order, unit))
        return handler.result

    def make_parts(
        self,
        design="P2040",
        in_side=(0.4521, 0.4522, 0.4520),
        out_side=(0.0021, 0.0021, 0.0021),
        material="cu",
        temp=20,
        measured=True,
    ):
        now = int(time.time())
        ids = []
        with server.db_connect() as conn:
            for ohm in in_side:
                self._part_seq += 1
                part_id = "part_m%04d" % self._part_seq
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
                        material if measured else "",
                        ohm if measured else None,
                        out_side[len(ids)] if measured else None,
                        temp if measured else None,
                        "Test" if measured else "",
                        now if measured else 0,
                        "Test",
                        now,
                        now,
                    ),
                )
                ids.append(part_id)
        return ids

    def match(self, work_order, unit, ids):
        handler = FakeHandler({"parts": ids})
        handler.handle_admin_work_order_parts(self.unit_path(work_order, unit))
        return handler.result

    def matched(self, work_order, unit, **values):
        ids = self.make_parts(**values)
        data, status = self.match(work_order, unit, ids)
        return ids, data, status

    def bind_raw(self, unit, ids):
        now = int(time.time())
        with server.db_connect() as conn:
            for slot, part_id in enumerate(ids, start=1):
                conn.execute(
                    "INSERT INTO unit_parts(unit_id, slot, part_id, "
                    "created_by, created_at) VALUES(?,?,?,?,?)",
                    (unit["id"], slot, part_id, "Test", now),
                )


class PartMeasurementTests(MatchBase):
    def test_r20_applies_material_coefficient(self):
        self.assertEqual(server.part_r20(0.4521, 20, "cu"), 0.4521)
        self.assertEqual(
            server.part_r20(0.4521, 40, "cu"), round(0.4521 * 255 / 275, 6)
        )
        self.assertEqual(
            server.part_r20(0.0021, 40, "al"), round(0.0021 * 245 / 265, 6)
        )
        self.assertGreater(
            server.part_r20(0.4521, 40, "cu"),
            server.part_r20(0.4521, 40, "al"),
        )
        self.assertIsNone(server.part_r20(0.4521, 40, ""))

    def test_measurement_input_requires_all_fields(self):
        material, in_side, out_side, temp, measured = server.part_measurement_input({})
        self.assertFalse(measured)
        self.assertIsNone(in_side)

        partial = server.part_measurement_input(
            {"material": "cu", "dcInOhm": "0,4521"}
        )
        self.assertIsNone(partial[4])

        ok = server.part_measurement_input(
            {
                "material": "cu",
                "dcInOhm": "0,4521",
                "dcOutOhm": "0,0021",
                "dcTempC": "40",
            }
        )
        self.assertEqual(ok, ("cu", 0.4521, 0.0021, 40.0, True))

        bad_material = server.part_measurement_input(
            {
                "material": "steel",
                "dcInOhm": 0.4521,
                "dcOutOhm": 0.0021,
                "dcTempC": 40,
            }
        )
        self.assertIsNone(bad_material[4])

    def test_create_persists_measurement(self):
        handler = FakeHandler(
            {
                "designNo": "P2040",
                "material": "cu",
                "dcInOhm": "0,4521",
                "dcOutOhm": "0,0021",
                "dcTempC": "40",
            }
        )
        handler.handle_admin_part_create()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        measurement = data["item"]["measurement"]
        self.assertTrue(measurement["complete"])
        self.assertEqual(measurement["inOhm"], 0.4521)
        self.assertEqual(
            measurement["in20"], round(0.4521 * 255 / 275, 6)
        )
        self.assertEqual(measurement["tempC"], 40.0)
        self.assertEqual(measurement["by"], "Sahip")

    def test_create_rejects_partial_measurement(self):
        handler = FakeHandler({"designNo": "P2040", "material": "cu"})
        handler.handle_admin_part_create()
        data, status = handler.result
        self.assertEqual(status, 400, data)
        self.assertIn("birlikte", data["error"])

    def test_save_can_clear_measurement(self):
        handler = FakeHandler(
            {
                "designNo": "P2040",
                "material": "cu",
                "dcInOhm": 0.4521,
                "dcOutOhm": 0.0021,
                "dcTempC": 20,
            }
        )
        handler.handle_admin_part_create()
        item = handler.result[0]["item"]
        self.assertTrue(item["measurement"]["complete"])

        handler = FakeHandler({"designNo": "P2040", "workCenter": "Üretim"})
        handler.handle_admin_part_save(item["id"])
        data, status = handler.result
        self.assertEqual(status, 200, data)
        measurement = data["item"]["measurement"]
        self.assertFalse(measurement["complete"])
        self.assertIsNone(measurement["inOhm"])
        self.assertEqual(measurement["by"], "")


class PartMatchTests(MatchBase):
    def setUp(self):
        super().setUp()
        self.order = self.create_order(quantity=2)
        self.unit = self.order["units"][0]
        self.second = self.order["units"][1]

    def test_requires_three_distinct_parts(self):
        ids = self.make_parts()
        data, status = self.match(self.order, self.unit, ids[:1])
        self.assertEqual(status, 400, data)
        self.assertIn("3 parça", data["error"])

        extra = self.make_parts()
        data, status = self.match(self.order, self.unit, ids + extra[:1])
        self.assertEqual(status, 400, data)
        self.assertIn("en fazla 3", data["error"])

        data, status = self.match(self.order, self.unit, [ids[0]] * 3)
        self.assertEqual(status, 400, data)
        self.assertIn("Aynı parça", data["error"])

        handler = FakeHandler({"parts": "yok"})
        handler.handle_admin_work_order_parts(
            self.unit_path(self.order, self.unit)
        )
        data, status = handler.result
        self.assertEqual(status, 400, data)
        self.assertIn("listesi", data["error"])

    def test_rejects_unknown_part(self):
        data, status = self.match(
            self.order, self.unit, ["yok1", "yok2", "yok3"]
        )
        self.assertEqual(status, 404, data)
        self.assertIn("Parça bulunamadı", data["error"])

    def test_rejects_foreign_design(self):
        ids = self.make_parts(design="P3010")
        data, status = self.match(self.order, self.unit, ids)
        self.assertEqual(status, 409, data)
        self.assertIn("tasarımına ait", data["error"])

    def test_rejects_incomplete_measurement(self):
        ids = self.make_parts(measured=False)
        data, status = self.match(self.order, self.unit, ids)
        self.assertEqual(status, 409, data)
        self.assertIn("ölçümü eksik", data["error"])

    def test_rejects_part_used_by_another_unit(self):
        ids, data, status = self.matched(self.order, self.unit)
        self.assertEqual(status, 200, data)
        data, status = self.match(self.order, self.second, ids)
        self.assertEqual(status, 409, data)
        self.assertIn("başka bir birime", data["error"])

    def test_saves_matching_and_reports_pass(self):
        ids, data, status = self.matched(self.order, self.unit)
        self.assertEqual(status, 200, data)
        self.assertEqual(
            data["message"],
            "Parça eşleştirmesi kaydedildi; parçalar birim için rezerve",
        )
        match = data["item"]["units"][0]["partMatch"]
        self.assertTrue(match["passed"])
        self.assertEqual(match["count"], 3)
        self.assertEqual(
            [part["id"] for part in match["parts"]], ids
        )
        self.assertLess(match["in"]["spreadPct"], 0.1)

    def test_reports_spread_failure_but_saves(self):
        ids, data, status = self.matched(
            self.order, self.unit, in_side=(0.4521, 0.5, 0.48)
        )
        self.assertEqual(status, 200, data)
        self.assertIn("tolerans", data["message"])
        unit = data["item"]["units"][0]
        self.assertFalse(unit["partMatch"]["passed"])
        self.assertFalse(unit["partMatch"]["in"]["ok"])
        self.assertTrue(unit["partMatch"]["out"]["ok"])

    def test_clear_removes_matching(self):
        self.matched(self.order, self.unit)
        data, status = self.match(self.order, self.unit, [])
        self.assertEqual(status, 200, data)
        self.assertEqual(
            data["message"],
            "Parça eşleştirmesi temizlendi; rezervasyonlar kaldırıldı",
        )
        self.assertEqual(data["item"]["units"][0]["partMatch"]["count"], 0)

    def test_final_confirmation_locks_matching(self):
        self.matched(self.order, self.unit)
        self.pre(self.order, self.unit)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 200, data)
        data, status = self.match(self.order, self.unit, self.make_parts())
        self.assertEqual(status, 409, data)
        self.assertIn("Son teyit", data["error"])

    def test_quarantine_locks_matching(self):
        handler = FakeHandler({"action": "set", "reason": "İzolasyon hatası"})
        handler.handle_admin_work_order_quarantine(
            self.unit_path(self.order, self.unit)
        )
        self.assertEqual(handler.result[1], 200)
        data, status = self.match(self.order, self.unit, self.make_parts())
        self.assertEqual(status, 409, data)
        self.assertIn("Karantina", data["error"])

    def test_usage_is_exposed_in_part_list(self):
        ids, _, _ = self.matched(self.order, self.unit)
        handler = FakeHandler(command="GET")
        handler.handle_admin_parts()
        data, status = handler.result
        self.assertEqual(status, 200)
        by_id = {item["id"]: item for item in data["items"]}
        self.assertEqual(
            by_id[ids[0]]["usedBy"],
            {
                "workOrder": self.order["code"],
                "unitId": self.unit["id"],
                "unitNo": 1,
                "sasNo": "PRD000000001720-1",
                "accepted": False,
            },
        )

    def test_permission_mapping_uses_engineering_module(self):
        self.assertEqual(
            server.admin_permission_for(
                "POST",
                "/api/admin/work-orders/%s/units/%s/parts"
                % (self.order["id"], self.unit["id"]),
            ),
            ("module", "engineering", "edit"),
        )


class FinalGateTests(MatchBase):
    def setUp(self):
        super().setUp()
        self.order = self.create_order()
        self.unit = self.order["units"][0]
        self.pre(self.order, self.unit)

    def test_requires_three_parts(self):
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "part_match")
        self.assertIn("3 parça", data["error"])
        self.assertIn("şu an 0", data["error"])

    def test_requires_complete_measurement(self):
        ids = self.make_parts()
        ids[1] = self.make_parts(measured=False, in_side=(0.4521,))[0]
        self.bind_raw(self.unit, ids)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "part_match")
        self.assertIn("ölçümü eksik", data["error"])

    def test_blocks_in_spread(self):
        _, data, status = self.matched(
            self.order, self.unit, in_side=(0.4521, 0.5, 0.48)
        )
        self.assertEqual(status, 200, data)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 409, data)
        self.assertEqual(data["code"], "part_match")
        self.assertIn("sapma", data["error"])
        self.assertIn("Giriş", data["error"])

    def test_blocks_out_spread(self):
        _, data, status = self.matched(
            self.order,
            self.unit,
            out_side=(0.0021, 0.0021, 0.0030),
        )
        self.assertEqual(status, 200, data)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 409, data)
        self.assertIn("Çıkış", data["error"])

    def test_passes_within_tolerance(self):
        self.matched(self.order, self.unit)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 200, data)
        self.assertEqual(data["item"]["units"][0]["finalStatus"], "confirmed")

    def test_tolerance_setting_changes_gate(self):
        _, data, status = self.matched(
            self.order, self.unit, in_side=(0.4521, 0.4521, 0.49)
        )
        self.assertEqual(status, 200, data)
        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 409, data)

        handler = FakeHandler(
            {"action": "part-tolerance-set", "value": 10}
        )
        handler.handle_ops_settings()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.assertEqual(data["settings"]["partMatchTolerancePct"], 10.0)

        data, status = self.final(self.order, self.unit)
        self.assertEqual(status, 200, data)


class ToleranceSettingTests(MatchBase):
    def test_owner_can_save_tolerance(self):
        handler = FakeHandler(
            {"action": "part-tolerance-set", "value": "4,5"}
        )
        handler.handle_ops_settings()
        data, status = handler.result
        self.assertEqual(status, 200, data)
        self.assertEqual(data["settings"]["partMatchTolerancePct"], 4.5)
        with server.db_connect() as conn:
            row = conn.execute(
                "SELECT action FROM audit_log WHERE action = 'ops.part-tolerance'"
            ).fetchone()
        self.assertIsNotNone(row)

    def test_non_owner_is_forbidden(self):
        admin = {
            "mode": "admin",
            "owner": False,
            "staff": {"id": "s1", "name": "Yönetici"},
        }
        handler = FakeHandler(
            {"action": "part-tolerance-set", "value": 3}, admin=admin
        )
        handler.handle_ops_settings()
        data, status = handler.result
        self.assertEqual(status, 403, data)
        self.assertEqual(data["code"], "forbidden")

    def test_out_of_range_is_rejected(self):
        for value in (0, 20.5, "abc", "nan"):
            handler = FakeHandler(
                {"action": "part-tolerance-set", "value": value}
            )
            handler.handle_ops_settings()
            data, status = handler.result
            self.assertEqual(status, 400, (value, data))

    def test_payload_exposes_default_and_current(self):
        with server.db_connect() as conn:
            payload = server.ops_settings_payload(conn)
        self.assertEqual(payload["partMatchDefaultPct"], 5.0)
        self.assertEqual(payload["partMatchTolerancePct"], 5.0)


if __name__ == "__main__":
    unittest.main()
