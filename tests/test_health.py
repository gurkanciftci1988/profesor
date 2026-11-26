"""Sistem sagligi ucu testleri.

Calistirma: python3 -m unittest tests.test_health -v
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


class HealthTest(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self._saved = {
            "DB_PATH": server.DB_PATH,
            "BACKUP_DIR": server.BACKUP_DIR,
        }
        server.DB_PATH = os.path.join(self._dir.name, "profesor.db")
        server.BACKUP_DIR = os.path.join(self._dir.name, "backups")
        self._stats = dict(server._stats)
        self._stats["minutes"] = dict(server._stats["minutes"])
        server._stats["minutes"] = {}
        server._stats.update({"requests": 0, "s4xx": 0, "s5xx": 0})
        server.db_init()

    def tearDown(self):
        server.DB_PATH = self._saved["DB_PATH"]
        server.BACKUP_DIR = self._saved["BACKUP_DIR"]
        server._stats.clear()
        server._stats.update(self._stats)
        self._dir.cleanup()

    def warning_codes(self):
        return {item["code"] for item in server.build_system_health()["warnings"]}

    def test_shape(self):
        health = server.build_system_health()
        self.assertTrue(health["ok"])
        for key in (
            "time",
            "pid",
            "uptimeSeconds",
            "requests",
            "db",
            "disk",
            "backup",
            "sessions",
            "staff",
            "data",
            "warnings",
        ):
            self.assertIn(key, health)
        self.assertGreater(health["db"]["sizeBytes"], 0)
        self.assertGreater(health["disk"]["totalBytes"], 0)
        self.assertIn("backupMissing", self.warning_codes())

    def test_counters(self):
        server.stats_request(200)
        server.stats_request(404)
        server.stats_request(500)
        health = server.build_system_health()
        self.assertEqual(health["requests"]["total"], 3)
        self.assertEqual(health["requests"]["s4xx"], 1)
        self.assertEqual(health["requests"]["s5xx"], 1)
        self.assertEqual(health["requests"]["perMinute"], 3)
        self.assertIn("errors", self.warning_codes())

    def test_fresh_backup_clears_warning(self):
        os.makedirs(server.BACKUP_DIR, exist_ok=True)
        path = os.path.join(server.BACKUP_DIR, "profesor-20260101-000000.db")
        with open(path, "wb") as f:
            f.write(b"x" * 32)
        health = server.build_system_health()
        codes = {item["code"] for item in health["warnings"]}
        self.assertNotIn("backupMissing", codes)
        self.assertNotIn("backupStale", codes)
        self.assertEqual(health["backup"]["count"], 1)
        self.assertEqual(health["backup"]["sizeBytes"], 32)
        self.assertLess(health["backup"]["ageSeconds"], 60)

    def test_stale_backup_warns(self):
        os.makedirs(server.BACKUP_DIR, exist_ok=True)
        path = os.path.join(server.BACKUP_DIR, "profesor-20200101-000000.db")
        open(path, "wb").close()
        old = time.time() - (server.BACKUP_STALE_AFTER + 600)
        os.utime(path, (old, old))
        self.assertIn("backupStale", self.warning_codes())

    def test_daily_backup_not_stale(self):
        os.makedirs(server.BACKUP_DIR, exist_ok=True)
        path = os.path.join(server.BACKUP_DIR, "profesor-20200102-000000.db")
        open(path, "wb").close()
        old = time.time() - 20 * 3600
        os.utime(path, (old, old))
        self.assertNotIn("backupStale", self.warning_codes())


if __name__ == "__main__":
    unittest.main()
