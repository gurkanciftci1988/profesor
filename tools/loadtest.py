"""Profesör kapasite provasi.

Gecici bir kopyada izole sunucu baslatir, sanal personel hesaplari tohumlar ve
eszamanli istek yuku uretir. Uretim veritabanina ve gizli dosyalara dokunmaz.

Kullanim:
    python3 tools/loadtest.py --users 50
    python3 tools/loadtest.py --users 100 --duration 30
    python3 tools/loadtest.py --users 150 --keep
"""

import argparse
import http.client
import importlib.util
import json
import os
import random
import shutil
import socket
import statistics
import subprocess
import sys
import tempfile
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED_PASSWORD = "Yuk-Test-9x!23"
OWNER_PASSWORD = "yuk-test-owner-4z"
SKIP_DIRS = {".git", "backups", "uploads", "tools", "__pycache__", "tests", "node_modules"}
SKIP_FILES = {"profesor.db", "profesor.db-wal", "profesor.db-shm", "admin.json", "profesor-ai.json",
              "profesor-sam.json", "admin-password.txt", "server.log", "server.err.log"}

MIX = [
    ("GET", "/api/session"),
    ("GET", "/api/my/work"),
    ("POST", "/api/log"),
    ("GET", "/api/sops"),
    ("GET", "/api/specs"),
]
MIX_WEIGHTS = [30, 18, 14, 12, 8]


def free_port(preferred):
    with socket.socket() as sock:
        for port in range(preferred, preferred + 200):
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError("Bos port bulunamadi")


def copy_workspace(target):
    for name in os.listdir(ROOT):
        if name in SKIP_DIRS or name in SKIP_FILES:
            continue
        src = os.path.join(ROOT, name)
        dst = os.path.join(target, name)
        if os.path.isdir(src):
            shutil.copytree(src, dst, symlinks=True,
                            ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        elif os.path.isfile(src):
            shutil.copy2(src, dst)


def seed_staff(module, count):
    now = int(time.time())
    tokens = []
    with module.db_connect() as conn:
        for index in range(count):
            staff_id = "lt%03d" % index
            digest, salt, iterations = module.hash_password(SEED_PASSWORD)
            conn.execute(
                """
                INSERT OR REPLACE INTO staff(id, name, first_name, last_name,
                    department, language, role, status, created_at, registered_at,
                    approved_at, last_seen, username, password_hash, password_salt,
                    password_iter, password_changed_at)
                VALUES(?,?,?,?,'Test','tr','staff','active',?,?,?,?,?,?,?,?,?)
                """,
                (
                    staff_id,
                    "Yuk Kullanici %03d" % index,
                    "Yuk",
                    "K%03d" % index,
                    now,
                    now,
                    now,
                    now,
                    "lt%03d" % index,
                    digest,
                    salt,
                    iterations,
                    now,
                ),
            )
            tokens.append(module.create_staff_session(conn, staff_id))
    return tokens


def wait_ready(port, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
            conn.request("GET", "/api/health")
            response = conn.getresponse()
            response.read()
            conn.close()
            if response.status == 200:
                return True
        except OSError:
            pass
        time.sleep(0.25)
    return False


def request(port, method, path, token, payload=None, timeout=15):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    headers = {"Cookie": "profesor_user=%s" % token}
    body = None
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    started = time.perf_counter()
    try:
        conn.request(method, path, body=body, headers=headers)
        response = conn.getresponse()
        data = response.read()
        status = response.status
    finally:
        conn.close()
    return status, (time.perf_counter() - started) * 1000, len(data)


def run_user(port, token, deadline, latencies, statuses, lock, errors, counter, pause):
    local = []
    local_status = {}
    while time.time() < deadline:
        method, path = random.choices(MIX, weights=MIX_WEIGHTS, k=1)[0]
        payload = None
        if method == "POST":
            payload = {
                "question": "Kapasite provasi sorusu %d" % random.randint(1, 100000),
                "matched": [],
                "noMatch": True,
            }
        try:
            status, elapsed, _size = request(port, method, path, token, payload)
        except Exception as exc:  # noqa: BLE001 - ag hatasi raporlanir
            with lock:
                errors.append("%s %s: %s" % (method, path, exc))
            continue
        local.append(elapsed)
        local_status[status] = local_status.get(status, 0) + 1
        if pause > 0:
            time.sleep(random.uniform(pause * 0.5, pause * 1.5))
    with lock:
        latencies.extend(local)
        for code, hits in local_status.items():
            statuses[code] = statuses.get(code, 0) + hits
        counter["requests"] += len(local)


def percentile(values, pct):
    if not values:
        return 0.0
    ordered = sorted(values)
    index = min(len(ordered) - 1, int(round((len(ordered) - 1) * pct)))
    return ordered[index]


def main():
    parser = argparse.ArgumentParser(description="Profesör kapasite provasi")
    parser.add_argument("--users", type=int, default=50, help="eszamanli sanal kullanici")
    parser.add_argument("--duration", type=int, default=20, help="saniye")
    parser.add_argument("--port", type=int, default=5198)
    parser.add_argument("--pause", type=float, default=1.0,
                        help="istekler arasi ortalama bekleme (sn); 0 = sinir zorlama")
    parser.add_argument("--keep", action="store_true", help="gecici dizini koru")
    args = parser.parse_args()

    users = max(1, args.users)
    duration = max(5, args.duration)
    port = free_port(args.port)

    temp = tempfile.mkdtemp(prefix="profesor-load-")
    server_proc = None
    try:
        copy_workspace(temp)
        spec = importlib.util.spec_from_file_location(
            "profesor_load_server", os.path.join(temp, "server.py")
        )
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        module.db_init()
        tokens = seed_staff(module, users)

        env = dict(os.environ)
        env["PROFESOR_ADMIN_PASSWORD"] = OWNER_PASSWORD
        env["PROFESOR_NO_LOOPS"] = "1"
        env.pop("PROFESOR_SAM_API_KEY", None)
        log_path = os.path.join(temp, "server.log")
        with open(log_path, "w", encoding="utf-8") as log_file:
            server_proc = subprocess.Popen(
                [sys.executable, "server.py", "--port", str(port), "--host", "127.0.0.1"],
                cwd=temp,
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
        if not wait_ready(port):
            raise RuntimeError("Sunucu baslamadi; gunluk: %s" % log_path)

        lock = threading.Lock()
        latencies = []
        statuses = {}
        errors = []
        counter = {"requests": 0}
        deadline = time.time() + duration
        threads = [
            threading.Thread(
                target=run_user,
                args=(port, tokens[i % len(tokens)], deadline, latencies, statuses,
                      lock, errors, counter, args.pause),
                daemon=True,
            )
            for i in range(users)
        ]
        started = time.time()
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=duration + 30)
        elapsed = max(0.001, time.time() - started)

        total = sum(statuses.values())
        failed = sum(hits for code, hits in statuses.items() if code >= 500)
        client_errors = sum(hits for code, hits in statuses.items() if 400 <= code < 500)
        p50 = percentile(latencies, 0.50)
        p95 = percentile(latencies, 0.95)
        p99 = percentile(latencies, 0.99)
        rate = total / elapsed if total else 0.0

        print()
        print("Profesör kapasite provasi — %d sanal kullanici, %d sn" % (users, duration))
        print("-" * 62)
        print("Istek            : %d" % total)
        print("Hiz              : %.1f istek/sn" % rate)
        print("Gecikme p50/p95  : %.0f ms / %.0f ms" % (p50, p95))
        print("Gecikme p99      : %.0f ms" % p99)
        print("5xx hata         : %d" % failed)
        print("4xx yanit        : %d" % client_errors)
        print("Beklenmeyen hata : %d" % len(errors))
        codes = ", ".join("%d=%d" % (code, hits) for code, hits in sorted(statuses.items()))
        print("Durum kodlari    : %s" % (codes or "-"))

        passed = failed == 0 and not errors and p95 <= 800
        print("-" * 62)
        print("Karar            : %s (esik: p95 <= 800 ms, 5xx = 0)"
              % ("GECTI" if passed else "KALDI"))
        if errors[:3]:
            print("Ornek hata       : %s" % errors[0])
        if statistics.mean(latencies) > 500:
            print("Not              : ortalama gecikme yuksek, tekrar deneyin.")
    finally:
        if server_proc and server_proc.poll() is None:
            server_proc.terminate()
            try:
                server_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server_proc.kill()
        if args.keep:
            print("Gecici dizin    : %s" % temp)
        else:
            shutil.rmtree(temp, ignore_errors=True)


if __name__ == "__main__":
    main()
