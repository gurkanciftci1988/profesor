"""Yetki modeli ve merkezi /api/admin kapısı için birim testleri.

Calistirma: python3 -m unittest tests.test_permissions -v
"""

import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


def staff_row(role="admin", raw="", **extra):
    row = {
        "id": "u1",
        "name": "Ayse",
        "first_name": "",
        "last_name": "",
        "department": "Test",
        "language": "tr",
        "role": role,
        "status": "active",
        "unit_scope": "",
        "username": "",
        "password_hash": "",
        "registered_at": 1,
        "created_at": 1,
        "approved_at": 1,
        "last_seen": 1,
        "permissions": raw,
    }
    row.update(extra)
    return row


def admin_ctx(owner=False, perms=None, mode=None):
    if owner:
        return {
            "mode": "owner",
            "owner": True,
            "staff": None,
            "permissions": server.owner_permissions(),
        }
    return {
        "mode": mode or "staff",
        "owner": False,
        "staff": None,
        "permissions": perms or server.blank_permissions(),
    }


class FakeHandler:
    def __init__(self, method, path, ctx):
        self.command = method
        self.path = path
        self._ctx = ctx
        self.sent = []

    def admin_context(self):
        return self._ctx

    def send_json(self, obj, status=200, extra_headers=None):
        self.sent.append((obj, status))

    admin_permission_gate = server.ProfesörHandler.admin_permission_gate
    deny_admin_permission = server.ProfesörHandler.deny_admin_permission


class NormalizeTests(unittest.TestCase):
    def test_blank_defaults(self):
        perms = server.blank_permissions()
        self.assertEqual(set(perms["modules"]), set(server.PERMISSION_MODULES))
        self.assertTrue(all(v == "none" for v in perms["modules"].values()))
        self.assertTrue(all(v is False for v in perms["specials"].values()))

    def test_invalid_json_becomes_blank(self):
        perms = server.normalize_permissions("{not json")
        self.assertEqual(perms, server.blank_permissions())

    def test_unknown_module_and_level_ignored(self):
        perms = server.normalize_permissions(
            {"modules": {"quality": "edit", "bogus": "edit", "people": "root"}}
        )
        self.assertEqual(perms["modules"]["quality"], "edit")
        self.assertEqual(perms["modules"]["people"], "none")
        self.assertNotIn("bogus", perms["modules"])

    def test_specials_only_true_counts(self):
        perms = server.normalize_permissions(
            {"specials": {"approve_nc": True, "audit": "yes", "manage_staff": 1}}
        )
        self.assertTrue(perms["specials"]["approve_nc"])
        self.assertFalse(perms["specials"]["audit"])
        self.assertFalse(perms["specials"]["manage_staff"])

    def test_json_round_trip_is_stable(self):
        raw = server.permissions_json(
            {"modules": {"quality": "view"}, "specials": {"approve_nc": True}}
        )
        again = server.permissions_json(server.normalize_permissions(raw))
        self.assertEqual(raw, again)
        self.assertEqual(json.loads(raw), server.normalize_permissions(raw))

    def test_default_admin_keeps_membership_approval(self):
        perms = server.default_admin_permissions()
        self.assertTrue(all(v == "edit" for v in perms["modules"].values()))
        self.assertTrue(perms["specials"]["approve_membership"])
        self.assertFalse(perms["specials"]["approve_nc"])
        self.assertFalse(perms["specials"]["manage_staff"])

    def test_owner_has_everything(self):
        perms = server.owner_permissions()
        self.assertTrue(all(v == "edit" for v in perms["modules"].values()))
        self.assertTrue(all(perms["specials"].values()))


class EffectivePermissionTests(unittest.TestCase):
    def test_staff_and_unit_admin_have_no_admin_rights(self):
        for role in ("staff", "unit_admin"):
            self.assertEqual(
                server.effective_permissions(staff_row(role)),
                server.blank_permissions(),
            )

    def test_admin_without_stored_map_gets_defaults(self):
        self.assertEqual(
            server.effective_permissions(staff_row("admin", "")),
            server.default_admin_permissions(),
        )

    def test_admin_with_stored_map_uses_it(self):
        raw = json.dumps(
            {"modules": {"people": "view"}, "specials": {"audit": True}}
        )
        perms = server.effective_permissions(staff_row("admin", raw))
        self.assertEqual(perms["modules"]["people"], "view")
        self.assertEqual(perms["modules"]["quality"], "none")
        self.assertTrue(perms["specials"]["audit"])

    def test_missing_row_is_blank(self):
        self.assertEqual(
            server.effective_permissions(None), server.blank_permissions()
        )

    def test_staff_public_carries_permissions(self):
        raw = json.dumps({"modules": {"market": "edit"}})
        public = server.staff_public(staff_row("admin", raw))
        self.assertEqual(public["permissions"]["modules"]["market"], "edit")


class PathMappingTests(unittest.TestCase):
    def test_public_paths(self):
        for path in ("/api/admin/session", "/api/admin/login", "/api/admin/logout"):
            self.assertEqual(server.admin_permission_for("POST", path), ("public",))

    def test_owner_only_paths(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/settings"), ("owner",)
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/settings"), ("owner",)
        )
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/health"), ("owner",)
        )

    def test_special_paths(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/audit"),
            ("special", "audit"),
        )
        self.assertEqual(
            server.admin_permission_for(
                "POST", "/api/admin/reports/nonconformities/12/approve"
            ),
            ("special", "approve_nc"),
        )

    def test_reads_need_view_and_writes_need_edit(self):
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/reports?days=7"),
            ("module", "quality", "view"),
        )
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/reports/5"),
            ("module", "quality", "edit"),
        )

    def test_module_grouping(self):
        cases = {
            "/api/admin/staff": ("module", "people", "view"),
            "/api/admin/staff.csv": ("module", "people", "view"),
            "/api/admin/trainings": ("module", "people", "view"),
            "/api/admin/suppliers/3": ("module", "engineering", "view"),
            "/api/admin/products": ("module", "engineering", "view"),
            "/api/admin/specs": ("module", "engineering", "view"),
            "/api/admin/sops": ("module", "engineering", "view"),
            "/api/admin/tenders": ("module", "market", "view"),
            "/api/admin/sales-leads": ("module", "market", "view"),
            "/api/admin/news": ("module", "insight", "view"),
            "/api/admin/analytics": ("module", "insight", "view"),
            "/api/admin/export.csv": ("module", "insight", "view"),
            "/api/admin/quality-overview": ("module", "quality", "view"),
        }
        for path, expected in cases.items():
            self.assertEqual(
                server.admin_permission_for("GET", path), expected, path
            )

    def test_staff_actions_and_unknown_routes_need_only_admin(self):
        self.assertEqual(
            server.admin_permission_for("POST", "/api/admin/staff/abc"),
            ("any",),
        )
        self.assertEqual(
            server.admin_permission_for("GET", "/api/admin/does-not-exist"),
            ("any",),
        )


class GateTests(unittest.TestCase):
    def test_non_admin_paths_pass_untouched(self):
        handler = FakeHandler("GET", "/api/health", None)
        self.assertTrue(handler.admin_permission_gate())
        self.assertEqual(handler.sent, [])

    def test_public_path_without_session_passes(self):
        handler = FakeHandler("GET", "/api/admin/session", None)
        self.assertTrue(handler.admin_permission_gate())

    def test_missing_session_is_401(self):
        handler = FakeHandler("GET", "/api/admin/reports", None)
        self.assertFalse(handler.admin_permission_gate())
        self.assertEqual(handler.sent[0][1], 401)

    def test_unit_mode_is_denied(self):
        handler = FakeHandler(
            "GET", "/api/admin/reports", admin_ctx(mode="unit")
        )
        self.assertFalse(handler.admin_permission_gate())
        self.assertEqual(handler.sent[0][1], 403)

    def test_module_level_is_enforced(self):
        perms = server.blank_permissions()
        perms["modules"]["quality"] = "view"
        handler = FakeHandler("GET", "/api/admin/reports", admin_ctx(perms=perms))
        self.assertTrue(handler.admin_permission_gate())
        handler = FakeHandler("POST", "/api/admin/reports/5", admin_ctx(perms=perms))
        self.assertFalse(handler.admin_permission_gate())
        self.assertEqual(handler.sent[0][1], 403)

    def test_edit_implies_view(self):
        perms = server.blank_permissions()
        perms["modules"]["engineering"] = "edit"
        handler = FakeHandler(
            "GET", "/api/admin/suppliers", admin_ctx(perms=perms)
        )
        self.assertTrue(handler.admin_permission_gate())

    def test_specials_are_enforced(self):
        perms = server.blank_permissions()
        perms["specials"]["approve_nc"] = True
        handler = FakeHandler(
            "POST",
            "/api/admin/reports/nonconformities/9/approve",
            admin_ctx(perms=perms),
        )
        self.assertTrue(handler.admin_permission_gate())
        handler = FakeHandler("GET", "/api/admin/audit", admin_ctx(perms=perms))
        self.assertFalse(handler.admin_permission_gate())
        perms["specials"]["audit"] = True
        handler = FakeHandler("GET", "/api/admin/audit", admin_ctx(perms=perms))
        self.assertTrue(handler.admin_permission_gate())

    def test_owner_bypasses_every_rule(self):
        for method, path in (
            ("GET", "/api/admin/settings"),
            ("POST", "/api/admin/settings"),
            ("GET", "/api/admin/audit"),
            ("DELETE", "/api/admin/specs/1"),
        ):
            handler = FakeHandler(method, path, admin_ctx(owner=True))
            self.assertTrue(handler.admin_permission_gate(), path)

    def test_settings_denied_to_regular_admin(self):
        handler = FakeHandler("GET", "/api/admin/settings", admin_ctx())
        self.assertFalse(handler.admin_permission_gate())
        self.assertEqual(handler.sent[0][1], 403)

    def test_health_denied_to_regular_admin(self):
        handler = FakeHandler("GET", "/api/admin/health", admin_ctx())
        self.assertFalse(handler.admin_permission_gate())
        self.assertEqual(handler.sent[0][1], 403)

    def test_staff_action_endpoint_passes_gate(self):
        handler = FakeHandler("POST", "/api/admin/staff/abc", admin_ctx())
        self.assertTrue(handler.admin_permission_gate())


class MigrationTests(unittest.TestCase):
    def test_permissions_column_added_and_existing_admin_keeps_rights(self):
        import sqlite3
        import tempfile

        fd, path = tempfile.mkstemp(suffix=".db")
        os.close(fd)
        os.remove(path)
        old_path = server.DB_PATH
        try:
            conn = sqlite3.connect(path)
            conn.execute(
                "CREATE TABLE staff (id TEXT PRIMARY KEY, name TEXT NOT NULL, "
                "department TEXT NOT NULL, created_at INTEGER NOT NULL, "
                "last_seen INTEGER NOT NULL)"
            )
            conn.execute(
                "INSERT INTO staff VALUES ('a1', 'Old Admin', 'Test', 1, 1)"
            )
            conn.execute(
                "ALTER TABLE staff ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'"
            )
            conn.commit()
            conn.close()

            server.DB_PATH = path
            server.db_init()

            conn = server.db_connect()
            columns = {r["name"] for r in conn.execute("PRAGMA table_info(staff)")}
            self.assertIn("permissions", columns)
            row = conn.execute("SELECT * FROM staff WHERE id = 'a1'").fetchone()
            self.assertEqual(
                server.effective_permissions(row),
                server.default_admin_permissions(),
            )
            conn.close()
        finally:
            server.DB_PATH = old_path
            for suffix in ("", "-wal", "-shm"):
                try:
                    os.remove(path + suffix)
                except OSError:
                    pass


if __name__ == "__main__":
    unittest.main()
