"""Yedek tutarlılığı, geri yükleme ve audit değişmezliği testleri.

Calistirma: python3 -m unittest tests.test_backup_restore -v
Tum calisma gecici dizinde yapilir; canli dosyalara dokunulmaz.
"""

import hashlib
import json
import os
import shutil
import sqlite3
import sys
import tarfile
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402

TABLES = ("staff", "questions", "work_orders", "parts", "nonconformities")


class BackupBase(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        root = self._dir.name
        self._saved = {
            name: getattr(server, name)
            for name in ("DB_PATH", "BACKUP_DIR", "UPLOAD_DIR")
        }
        server.DB_PATH = os.path.join(root, "profesor.db")
        server.BACKUP_DIR = os.path.join(root, "backups")
        server.UPLOAD_DIR = os.path.join(root, "uploads")
        server.db_init()
        self._restored = []
        self.photo = b"rmk-fotograf-icerigi"
        now = int(time.time())
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, department, status, created_at, "
                "last_seen) VALUES('s1', 'Test Kisi', 'Test', 'active', ?, ?)",
                (now, now),
            )
            conn.execute(
                "INSERT INTO questions(text, created_at) VALUES('deneme sorusu', ?)",
                (now,),
            )
            conn.execute(
                "INSERT INTO work_orders(id, code, created_at, updated_at) "
                "VALUES('wo1', 'WO-1', ?, ?)",
                (now, now),
            )
            conn.execute(
                "INSERT INTO parts(id, serial, seq_no, design_no, created_at, "
                "updated_at) VALUES('c1', 'SN-1', 1, 'D-1', ?, ?)",
                (now, now),
            )
            conn.execute(
                "INSERT INTO nonconformities(title, created_at) "
                "VALUES('deneme uygunsuzlugu', ?)",
                (now,),
            )
            conn.execute(
                "INSERT INTO audit_log(actor_name, action, entity, summary, "
                "created_at) VALUES('Test', 'create', 'test', 'kayit', ?)",
                (now,),
            )
        photo_dir = os.path.join(server.UPLOAD_DIR, "rmk")
        os.makedirs(photo_dir, exist_ok=True)
        with open(os.path.join(photo_dir, "foto.txt"), "wb") as fh:
            fh.write(self.photo)

    def tearDown(self):
        for path in self._restored:
            shutil.rmtree(path, ignore_errors=True)
        for name, value in self._saved.items():
            setattr(server, name, value)
        self._dir.cleanup()

    def counts(self, db_path):
        conn = sqlite3.connect(db_path)
        try:
            return {
                table: conn.execute(
                    "SELECT COUNT(*) FROM %s" % table
                ).fetchone()[0]
                for table in TABLES
            }
        finally:
            conn.close()

    def load_meta(self, db_path):
        with open(server._backup_meta_path(db_path), encoding="utf-8") as fh:
            return json.load(fh)


class BackupCreationTests(BackupBase):
    def test_backup_writes_verified_metadata_and_uploads_archive(self):
        path = server.create_backup()
        self.assertTrue(path.endswith(".db"))
        self.assertTrue(os.path.isfile(path))

        conn = sqlite3.connect(path)
        try:
            status = conn.execute("PRAGMA integrity_check").fetchone()[0]
        finally:
            conn.close()
        self.assertEqual(status, "ok")

        meta = self.load_meta(path)
        self.assertEqual(meta["status"], "ok")
        self.assertEqual(meta["sizeBytes"], os.path.getsize(path))
        with open(path, "rb") as fh:
            expected = hashlib.sha256(fh.read()).hexdigest()
        self.assertEqual(meta["sha256"], expected)
        self.assertIn("schemaVersion", meta)
        self.assertGreaterEqual(meta["uploadsEntries"], 1)
        self.assertEqual(meta["uploadsBytes"], len(self.photo))

        archive = os.path.join(server.BACKUP_DIR, meta["uploadsArchive"])
        self.assertTrue(os.path.isfile(archive))
        self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)
        self.assertEqual(os.stat(archive).st_mode & 0o777, 0o600)
        with tarfile.open(archive, "r:gz") as tar:
            self.assertIn("uploads/rmk/foto.txt", tar.getnames())


class RestoreTests(BackupBase):
    def test_restore_roundtrip_preserves_counts_and_uploads(self):
        before = self.counts(server.DB_PATH)
        backup_path = server.create_backup()
        with server.db_connect() as conn:
            conn.execute(
                "INSERT INTO staff(id, name, department, status, created_at, "
                "last_seen) VALUES('s2', 'Sonradan', 'Test', 'active', ?, ?)",
                (int(time.time()), int(time.time())),
            )
        self.assertEqual(self.counts(server.DB_PATH)["staff"], before["staff"] + 1)

        result = server.restore_backup(backup_path)
        self._restored.append(result["root"])

        self.assertTrue(os.path.isfile(result["db"]))
        conn = sqlite3.connect(result["db"])
        try:
            status = conn.execute("PRAGMA integrity_check").fetchone()[0]
        finally:
            conn.close()
        self.assertEqual(status, "ok")
        self.assertEqual(self.counts(result["db"]), before)

        restored_photo = os.path.join(result["uploads"], "rmk", "foto.txt")
        self.assertTrue(os.path.isfile(restored_photo))
        with open(restored_photo, "rb") as fh:
            self.assertEqual(fh.read(), self.photo)

        # Canli veritabani geri yukleme sirasinda degismemeli.
        self.assertEqual(self.counts(server.DB_PATH)["staff"], before["staff"] + 1)


class CorruptionTests(BackupBase):
    def test_corrupt_backup_is_marked_and_warned(self):
        path = server.create_backup()
        with open(path, "wb") as fh:
            fh.write(b"bozuk-veri" * 100)

        results = server.verify_backups()
        corrupt = path + ".corrupt"
        self.assertFalse(os.path.exists(path))
        self.assertTrue(os.path.isfile(corrupt))
        self.assertEqual(self.load_meta(corrupt)["status"], "corrupt")
        self.assertTrue(
            any(item["file"] == os.path.basename(corrupt) for item in results)
        )

        health = server.build_system_health()
        self.assertEqual(health["backup"]["corrupt"], 1)
        self.assertIn(
            "backupCorrupt",
            {item["code"] for item in health["warnings"]},
        )

    def test_health_reports_unknown_without_sidecar(self):
        os.makedirs(server.BACKUP_DIR, exist_ok=True)
        fake = os.path.join(server.BACKUP_DIR, "profesor-20200101-000000.db")
        with open(fake, "wb") as fh:
            fh.write(b"x" * 32)
        health = server.build_system_health()
        self.assertEqual(health["backup"]["integrity"], "unknown")
        self.assertEqual(health["backup"]["corrupt"], 0)
        self.assertNotIn(
            "backupCorrupt",
            {item["code"] for item in health["warnings"]},
        )


class AuditImmutabilityTests(BackupBase):
    def test_audit_log_update_and_delete_are_rejected(self):
        conn = sqlite3.connect(server.DB_PATH)
        try:
            triggers = {
                row[0]
                for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'trigger'"
                )
            }
            self.assertIn("audit_log_no_update", triggers)
            self.assertIn("audit_log_no_delete", triggers)
            before = conn.execute("SELECT COUNT(*) FROM audit_log").fetchone()[0]
            self.assertEqual(before, 1)

            with self.assertRaises(sqlite3.DatabaseError):
                conn.execute("UPDATE audit_log SET summary = 'degisti' WHERE id = 1")
            conn.rollback()

            with self.assertRaises(sqlite3.DatabaseError):
                conn.execute("DELETE FROM audit_log WHERE id = 1")
            conn.rollback()

            self.assertEqual(
                conn.execute("SELECT COUNT(*) FROM audit_log").fetchone()[0],
                before,
            )
            summary = conn.execute(
                "SELECT summary FROM audit_log WHERE id = 1"
            ).fetchone()[0]
            self.assertEqual(summary, "kayit")
        finally:
            conn.close()


class PruneTests(BackupBase):
    def test_prune_keeps_newest_triplet_and_last_two_corrupt(self):
        os.makedirs(server.BACKUP_DIR, exist_ok=True)
        for stamp in ("20250101-000000", "20250601-000000"):
            for suffix in (".db", ".json", "-uploads.tar.gz"):
                path = os.path.join(
                    server.BACKUP_DIR, "profesor-%s%s" % (stamp, suffix)
                )
                with open(path, "wb") as fh:
                    fh.write(b"x")
        for index in range(1, 5):
            path = os.path.join(
                server.BACKUP_DIR,
                "profesor-2025020%d-000000.db.corrupt" % index,
            )
            with open(path, "wb") as fh:
                fh.write(b"x")

        server.prune_backups(keep=1)
        names = set(os.listdir(server.BACKUP_DIR))

        self.assertIn("profesor-20250601-000000.db", names)
        self.assertIn("profesor-20250601-000000.json", names)
        self.assertIn("profesor-20250601-000000-uploads.tar.gz", names)
        self.assertNotIn("profesor-20250101-000000.db", names)
        self.assertNotIn("profesor-20250101-000000.json", names)
        self.assertNotIn("profesor-20250101-000000-uploads.tar.gz", names)

        kept = sorted(n for n in names if n.endswith(".db.corrupt"))
        self.assertEqual(
            kept,
            [
                "profesor-20250203-000000.db.corrupt",
                "profesor-20250204-000000.db.corrupt",
            ],
        )


if __name__ == "__main__":
    unittest.main()
