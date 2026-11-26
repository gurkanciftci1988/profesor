#!/usr/bin/env python3
"""Profesör demo veri üreticisi.

Kurgusal bir modüler montaj ve kalite kontrol merkezini simüle eder. Üretim
veritabanına dokunmaz; varsayılan olarak ayrı bir seed-demo.db dosyasına yazar.

Kullanım:
    python3 seed_demo.py --db seed-demo.db
    PROFESOR_DB_PATH=seed-demo.db python3 server.py --port 5173

Personel giriş şifresi: profesor123
"""

import argparse
import json
import os
import random
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
DEMO_PASSWORD = "profesor123"
DEMO_VERSION = "2026-11-23.1"
DAY = 86400
RNG = random.Random(20401)


def ts(base, days=0, hours=0, minutes=0):
    return int(base + days * DAY + hours * 3600 + minutes * 60)


STAFF = [
    {
        "id": "st-demo-01",
        "first": "Elif",
        "last": "Şahin",
        "department": "Operasyon",
        "role": "team_lead",
        "username": "elif.sahin",
        "title": "Operasyon Takım Lideri",
        "language": "tr",
    },
    {
        "id": "st-demo-02",
        "first": "Mert",
        "last": "Aydın",
        "department": "Operasyon",
        "role": "staff",
        "username": "mert.aydin",
        "title": "Operasyon Uzmanı",
        "language": "tr",
    },
    {
        "id": "st-demo-03",
        "first": "Zeynep",
        "last": "Kara",
        "department": "Kalite",
        "role": "unit_admin",
        "username": "zeynep.kara",
        "title": "Kalite Birim Yöneticisi",
        "language": "tr",
    },
    {
        "id": "st-demo-04",
        "first": "Burak",
        "last": "Demir",
        "department": "Kalite",
        "role": "staff",
        "username": "burak.demir",
        "title": "Kalite Kontrol Uzmanı",
        "language": "tr",
    },
    {
        "id": "st-demo-05",
        "first": "Ayşe",
        "last": "Yılmaz",
        "department": "Bakım ve Tesis",
        "role": "staff",
        "username": "ayse.yilmaz",
        "title": "Bakım Teknisyeni",
        "language": "tr",
    },
    {
        "id": "st-demo-06",
        "first": "Can",
        "last": "Öztürk",
        "department": "Bakım ve Tesis",
        "role": "team_lead",
        "username": "can.ozturk",
        "title": "Bakım Takım Lideri",
        "language": "tr",
    },
    {
        "id": "st-demo-07",
        "first": "Deniz",
        "last": "Arslan",
        "department": "Süreç Geliştirme",
        "role": "staff",
        "username": "deniz.arslan",
        "title": "Süreç Mühendisi",
        "language": "tr",
    },
    {
        "id": "st-demo-08",
        "first": "Selin",
        "last": "Koç",
        "department": "İş Sağlığı ve Güvenliği",
        "role": "unit_admin",
        "username": "selin.koc",
        "title": "İSG Uzmanı",
        "language": "tr",
    },
    {
        "id": "st-demo-09",
        "first": "Emre",
        "last": "Çelik",
        "department": "Satış",
        "role": "staff",
        "username": "emre.celik",
        "title": "Satış Mühendisi",
        "language": "tr",
    },
    {
        "id": "st-demo-10",
        "first": "Nazlı",
        "last": "Güneş",
        "department": "Depo ve Lojistik",
        "role": "staff",
        "username": "nazli.gunes",
        "title": "Depo Sorumlusu",
        "language": "tr",
    },
]

STAFF_BY_ID = {item["id"]: item for item in STAFF}


def seed_staff(conn, server, now):
    for index, item in enumerate(STAFF):
        scope = ""
        key = ""
        if item["role"] in ("team_lead", "unit_admin"):
            scope = item["department"]
            key = server.unit_scope_key(scope)
        conn.execute(
            "INSERT INTO staff(id, name, first_name, last_name, department, "
            "language, role, status, created_at, registered_at, approved_at, "
            "last_seen, username, unit_scope, unit_scope_key) "
            "VALUES(?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?)",
            (
                item["id"],
                item["first"] + " " + item["last"],
                item["first"],
                item["last"],
                item["department"],
                item["language"],
                item["role"],
                ts(now, -40 + index, 8),
                ts(now, -40 + index, 9),
                ts(now, -39 + index, 9),
                ts(now, -1, 7),
                item["username"],
                scope,
                key,
            ),
        )
        server.set_staff_password(conn, item["id"], DEMO_PASSWORD)


WORK_ORDERS = [
    {
        "id": "wo-demo-1",
        "code": "WO-2026-0141",
        "customer": "Meridian Devices",
        "design": "P2040",
        "rating": "1600 W",
        "voltage": "400 V",
        "quantity": 4,
        "sas": "PRD000000001720",
        "start": -18,
    },
    {
        "id": "wo-demo-2",
        "code": "WO-2026-0142",
        "customer": "Aster Robotics",
        "design": "P2041",
        "rating": "2400 W",
        "voltage": "400 V",
        "quantity": 4,
        "sas": "PRD000000001721",
        "start": -11,
    },
    {
        "id": "wo-demo-3",
        "code": "WO-2026-0143",
        "customer": "Kestrel Automation",
        "design": "P2042",
        "rating": "800 W",
        "voltage": "230 V",
        "quantity": 4,
        "sas": "PRD000000001722",
        "start": -6,
    },
]

SERIAL_START = 300101


def seed_production(conn, server, now):
    serial_seq = SERIAL_START
    unit_index = 0
    for order in WORK_ORDERS:
        conn.execute(
            "INSERT INTO work_orders(id, code, quote_id, design_no, customer, "
            "quantity, rating, voltage, notes, created_by, created_at, updated_at, "
            "is_demo, purchase_order_id, sas_no) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,?,?)",
            (
                order["id"],
                order["code"],
                "",
                order["design"],
                order["customer"],
                order["quantity"],
                order["rating"],
                order["voltage"],
                "Demo üretim emri",
                "sistem",
                ts(now, order["start"], 8),
                ts(now, order["start"], 9),
                "po-demo-" + order["id"],
                order["sas"],
            ),
        )
        conn.execute(
            "INSERT INTO purchase_orders(id, sas_no, quote_id, work_order_id, "
            "customer, order_date, delivery_deadline, status, notes, created_by, "
            "created_at, updated_at) VALUES(?,?,?,?,?,?,?,'active',?,?,?,?)",
            (
                "po-demo-" + order["id"],
                order["sas"],
                "",
                order["id"],
                order["customer"],
                ts(now, order["start"] - 2, 10),
                ts(now, order["start"] + 25, 17),
                "Demo müşteri siparişi",
                "sistem",
                ts(now, order["start"] - 2, 10),
                ts(now, order["start"], 8),
            ),
        )
        for item_no in range(1, order["quantity"] + 1):
            unit_index += 1
            serial = "%s %06d" % (order["design"], serial_seq)
            serial_seq += 1
            conn.execute(
                "INSERT INTO order_items(id, purchase_order_id, item_no, sas_code, "
                "design_no, quantity, notes, status, created_at, updated_at) "
                "VALUES(?,?,?,?,?,1,'','open',?,?)",
                (
                    "oi-demo-%d" % unit_index,
                    "po-demo-" + order["id"],
                    item_no,
                    "%s-%d" % (order["sas"], item_no),
                    order["design"],
                    ts(now, order["start"], 8),
                    ts(now, order["start"], 8),
                ),
            )
            yield_unit(conn, server, now, order, item_no, unit_index, serial)


STATE_PLAN = {
    ("wo-demo-1", 1): ("shipped", 4),
    ("wo-demo-1", 2): ("shipped", 4),
    ("wo-demo-1", 3): ("shipped", 4),
    ("wo-demo-1", 4): ("shipped", 4),
    ("wo-demo-2", 1): ("shipped", 4),
    ("wo-demo-2", 2): ("shipped", 4),
    ("wo-demo-2", 3): ("active", 3),
    ("wo-demo-2", 4): ("quarantine", 3),
    ("wo-demo-3", 1): ("active", 1),
    ("wo-demo-3", 2): ("active", 2),
    ("wo-demo-3", 3): ("quarantine", 2),
    ("wo-demo-3", 4): ("quarantine", 2),
}

QUARANTINE_REASONS = {
    ("wo-demo-2", 4): "Temas direnci üst limit aşımı (0.078 Ω > 0.05 Ω)",
    ("wo-demo-3", 3): "İzolasyon direnci alt limitin altında (42 MΩ < 100 MΩ)",
    ("wo-demo-3", 4): "Kaçak akım üst limit aşımı (6.1 mA > 3.5 mA)",
}

# Birimlerin sorumlu personeli; farklı kişilerin iş listesinde kayıt görünsün.
ASSIGN_PLAN = {
    1: "st-demo-02",
    2: "st-demo-02",
    3: "st-demo-01",
    4: "st-demo-02",
    5: "st-demo-01",
    6: "st-demo-02",
    7: "st-demo-02",
    8: "st-demo-04",
    9: "st-demo-01",
    10: "st-demo-02",
    11: "st-demo-04",
    12: "st-demo-04",
}

ROUTE = (
    ("alt montaj", "Talep", "Operasyon"),
    ("ara_test", "İnceleme", "Kalite"),
    ("montaj", "Uygulama", "Operasyon"),
    ("son_test", "Doğrulama", "Kalite"),
)

STAGE_CENTERS = {
    "design": "engineering",
    "planning": "planning",
    "subassembly": "subassembly",
    "in_process_test": "quality",
    "matching": "assembly",
    "electrical_assembly": "test",
    "pre_confirm": "quality",
    "enclosure_assembly": "assembly",
    "functional_test": "test",
    "curing": "curing",
    "post_curing_test": "test",
    "potting": "potting",
    "cleaning": "cleaning",
    "pressure": "test",
    "laboratory": "quality",
    "finishing": "finishing",
    "shipping": "shipping",
}


def yield_unit(conn, server, now, order, item_no, unit_index, serial):
    state, stage_done = STATE_PLAN[(order["id"], item_no)]
    unit_id = "wou-demo-%d" % unit_index
    start = ts(now, order["start"] + item_no - 1, 8)
    product_id = None
    shipped = state == "shipped"
    quarantined = state == "quarantine"

    cur = conn.execute(
        "INSERT INTO products(profesor_id, design_no, serial_no, subassembly_no, "
        "station, customer, rating, voltage, notes, created_by, created_at, "
        "updated_at, sas_no, status, shipped_at, is_demo, order_item_id) "
        "VALUES('',?,?,'','Montaj Hattı 2',?,?,?,'Demo ürün','sistem',?,?,?,?,?,0,?)",
        (
            order["design"],
            serial,
            order["customer"],
            order["rating"],
            order["voltage"],
            start,
            start + 4 * DAY,
            "%s-%d" % (order["sas"], item_no),
            "shipped" if shipped else "",
            start + 9 * DAY if shipped else 0,
            "oi-demo-%d" % unit_index,
        ),
    )
    product_id = cur.lastrowid
    server.ensure_product_profesor_id(conn, product_id, order["design"])

    pre_status = "confirmed"
    final_status = "confirmed" if shipped else "pending"
    assignee = STAFF_BY_ID[ASSIGN_PLAN.get(unit_index, "st-demo-02")]
    conn.execute(
        "INSERT INTO work_order_units(id, work_order_id, unit_no, serial_no, "
        "product_id, location, pre_status, pre_note, pre_by, pre_at, final_status, "
        "final_note, final_by, final_at, quarantine, quarantine_reason, "
        "quarantine_by, quarantine_at, created_at, updated_at, is_demo, "
        "order_item_id, assigned_staff_id, assigned_name, assigned_at) "
        "VALUES(?,?,?,?,?,'Montaj Hattı 2',?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,?)",
        (
            unit_id,
            order["id"],
            item_no,
            serial,
            product_id,
            pre_status,
            "Hazırlık tamam",
            "st-demo-01",
            start + 7200,
            final_status,
            "Son teyit tamam" if shipped else "",
            "st-demo-03" if shipped else "",
            start + 9 * DAY if shipped else 0,
            1 if quarantined else 0,
            QUARANTINE_REASONS.get((order["id"], item_no), ""),
            "st-demo-03" if quarantined else "",
            start + 6 * DAY if quarantined else 0,
            start,
            start + 6 * DAY,
            "oi-demo-%d" % unit_index,
            assignee["id"],
            assignee["first"] + " " + assignee["last"],
            start + 3600,
        ),
    )

    for seq, (key, label, scope) in enumerate(ROUTE, start=1):
        done = shipped or seq <= (stage_done - 1)
        stage_final = "confirmed" if done else "pending"
        stage_start = start + seq * 9000
        conn.execute(
            "INSERT INTO work_order_unit_stages(id, work_order_id, unit_id, seq, "
            "stage_key, label, unit_scope, pre_status, pre_note, pre_by, pre_at, "
            "final_status, final_note, final_by, final_at, created_at, updated_at) "
            "VALUES(?,?,?,?,?,?,?,'confirmed','',?,?,?,?,?,?,?,?)",
            (
                "wus-demo-%d-%d" % (unit_index, seq),
                order["id"],
                unit_id,
                seq,
                key,
                label,
                scope,
                "st-demo-01",
                stage_start,
                stage_final,
                "Aşama tamam" if done else "",
                "st-demo-03" if done else "",
                stage_start + 5400 if done else 0,
                stage_start,
                stage_start + 5400 if done else 0,
            ),
        )

    gate_state = "passed"
    if quarantined:
        gate_state = "blocked"
    gate_count = 4 if shipped else (2 if quarantined else stage_done)
    gate_stages = ("subassembly", "assembly", "test", "shipping")
    for index, stage in enumerate(gate_stages):
        decided = index < gate_count
        status = gate_state if index == gate_count - 1 else "passed"
        if not decided:
            status = "pending"
        conn.execute(
            "INSERT INTO product_gates(product_id, stage, status, note, actor_id, "
            "actor_name, actor_role, decided_at, created_at) "
            "VALUES(?,?,?,?,?,?,?,?,?)",
            (
                product_id,
                stage,
                status,
                "Demo kapı kararı",
                "st-demo-03",
                "Zeynep Kara",
                "unit_admin",
                start + (index + 1) * DAY if decided else 0,
                start + DAY,
            ),
        )

    shipped_stages = (
        "design",
        "planning",
        "subassembly",
        "in_process_test",
        "electrical_assembly",
        "post_curing_test",
        "pressure",
        "laboratory",
        "shipping",
    )
    stage_list = shipped_stages if shipped else tuple(STAGE_CENTERS)[: 3 + stage_done]
    for offset, stage in enumerate(stage_list):
        conn.execute(
            "INSERT INTO product_stage_events(product_id, unit_id, serial_no, "
            "design_no, stage, event, occurred_at, actor_id, actor_name, "
            "work_center, source, note, is_demo, created_at) "
            "VALUES(?,?,?,?,?,'done',?,?,?,?,'MANUAL','Demo',0,?)",
            (
                product_id,
                unit_id,
                serial,
                order["design"],
                stage,
                start + offset * 3600,
                "st-demo-02",
                "Mert Aydın",
                STAGE_CENTERS.get(stage, "assembly"),
                start + offset * 3600,
            ),
        )
    return None


MEASUREMENTS = {
    "continuity": ("continuity.deviation", "%", 0.0, 3.0, 0.6, 2.4),
    "contact_resistance": ("contact_resistance.value", "Ω", 0.0, 0.05, 0.012, 0.041),
    "insulation": ("insulation.megohm", "MΩ", 100.0, None, 160.0, 460.0),
    "leakage_current": ("leakage_current.ma", "mA", 0.0, 3.5, 0.8, 2.4),
    "dimensional": ("dimensional.deviation", "%", 0.0, 0.5, 0.08, 0.32),
    "temperature_rise": ("temperature_rise.kelvin", "K", 0.0, 40.0, 12.0, 31.0),
}

FAILURES = {
    ("wo-demo-2", 4): ("contact_resistance", 0.078),
    ("wo-demo-3", 3): ("insulation", 42.0),
    ("wo-demo-3", 4): ("leakage_current", 6.1),
}


def seed_measurements(conn, server, now, nc_ids):
    rows = conn.execute(
        "SELECT p.id, p.design_no, p.serial_no, wu.work_order_id, wu.unit_no, "
        "wu.created_at FROM products p JOIN work_order_units wu "
        "ON wu.product_id = p.id ORDER BY p.id"
    ).fetchall()
    failing = {}
    for row in rows:
        key = (row["work_order_id"], row["unit_no"])
        tests = ["continuity", "contact_resistance", "insulation", "leakage_current"]
        if row["serial_no"].startswith(("P2041", "P2042")):
            tests += ["dimensional", "temperature_rise"]
        for index, test_type in enumerate(tests):
            param, unit, low, high, vmin, vmax = MEASUREMENTS[test_type]
            value = round(RNG.uniform(vmin, vmax), 4)
            status = "pass"
            nc_id = 0
            if key in FAILURES and FAILURES[key][0] == test_type:
                value = FAILURES[key][1]
                status = "fail"
                nc_id = nc_ids.get(key, 0)
                failing[key] = test_type
            conn.execute(
                "INSERT INTO test_measurements(product_id, design_no, serial_no, "
                "test_type, param_key, value, unit, spec_min, spec_max, status, "
                "measured_at, measured_by, note, nc_id, actor_id, actor_name, "
                "created_at, is_demo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)",
                (
                    row["id"],
                    row["design_no"],
                    row["serial_no"],
                    test_type,
                    param,
                    value,
                    unit,
                    low,
                    high,
                    status,
                    ts(row["created_at"], 2, 4 + index),
                    "Burak Demir",
                    "Demo ölçüm",
                    nc_id,
                    "st-demo-04",
                    "Burak Demir",
                    ts(row["created_at"], 2, 4 + index),
                ),
            )
    return failing


NONCONFORMITIES = [
    {
        "key": ("wo-demo-2", 4),
        "category": "test",
        "title": "Konnektör montajında temas direnci sapması",
        "description": "Son testte X2 konnektör hattında temas direnci üst limitin üzerinde ölçüldü; birim karantinaya alındı.",
        "serial": "P2041 300108",
        "design": "P2041",
        "test_type": "contact_resistance",
        "root": "process",
        "rpn": (7, 6, 4),
        "status": "review",
        "suggested": "Krimp aleti kalibrasyonunu ve konnektör oturma kuvvetini doğrulayın.",
    },
    {
        "key": ("wo-demo-3", 3),
        "category": "test",
        "title": "İzolasyon direnci düşük ölçüldü",
        "description": "Yalıtım direnci 42 MΩ ile alt limitin altında kaldı; birim karantinaya alındı.",
        "serial": "P2042 300111",
        "design": "P2042",
        "test_type": "insulation",
        "root": "process",
        "rpn": (7, 5, 4),
        "status": "open",
        "suggested": "Kablo demeti bükülme yarıçapı ve yalıtım sıyırma boyu gözden geçirilmeli.",
    },
    {
        "key": ("wo-demo-3", 4),
        "category": "test",
        "title": "Kaçak akım üst limit aşımı",
        "description": "Kaçak akım 6.1 mA ölçüldü; üst limit 3.5 mA. Birim karantinada.",
        "serial": "P2042 300112",
        "design": "P2042",
        "test_type": "leakage_current",
        "root": "process",
        "rpn": (8, 4, 3),
        "status": "open",
        "suggested": "Topraklama bağlantı noktaları ve filtre kartı montajı kontrol edilmeli.",
    },
    {
        "key": None,
        "category": "subassembly",
        "title": "Kontrol kartında lehim çatlağı",
        "description": "Alt montaj görsel incelemesinde C14 kondansatör ayağında lehim çatlağı görüldü.",
        "serial": "P2042 300112",
        "design": "P2042",
        "test_type": "visual",
        "root": "labor",
        "rpn": (6, 5, 4),
        "status": "review",
        "suggested": "Lehim profili ve operatör mikroskop kontrolü yeniden eğitilmeli.",
    },
    {
        "key": None,
        "category": "material",
        "title": "Tedarikçi lotunda etiketleme hatası",
        "description": "Nova Components lotunda parça etiketleri ters çevrilmiş; stok girişi durduruldu.",
        "serial": "",
        "design": "",
        "test_type": "visual",
        "root": "supplier",
        "rpn": (4, 4, 3),
        "status": "open",
        "suggested": "Tedarikçiye düzeltici faaliyet açılmalı.",
        "supplier": "Nova Components",
        "lot": "NC-8842",
    },
    {
        "key": None,
        "category": "material",
        "title": "Konnektör yüzey kirlenmesi",
        "description": "Gelen kalite kontrolünde konnektör pinlerinde yağ kalıntısı tespit edildi.",
        "serial": "",
        "design": "",
        "test_type": "visual",
        "root": "supplier",
        "rpn": (5, 4, 3),
        "status": "open",
        "suggested": "Tedarikçi ambalaj ve temizlik standardı doğrulanmalı.",
        "supplier": "Nova Components",
        "lot": "NC-8851",
    },
    {
        "key": None,
        "category": "material",
        "title": "Ambalaj içi nem",
        "description": "Kart lotu ambalajında nem emici poşet eksik; nem göstergesi sınırda.",
        "serial": "",
        "design": "",
        "test_type": "visual",
        "root": "supplier",
        "rpn": (3, 4, 3),
        "status": "open",
        "suggested": "Sevkiyat ambalaj şartı tedarikçi sözleşmesine eklenmeli.",
        "supplier": "Nova Components",
        "lot": "NC-8863",
    },
]


def seed_quality(conn, server, now):
    nc_ids = {}
    supplier_id = server.ensure_supplier(conn, "Nova Components", now)
    for index, item in enumerate(NONCONFORMITIES):
        created = ts(now, -8 + index, 10)
        s, o, d = item["rpn"]
        rpn = s * o * d
        cur = conn.execute(
            "INSERT INTO nonconformities(staff_id, staff_name, department, category, "
            "title, description, photo, supplier, lot, work_ref, process_ref, "
            "owner_id, owner_name, due_at, closed_at, escalated_at, status, "
            "created_at, assigned_at, root_cause, action_type, action_note, "
            "ref_no, design_no, serial_no, test_type, technical_detail, "
            "suggested_action, rpn_s, rpn_o, rpn_d, rpn, rpn_at, supplier_id, "
            "is_demo) VALUES(?,?,?,?,?,?,'',?,?,'','',?,?,?,0,0,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)",
            (
                "st-demo-04",
                "Burak Demir",
                "Kalite",
                item["category"],
                item["title"],
                item["description"],
                item.get("supplier", ""),
                item.get("lot", ""),
                "st-demo-03",
                "Zeynep Kara",
                ts(now, 8, 17),
                item["status"],
                created,
                created + 3600,
                item["root"],
                "training" if item["root"] == "labor" else "other",
                "",
                "UGN-2026-%04d" % (31 + index),
                item["design"],
                item["serial"],
                item["test_type"],
                "%s testi · %s" % (item["test_type"], item["title"]),
                item["suggested"],
                s,
                o,
                d,
                rpn,
                created,
                supplier_id if item.get("supplier") else 0,
            ),
        )
        nc_id = cur.lastrowid
        if item["key"]:
            nc_ids[item["key"]] = nc_id
        server.record_incident_memory(
            conn,
            nc_id,
            "UGN-2026-%04d" % (31 + index),
            item["title"],
            item["category"],
            item["root"],
            item["test_type"],
            created,
        )
    # Aynı desenin tekrarını gösteren geçmiş kayıtlar (seri bağlantısı yok).
    for repeat in range(3):
        created = ts(now, -2 + repeat, 9)
        s, o, d = 5, 4, 4
        cur = conn.execute(
            "INSERT INTO nonconformities(staff_id, staff_name, department, category, "
            "title, description, work_ref, owner_id, owner_name, due_at, status, "
            "created_at, root_cause, ref_no, test_type, rpn_s, rpn_o, rpn_d, rpn, "
            "rpn_at, is_demo) VALUES(?,?,?,?,?,?,'',?,?,?,?,?,?,?,?,?,?,?,?,?,0)",
            (
                "st-demo-04",
                "Burak Demir",
                "Kalite",
                "test",
                "Temas direnci tekrar sapması #%d" % (repeat + 1),
                "Benzer temas direnci sapması tekrarlandı; desen izleme kaydı.",
                "st-demo-03",
                "Zeynep Kara",
                ts(now, 12, 17),
                "open",
                created,
                "process",
                "UGN-2026-%04d" % (41 + repeat),
                "contact_resistance",
                s,
                o,
                d,
                s * o * d,
                created,
            ),
        )
        server.record_incident_memory(
            conn,
            cur.lastrowid,
            "UGN-2026-%04d" % (41 + repeat),
            "Temas direnci tekrar sapması #%d" % (repeat + 1),
            "test",
            "process",
            "contact_resistance",
            created,
        )
    return nc_ids


IDEAS = [
    ("Hat dengeleme ile montaj beklemesini azaltma", "Hat 2'de istasyon yüklerini yeniden dengeleyerek ara stok beklemesini düşürmek.", "done"),
    ("Konnektör oturma kontrolü için poka-yoke fikstür", "Krimp sonrası konnektör oturmasını mekanik olarak doğrulayan fikstür.", "planned"),
    ("Test istasyonunda tek tuşla ölçüm başlatma", "Operatörün ölçüm kataloğunu tek ekrandan başlatması.", "review"),
    ("Kablo demeti renk kodlarının standartlaştırılması", "Karışıklığı azaltmak için renk kodlarının tek şemada toplanması.", "done"),
    ("5S: montaj masalarında gölge panosu", "El aletleri için gölge panosu ve yerinde düzen.", "planned"),
    ("Kalite kapısında otomatik fotoğraf arşivi", "Kapı kararı verilirken ürün fotoğrafının arşive eklenmesi.", "review"),
    ("ESD koridorunda günlük topraklama testi", "Topraklama bileklik testinin dijital kayda bağlanması.", "new"),
    ("Bakım için titreşim ölçüm rotası", "Kritik motorlarda aylık titreşim ölçüm rotası.", "planned"),
    ("Etiket yazıcılarında hata önleyici şablon", "Yanlış etiket basımını engelleyen şablon kilidi.", "new"),
    ("Vardiya devir formunun dijitalleşmesi", "Kağıt devir formu yerine uygulama içi kontrol listesi.", "done"),
    ("Depoda FIFO için raf etiketleri", "Raf etiketlerinde giriş tarihi ve lot görünürlüğü.", "review"),
    ("Ölçüm cihazları için tek bakışta kalibrasyon durumu", "Cihaz seçiminde kalibrasyon durumunu renkle gösterme.", "planned"),
    ("Ramak kala bildirimlerinde QR ile konum", "Bildirim formunda konum QR okutma.", "new"),
    ("Hurda kutusunda ayrıştırma rehberi", "Hurda ve yeniden işleme kutuları için görsel rehber.", "review"),
    ("Montaj hattında ergonomik yükseklik ayarı", "Operatör boyuna göre masa yüksekliği ayarı.", "new"),
]


def seed_ideas(conn, now):
    reporters = ["st-demo-02", "st-demo-04", "st-demo-05", "st-demo-07", "st-demo-10"]
    for index, (title, body, status) in enumerate(IDEAS, start=1):
        reporter = STAFF_BY_ID[reporters[index % len(reporters)]]
        conn.execute(
            "INSERT INTO ideas(staff_id, staff_name, department, title, body, "
            "status, admin_note, created_at, ref_no) VALUES(?,?,?,?,?,?,?,?,?)",
            (
                reporter["id"],
                reporter["first"] + " " + reporter["last"],
                reporter["department"],
                title,
                body,
                status,
                "Ön değerlendirme tamam" if status in ("planned", "done") else "",
                ts(now, -20 + index, 9, 15),
                "FKR-2026-%04d" % index,
            ),
        )


NEAR_MISSES = [
    ("Kaygan zemin nedeniyle düşme tehlikesi", "Hat 1 girişinde yağ sızıntısı zeminde kayma riski oluşturdu.", "Montaj Hattı 1 girişi", "slip", "unsafe_condition", "mechanical", "firstAid", 3, 4, 0, "Zemin temizlendi, yağ emici paspas yerleştirildi.", "closed"),
    ("Panel kapağı açıkken çalışma", "Enerji verilmiş panonun kapağı açık bırakılmış.", "Test İstasyonu 3", "electric", "unsafe_act", "electrical", "medical", 4, 4, 0, "Pano kilitlendi; LOTO prosedürü hatırlatıldı.", "closed"),
    ("Forklift ile yaya yolu kesişmesi", "Depo koridorunda forklift yaya yoluna taşta.", "Depo koridoru B", "traffic", "near_miss", "mechanical", "medical", 3, 5, 0, "Koridor çizgileri yenilendi, yaya yolu ayrıldı.", "open"),
    ("Yüksek raf üzerinde dengesiz kutu", "Raf üst katında kutu kenardan taşmış durumda.", "Depo raf C-4", "fall", "unsafe_condition", "mechanical", "property", 3, 3, 0, "Raf düzeni kontrol edildi; kutu sabitlendi.", "open"),
    ("Lehim dumanına kısa süreli maruz kalma", "Havalandırma filtresi tıkalı olduğu için duman birikti.", "Lehim İstasyonu 2", "chemical", "near_miss", "chemical", "firstAid", 2, 4, 1, "Filtre değiştirildi, havalandırma bakım planına eklendi.", "closed"),
    ("Pres makinesinde el sıkışma riski", "Çift el kumandası testinde bir buton geç yanıt verdi.", "Pres İstasyonu 1", "machine", "near_miss", "mechanical", "lostTime", 4, 5, 0, "Buton değiştirildi, makine bakım kaydı açıldı.", "open"),
    ("Ağır kasa taşımada bel zorlanması", "İki kişi yerine tek kişi kasa taşımaya çalıştı.", "Sevkiyat alanı", "ergonomic", "unsafe_act", "mechanical", "firstAid", 2, 3, 0, "Taşıma arabası kullanımı hatırlatıldı.", "open"),
    ("Kablo demetinde açık uç", "Montaj sonrası açık uçlu kablo enerji altında kaldı.", "Montaj Hattı 2", "electric", "unsafe_condition", "electrical", "medical", 4, 3, 0, "Uçlar izole edildi; kontrol listesine madde eklendi.", "closed"),
    ("Yangın söndürücü önünün kapanması", "Söndürücü önüne palet bırakılmış.", "Atölye çıkışı", "fire", "unsafe_condition", "thermal", "property", 3, 3, 1, "Palet kaldırıldı; zemin işaretlemesi yapıldı.", "closed"),
    ("Merdiven üzerinde uygunsuz çalışma", "Yüksekte çalışma merdiveni kilitlenmemiş.", "Bakım atölyesi", "fall", "unsafe_act", "mechanical", "lostTime", 3, 4, 0, "Merdiven kilidi kontrol edildi; eğitim planlandı.", "open"),
]


def seed_near_misses(conn, server, now):
    reporters = ["st-demo-02", "st-demo-05", "st-demo-10", "st-demo-04", "st-demo-01"]
    for index, item in enumerate(NEAR_MISSES, start=1):
        (
            title,
            description,
            location,
            hazard,
            event_type,
            energy,
            consequence,
            severity,
            likelihood,
            anonymous,
            action,
            status,
        ) = item
        reporter = STAFF_BY_ID[reporters[index % len(reporters)]]
        score = severity * likelihood
        created = ts(now, -15 + index, 8, 30)
        conn.execute(
            "INSERT INTO near_misses(staff_id, staff_name, department, title, "
            "description, location, hazard, anonymous, owner_id, owner_name, "
            "due_at, closed_at, escalated_at, status, created_at, assigned_at, "
            "risk_level, risk_note, corrective_action, action_due, action_at, "
            "event_type, event_at, area, activity, energy, equipment, "
            "persons_at_risk, consequence, severity, likelihood, risk_score, "
            "risk_band, immediate_action, witnesses, ppe, suggestion, "
            "risk_source, ref_no) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                None if anonymous else reporter["id"],
                "Anonim" if anonymous else reporter["first"] + " " + reporter["last"],
                reporter["department"],
                title,
                description,
                location,
                hazard,
                anonymous,
                "st-demo-08",
                "Selin Koç",
                ts(now, 12, 17) if status == "open" else 0,
                created + 2 * DAY if status == "closed" else 0,
                0,
                status,
                created,
                created + 3600,
                server.rmk_risk_band(score),
                "Otomatik risk değerlendirmesi",
                action,
                ts(now, 10, 17),
                created + 2 * DAY if status == "closed" else 0,
                event_type,
                created - 1800,
                location,
                "Montaj ve test",
                energy,
                "Hat ekipmanı",
                2,
                consequence,
                severity,
                likelihood,
                score,
                server.rmk_risk_band(score),
                "Alan güvenli hale getirildi.",
                "1 tanık",
                "Eldiven, koruyucu gözlük",
                "Kontrol listesine yeni madde eklenmesi önerildi.",
                "auto",
                "RMK-2026-%04d" % index,
            ),
        )


QUESTIONS = [
    ("Konnektör temas direnci ölçümünde hangi limitler geçerli?", "measurement", "contact_resistance", "Ölçüm Limitleri", "quality"),
    ("Kalibrasyonu gecikmiş cihazla ölçüm yapılabilir mi?", "calibration", "calibration-rules", "Kalibrasyon Kuralları", "quality"),
    ("İzolasyon direnci testinde ortam nemi sonucu etkiler mi?", "measurement", "insulation", "İzolasyon Testi", "quality"),
    ("Ramak kala bildirimi anonim yapılabilir mi?", "ohs", "near-miss-anonymity", "Ramak Kala Prosedürü", "ohs"),
    ("Lehim dumanı için hangi kişisel koruyucu ekipman gerekir?", "ohs", "solder-fume", "Lehim Güvenliği", "ohs"),
    ("Son teyit öncesi hangi kapılar tamamlanmalı?", "procedure", "final-confirm", "Son Teyit Kapısı", "process"),
    ("Hurda ve yeniden işleme kararı kimin yetkisinde?", "procedure", "disposition", "Bertaraf Prosedürü", "process"),
    ("Ölçüm cihazı kalibrasyonu ne sıklıkla yapılır?", "calibration", "calibration-rules", "Kalibrasyon Kuralları", "quality"),
    ("Konnektör takma kuvveti neden ölçülüyor?", "measurement", "connector-force", "Montaj Parametreleri", "process"),
    ("Yeni operatörün mikro eğitimi nasıl atanır?", "training", "micro-training", "Yetkinlik ve Eğitim", "training"),
    ("Tedarikçi lotunda etiket hatası görülürse ne yapılmalı?", "procedure", "supplier-lot", "Gelen Kalite Kontrol", "quality"),
    ("Vardiya devrinde hangi bilgiler paylaşılır?", "procedure", "shift-handover", "Vardiya Devir Prosedürü", "process"),
    ("Kaçak akım ölçümünde topraklama nasıl doğrulanır?", "measurement", "leakage-current", "Kaçak Akım Testi", "quality"),
    ("Montaj hattında hata tekrarı nasıl izlenir?", "procedure", "pattern-monitoring", "Kurumsal Hafıza", "quality"),
    ("Fikstür tasarımı için hangi onaylar gerekiyor?", "procedure", "fixture-approval", "Fikstür Yönetimi", "process"),
    ("Test istasyonu bakımı hangi aralıkla yapılmalı?", "maintenance", "", "", ""),
    ("ESD bileklik testi başarısız olursa ne yapılır?", "ohs", "", "", ""),
]


def seed_questions(conn, now):
    staff_ids = [item["id"] for item in STAFF]
    for index, (text, intent, topic, topic_title, category) in enumerate(QUESTIONS):
        reporter = STAFF_BY_ID[staff_ids[index % len(staff_ids)]]
        no_match = 1 if not topic else 0
        conn.execute(
            "INSERT INTO questions(staff_id, staff_name, department, text, mode, "
            "intent, topic_id, topic_title, category, score, no_match, origin, "
            "created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                reporter["id"],
                reporter["first"] + " " + reporter["last"],
                reporter["department"],
                text,
                "chat",
                intent,
                topic,
                topic_title,
                category,
                0.82 if not no_match else 0.0,
                no_match,
                "chat",
                ts(now, -12 + index // 2, 9 + index % 6, 20),
            ),
        )


TRAINING_QUESTIONS = [
    ("Ölçüm cihazı kalibrasyonu kim tarafından onaylanır?", ["Kalite birimi", "Üretim operatörü", "Satın alma", "Müşteri"], 0),
    ("Kalibrasyonu gecikmiş cihazla ölçüm yapılırsa ne olur?", ["Sonuç geçersiz sayılır", "Sonuç geçerlidir", "Sadece imza gerekir", "Fark etmez"], 0),
    ("Temas direnci ölçümü hangi amaçla yapılır?", ["Bağlantı kalitesini doğrulamak", "Renk kontrolü", "Etiket basmak", "Ambalajlamak"], 0),
    ("Ölçüm öncesi ilk kontrol nedir?", ["Cihaz kalibrasyonu ve limitler", "Vardiya sayımı", "Etiket yazdırma", "Depo sayımı"], 0),
    ("İzolasyon direnci düşükse hangi aksiyon alınır?", ["Birim karantinaya alınır", "Sevk edilir", "Etiket değiştirilir", "Görmezden gelinir"], 0),
    ("Kaçak akım limiti nereden okunur?", ["Ürün şartnamesinden", "Operatör defterinden", "Ambalajdan", "Tahminle"], 0),
    ("Ölçüm sonucu limite eşitse durum nedir?", ["Kabul", "Ret", "Tekrar üretim", "Hurda"], 0),
    ("Ölçüm kaydı neden zorunludur?", ["İzlenebilirlik için", "Kağıt israfı için", "Vardiya için", "Gerekli değildir"], 0),
    ("Kalibrasyon etiketi hangi bilgiyi taşır?", ["Geçerlilik tarihi", "Operatör adı", "Müşteri adı", "Sipariş no"], 0),
    ("Ölçüm belirsizliği neyi ifade eder?", ["Sonucun güven aralığını", "Ürün fiyatını", "Teslim tarihini", "Vardiya süresini"], 0),
    ("Ramak kala bildirimi ne zamandır yapılmalı?", ["Olay sonrası hemen", "Ay sonunda", "Yıl sonunda", "Gerekmez"], 0),
    ("Anonim ramak kala bildirimi mümkün müdür?", ["Evet", "Hayır", "Sadece yöneticiye", "Sadece İSG'ye"], 0),
    ("Ramak kala bildirimini kim değerlendirir?", ["İSG birimi", "Satış", "Depo", "Müşteri"], 0),
    ("Düzeltici aksiyonun tamamlandığını kim doğrular?", ["İSG ve ilgili birim", "Sadece operatör", "Sadece müşteri", "Kimse"], 0),
    ("Acil durumda ilk adım nedir?", ["Alanı güvenli hale getirmek", "Fotoğraf çekmek", "Form doldurmak", "Toplantı yapmak"], 0),
    ("Kişisel koruyucu ekipman ne zaman kullanılır?", ["Risk değerlendirmesi gerektirdiğinde", "Sadece denetimde", "Sadece gece vardiyasında", "Hiçbir zaman"], 0),
    ("Lehim dumanına maruziyet nasıl azaltılır?", ["Havalandırma ve filtre bakımıyla", "Daha hızlı lehimle", "Pencereyi kapat", "Maske takmadan"], 0),
    ("Kimyasal madde dökülmesinde ne yapılır?", ["Dökülme kitiyle müdahale", "Suyla yıka", "Üzerine bas", "Görmezden gel"], 0),
    ("Ramak kala kaydı hangi bilgiyi içerir?", ["Olay, yer ve risk", "Sadece tarih", "Sadece ad", "Hiçbiri"], 0),
    ("Tekrarlayan risklerde hangi kayıt kullanılır?", ["Kurumsal hafıza deseni", "Satış teklifi", "İhale kaydı", "Bordro"], 0),
]


def seed_training(conn, server, now):
    modules = [
        ("tm-demo-measure", "Ölçüm Hatası ve Kalibrasyon"),
        ("tm-demo-ohs", "Ramak Kala Bildirimi"),
    ]
    for module_id, title in modules:
        conn.execute(
            "INSERT INTO training_modules(id, series_id, title, version, "
            "min_seconds, published_at, created_at) VALUES(?,?,?,1,60,?,?)",
            (module_id, module_id, title, server.iso_now(now - 10 * DAY), server.iso_now(now - 10 * DAY)),
        )
        conn.execute(
            "INSERT INTO training_blocks(id, module_id, position, type, heading, body, meta) "
            "VALUES(?,?,1,'text',?,?,NULL)",
            (
                module_id + "-b1",
                module_id,
                "Neden önemli?",
                "Ölçüm ve bildirim süreçlerinde küçük hatalar izlenebilirliği bozar. "
                "Bu modül, sahadaki doğru uygulamayı adım adım açıklar.",
            ),
        )
        conn.execute(
            "INSERT INTO training_blocks(id, module_id, position, type, heading, body, meta) "
            "VALUES(?,?,2,'text',?,?,NULL)",
            (
                module_id + "-b2",
                module_id,
                "Sahada uygulama",
                "Cihaz kalibrasyonu, limit kontrolü, kayıt ve karantina adımlarını "
                "sırasıyla uygulayın. Şüphe halinde birim sorumlusuna başvurun.",
            ),
        )
        for q_index, (question, options, correct) in enumerate(
            TRAINING_QUESTIONS, start=1
        ):
            conn.execute(
                "INSERT INTO training_questions(id, module_id, question, options, "
                "correct_index, explanation) VALUES(?,?,?,?,?,?)",
                (
                    "%s-q%d" % (module_id, q_index),
                    module_id,
                    question,
                    json.dumps(options, ensure_ascii=False),
                    correct,
                    "Doğru seçenek prosedürle uyumludur.",
                ),
            )
    assignments = [
        ("tm-demo-measure", "st-demo-04", "Ölçüm hatası ve kalibrasyon"),
        ("tm-demo-measure", "st-demo-02", "Ölçüm hatası ve kalibrasyon"),
        ("tm-demo-ohs", "st-demo-10", "Ramak kala bildirimi"),
    ]
    for index, (module_id, staff_id, title) in enumerate(assignments, start=1):
        cur = conn.execute(
            "INSERT INTO trainings(title, description, module_id, module_uid, "
            "department, staff_id, due_at, created_by, created_at, active) "
            "VALUES(?,?,0,?,?,?,?,'sistem',?,1)",
            (
                title,
                "Demo mikro eğitim ataması",
                module_id,
                STAFF_BY_ID[staff_id]["department"],
                staff_id,
                ts(now, 14, 17),
                ts(now, -3, 9),
            ),
        )
        conn.execute(
            "INSERT INTO training_assignments(id, training_id, module_id, "
            "module_version, user_id, status, opened_at, last_failed_at, "
            "completed_at) VALUES(?,?,?,1,?,'assigned',NULL,NULL,NULL)",
            ("ta-demo-%d" % index, cur.lastrowid, module_id, staff_id),
        )


SOPS = [
    (
        "sop-demo-1",
        "kalite",
        "Kalite",
        "KLY-004",
        "Ölçüm ve Kalibrasyon Prosedürü",
        "Ölçüm cihazlarının kalibrasyonu, limit kontrolü ve ölçüm kaydı.",
        [
            {"title": "Hazırlık", "text": "Cihazın kalibrasyon etiketi ve geçerlilik tarihi kontrol edilir."},
            {"title": "Limitler", "text": "Ürün şartnamesindeki alt ve üst limitler ölçüm ekranına girilir."},
            {"title": "Ölçüm", "text": "Ölçüm yapılır ve sonuç otomatik olarak uygunsuzluk kontrolünden geçirilir."},
            {"title": "Sapma", "text": "Limit dışı sonuçta birim karantinaya alınır ve uygunsuzluk açılır."},
        ],
    ),
    (
        "sop-demo-2",
        "operasyon",
        "Operasyon",
        "URT-012",
        "Konnektör Montaj Prosedürü",
        "Konnektör hazırlığı, krimp ve oturma kontrolü.",
        [
            {"title": "Hazırlık", "text": "Doğru konnektör ve kablo kesiti eşleştirilir."},
            {"title": "Krimp", "text": "Krimp aleti kalibrasyonu kontrol edilir ve bağlantı yapılır."},
            {"title": "Kontrol", "text": "Oturma kuvveti ve görsel kontrol yapılır."},
            {"title": "Kayıt", "text": "Montaj kaydı ve seri numarası sisteme işlenir."},
        ],
    ),
    (
        "sop-demo-3",
        "is sagligi ve guvenligi",
        "İş Sağlığı ve Güvenliği",
        "ISG-007",
        "Ramak Kala Bildirim Prosedürü",
        "Ramak kala olaylarının bildirimi, değerlendirilmesi ve kapatılması.",
        [
            {"title": "Bildirim", "text": "Olay sonrası form doldurulur; istenirse anonim bildirim seçilir."},
            {"title": "Değerlendirme", "text": "İSG birimi risk puanını doğrular ve aksiyon atar."},
            {"title": "Aksiyon", "text": "Düzeltici aksiyon sorumluya ve tarihe bağlanır."},
            {"title": "Kapanış", "text": "Etkinlik doğrulanır ve bildirim kapatılır."},
        ],
    ),
]


def seed_sops(conn, now):
    for index, (sid, unit_key, unit_label, code, title, summary, steps) in enumerate(SOPS):
        conn.execute(
            "INSERT INTO sops(id, unit_key, unit_label, code, title, revision, "
            "summary, steps, notes, tags, status, effective_at, created_by, "
            "updated_by, created_at, updated_at) "
            "VALUES(?,?,?,?,?,'01',?,?,'','kalite,üretim,İSG','published',?,?,?,?,?)",
            (
                sid,
                unit_key,
                unit_label,
                code,
                title,
                summary,
                json.dumps(steps, ensure_ascii=False),
                ts(now, -30 + index, 9),
                "sistem",
                "sistem",
                ts(now, -30 + index, 9),
                ts(now, -5 + index, 9),
            ),
        )


def seed_capa(conn, now, nc_id):
    cur = conn.execute(
        "INSERT INTO capa_reports(ref_no, nc_id, status, champion, leader, team, "
        "target_at, started_at, method, verify_due, created_by, created_at, "
        "updated_at, is_demo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0)",
        (
            "8D-2026-0031",
            nc_id,
            "active",
            "Zeynep Kara",
            "Deniz Arslan",
            "Burak Demir, Elif Şahin, Ayşe Yılmaz",
            ts(now, 7, 17),
            ts(now, -4, 9),
            "five_why",
            ts(now, 21, 17),
            "sistem",
            ts(now, -4, 9),
            ts(now, -1, 9),
        ),
    )
    capa_id = cur.lastrowid
    steps = [
        ("Takım oluşturuldu ve problem tanımlandı.", "Zeynep Kara", -3),
        ("Mevcut durum ve ölçüm verileri toplandı.", "Burak Demir", -2),
        ("Kök neden analizi (5 Neden) tamamlandı.", "Deniz Arslan", -1),
        ("Geçici düzeltici aksiyon uygulandı.", "Elif Şahin", 0),
        ("Kalıcı aksiyon: krimp aleti bakım planı güncellenecek.", "Ayşe Yılmaz", 3),
        ("Aksiyon uygulaması ve eğitim planlanacak.", "Zeynep Kara", 5),
        ("Etkinlik doğrulaması yapılacak.", "Burak Demir", 6),
        ("Kapanış ve kurumsal hafıza kaydı.", "Zeynep Kara", 7),
    ]
    for index, (text, owner, due_offset) in enumerate(steps, start=1):
        conn.execute(
            "INSERT INTO capa_steps(capa_id, step, text, owner, due_at, done_at, "
            "updated_at) VALUES(?,?,?,?,?,?,?)",
            (
                capa_id,
                index,
                text,
                owner,
                ts(now, due_offset, 17),
                ts(now, -4 + index, 16) if index <= 4 else 0,
                ts(now, -1, 9),
            ),
        )


def seed_fmea(conn, now):
    cur = conn.execute(
        "INSERT INTO fmea_studies(ref_no, title, process, department, revision, "
        "status, owner_id, owner_name, note, approved_by_id, approved_by_name, "
        "approved_at, created_by, created_at, updated_at) "
        "VALUES(?,'Montaj hattı süreç FMEA',?,? ,2,'active',?,?,?,?,?,?,?,?,?)",
        (
            "FMEA-2026-0012",
            "Montaj ve test",
            "Kalite",
            "st-demo-03",
            "Zeynep Kara",
            "Konnektör ve izolasyon risklerine odaklı demo çalışma.",
            "st-demo-01",
            "Elif Şahin",
            ts(now, -3, 10),
            "sistem",
            ts(now, -10, 9),
            ts(now, -3, 10),
        ),
    )
    study_id = cur.lastrowid
    rows = [
        (1, "Konnektör krimp", "Temas direnci yüksek", "Testte ret", "Krimp yüksekliği sapması", 7, 5, 4),
        (2, "Kablo hazırlama", "İzolasyon hasarı", "İzolasyon direnci düşük", "Sıyırma bıçağı ayarı", 7, 4, 3),
        (3, "Kart montajı", "Lehim çatlağı", "İşlev kaybı", "Lehim profili", 6, 4, 4),
        (4, "Son test", "Kaçak akım yüksek", "Sevkiyat gecikmesi", "Topraklama bağlantısı", 8, 3, 3),
    ]
    for step_no, step, mode, effect, cause, s, o, d in rows:
        conn.execute(
            "INSERT INTO fmea_rows(study_id, step_no, process_step, failure_mode, "
            "effect, cause, severity, occurrence, detection, rpn, existing_control, "
            "recommended_action, action_owner_id, action_owner_name, action_due, "
            "action_status, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                study_id,
                step_no,
                step,
                mode,
                effect,
                cause,
                s,
                o,
                d,
                s * o * d,
                "Görsel kontrol ve ölçüm",
                "Poka-yoke ve bakım planı",
                "st-demo-07",
                "Deniz Arslan",
                ts(now, 14, 17),
                "in_progress" if step_no <= 2 else "open",
                ts(now, -2, 9),
            ),
        )


TENDERS = [
    {
        "source": "ted",
        "label": "TED · Avrupa Birliği",
        "kind": "ted",
        "ref": "TED-2026-88412",
        "title": "Modüler montaj hattı ekipman temini",
        "buyer": "Nordwerk Industrie GmbH",
        "country": "DE",
        "class": "30000000-9",
        "summary": "Uygunluk analizi: yüksek. Montaj hattı ve kontrol panosu kapsamı ürün ailemizle örtüşüyor; teslim süresi 12 hafta.",
        "amount": "480.000 EUR",
        "amount_value": 480000.0,
        "currency": "EUR",
        "status": "new",
    },
    {
        "source": "ekapb",
        "label": "EKAP Bülten",
        "kind": "ekapb",
        "ref": "EKAP-2026-11203",
        "title": "Kontrol panosu ve kablo demeti alımı",
        "buyer": "Marmara Enerji Donanım A.Ş.",
        "country": "TR",
        "class": "31200000-8",
        "summary": "Uygunluk analizi: yüksek. 400 adet kontrol panosu; IP54 ve montajlı teslim şartı var.",
        "amount": "3.250.000 TRY",
        "amount_value": 3250000.0,
        "currency": "TRY",
        "status": "lead",
    },
    {
        "source": "ekapb",
        "label": "EKAP Bülten",
        "kind": "ekapb",
        "ref": "EKAP-2026-11248",
        "title": "Elektronik kart montaj hizmeti alımı",
        "buyer": "Anadolu Savunma Teknolojileri A.Ş.",
        "country": "TR",
        "class": "31700000-1",
        "summary": "Uygunluk analizi: orta. SMD hat kapasitesi yeterli; güvenlik soruşturması şartı ek kaynak gerektiriyor.",
        "amount": "1.800.000 TRY",
        "amount_value": 1800000.0,
        "currency": "TRY",
        "status": "new",
    },
    {
        "source": "pro", 
        "label": "Prozorro · Ukrayna",
        "kind": "prozorro",
        "ref": "UA-2026-09-77120",
        "title": "Модульні складальні лінії",
        "buyer": "Kyiv Industrial Solutions",
        "country": "UA",
        "class": "30000000-9",
        "summary": "Uygunluk analizi: yüksek. Modüler montaj hattı; yerinde kurulum ve devreye alma dahil.",
        "amount": "9.400.000 UAH",
        "amount_value": 9400000.0,
        "currency": "UAH",
        "status": "new",
    },
    {
        "source": "sam",
        "label": "SAM.gov · ABD",
        "kind": "sam",
        "ref": "SAM-334419-2026-0412",
        "title": "Control panel assembly and testing services",
        "buyer": "US Federal Logistics Agency",
        "country": "US",
        "class": "334419",
        "summary": "Uygunluk analizi: orta. Kontrol panosu montaj ve test hizmeti; yerel temsilci şartı var.",
        "amount": "260.000 USD",
        "amount_value": 260000.0,
        "currency": "USD",
        "status": "new",
    },
    {
        "source": "fts",
        "label": "Find a Tender · Birleşik Krallık",
        "kind": "fts",
        "ref": "FTS-2026-118842",
        "title": "Supply of electronic assembly lines",
        "buyer": "Northshire Manufacturing Ltd.",
        "country": "GB",
        "class": "30000000-9",
        "summary": "Uygunluk analizi: yüksek. Elektronik montaj hattı tedariki; 2 adet hat ve eğitim paketi.",
        "amount": "340.000 GBP",
        "amount_value": 340000.0,
        "currency": "GBP",
        "status": "lead",
    },
]

TENDER_SOURCES = [
    ("tender-ted", "TED · Avrupa Birliği", "ted", "30000000 31000000 31200000 31700000", "https://ted.europa.eu/"),
    ("tender-ekapb", "EKAP Bülten · Türkiye", "ekapb", "30000000", "https://ekap.kik.gov.tr/"),
    ("tender-prozorro", "Prozorro · Ukrayna", "prozorro", "30000000-9", "https://prozorro.gov.ua/"),
    ("tender-sam", "SAM.gov · ABD", "sam", "334419", "https://sam.gov/"),
    ("tender-fts", "Find a Tender · Birleşik Krallık", "fts", "30000000", "https://www.find-tender.service.gov.uk/"),
]


def seed_tenders(conn, server, now):
    for sid, label, kind, query, url in TENDER_SOURCES:
        conn.execute(
            "INSERT OR REPLACE INTO tender_sources(id, label, kind, query, url, "
            "lookback_days, enabled, last_scan_at, last_status, last_count, "
            "created_at, updated_at, last_added, last_updated, last_duration_ms) "
            "VALUES(?,?,?,?,?,30,1,?,'ok',3,?,?,1,0,1800)",
            (
                sid,
                label,
                kind,
                query,
                url,
                ts(now, -1, 6),
                ts(now, -5, 9),
                ts(now, -1, 6),
            ),
        )
    leads = [
        ("lead-demo-1", "Nordwerk Industrie GmbH", "Lena Fischer", "procurement", "procurement@nordwerk.example", "+49 40 000 000", "web", "https://ted.europa.eu/", "Modüler montaj hattı", "2 hat", 2, "Hamburg, DE", 21, "qualified", "Emre Çelik", "st-demo-09", "TED ilanından dönüştürüldü; teklif hazırlanıyor."),
        ("lead-demo-2", "Northshire Manufacturing Ltd.", "Oliver Reed", "engineering", "o.reed@northshire.example", "+44 20 0000 0000", "web", "https://www.find-tender.service.gov.uk/", "Elektronik montaj hattı", "2 hat + eğitim", 2, "Leeds, GB", 28, "new", "Emre Çelik", "st-demo-09", "FTS ilanından dönüştürüldü."),
    ]
    for lead in leads:
        conn.execute(
            "INSERT INTO sales_leads(id, company, contact, role, email, phone, "
            "channel, url, product_type, power, quantity, location, deadline, "
            "stage, owner, owner_id, notes, created_by, updated_by, created_at, "
            "updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                *lead,
                "sistem",
                "sistem",
                ts(now, -2, 9),
                ts(now, -1, 9),
            ),
        )
    source_by_kind = {kind: sid for sid, _, kind, _, _ in TENDER_SOURCES}
    for index, item in enumerate(TENDERS):
        lead_id = ""
        if item["status"] == "lead":
            lead_id = "lead-demo-1" if index == 1 else "lead-demo-2"
        conn.execute(
            "INSERT INTO tender_hits(id, source_id, source_label, source_kind, "
            "notice_ref, title, buyer, country, url, summary, classification, "
            "published_at, deadline_at, status, lead_id, fetched_at, created_at, "
            "updated_at, amount_text, amount_value, currency, last_seen_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                "th-demo-%d" % index,
                source_by_kind[item["kind"]],
                item["label"],
                item["kind"],
                item["ref"],
                item["title"],
                item["buyer"],
                item["country"],
                "https://example.com/tender/%s" % item["ref"],
                item["summary"],
                item["class"],
                ts(now, -6 + index, 9),
                ts(now, 12 + index, 17),
                item["status"],
                lead_id,
                ts(now, -1, 6),
                ts(now, -1, 6),
                ts(now, -1, 6),
                item["amount"],
                item["amount_value"],
                item["currency"],
                ts(now, -1, 6),
            ),
        )


def seed_notices(conn, server, now):
    notices = [
        ("st-demo-03", "quarantine", "Karantina: P2041 300108", "Temas direnci üst limit aşımı. Uygunsuzluk UGN-2026-0031 açıldı.", "work_order_unit", 0),
        ("st-demo-03", "quarantine", "Karantina: P2042 300111", "İzolasyon direnci alt limitin altında.", "work_order_unit", 0),
        ("st-demo-08", "report", "Yeni ramak kala bildirimi", "Forklift ve yaya yolu kesişmesi bildirildi.", "near_misses", 0),
        ("st-demo-04", "training", "Yeni mikro eğitim atandı", "Ölçüm hatası ve kalibrasyon modülü atandı.", "training", 0),
    ]
    for staff_id, kind, title, body, ref_type, ref_id in notices:
        server.add_notice(conn, staff_id, kind, title, body, ref_type, ref_id)


def seed_memory(conn, now):
    conn.execute(
        "INSERT INTO memory_events(kind, pattern_key, ref_type, ref_id, summary, created_at) "
        "VALUES('closure_lesson',?,?,?,?,?)",
        (
            "test:process:contact_resistance",
            "nonconformity",
            0,
            "Krimp yüksekliği sapması kök nedenli temas direnci hatası; krimp aleti bakım aralığı kısaltıldı.",
            ts(now, -5, 10),
        ),
    )
    conn.execute(
        "INSERT INTO memory_events(kind, pattern_key, ref_type, ref_id, summary, created_at) "
        "VALUES('verified_solution','near_miss:slip','near_miss',0,?,?)",
        ("Zemin yağ sızıntısı kayması; yağ emici paspas ve günlük zemin kontrolü etkili oldu.", ts(now, -8, 11)),
    )


def seed_audit(conn, server, now):
    server.audit(
        conn,
        ("", "Demo Üretici", "system"),
        "demo.seed",
        "database",
        os.path.basename(conn.execute("PRAGMA database_list").fetchone()[2] or ""),
        "Kurgusal demo veri seti oluşturuldu (%s)" % DEMO_VERSION,
    )


def verify(conn):
    checks = []
    staff = conn.execute("SELECT COUNT(*) FROM staff").fetchone()[0]
    checks.append(("personel", staff, 10))
    quarantined = conn.execute(
        "SELECT COUNT(*) FROM work_order_units WHERE quarantine = 1"
    ).fetchone()[0]
    checks.append(("karantina", quarantined, 3))
    ideas = conn.execute("SELECT COUNT(*) FROM ideas").fetchone()[0]
    checks.append(("fikir", ideas, 15))
    near = conn.execute("SELECT COUNT(*) FROM near_misses").fetchone()[0]
    checks.append(("ramak kala", near, 10))
    nc = conn.execute("SELECT COUNT(*) FROM nonconformities").fetchone()[0]
    checks.append(("uygunsuzluk", nc, 10))
    questions = conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0]
    checks.append(("soru", questions, len(QUESTIONS)))
    trainings = conn.execute("SELECT COUNT(*) FROM training_assignments").fetchone()[0]
    checks.append(("eğitim ataması", trainings, 3))
    tenders = conn.execute("SELECT COUNT(*) FROM tender_hits").fetchone()[0]
    checks.append(("ihale", tenders, 6))
    fails = conn.execute(
        "SELECT COUNT(*) FROM test_measurements WHERE status = 'fail' AND nc_id > 0"
    ).fetchone()[0]
    checks.append(("limit dışı ölçüm (NC bağlı)", fails, 3))
    missing = conn.execute(
        "SELECT COUNT(*) FROM test_measurements WHERE status = 'fail' AND nc_id = 0"
    ).fetchone()[0]
    checks.append(("NC'siz limit dışı", missing, 0))
    bad_rpn = conn.execute(
        "SELECT COUNT(*) FROM nonconformities "
        "WHERE rpn <> rpn_s * rpn_o * rpn_d OR rpn > 1000"
    ).fetchone()[0]
    checks.append(("RPN tutarsız kayıt", bad_rpn, 0))
    quarantine_nc = conn.execute(
        "SELECT COUNT(DISTINCT u.id) FROM nonconformities n JOIN work_order_units u "
        "ON u.serial_no = n.serial_no WHERE u.quarantine = 1"
    ).fetchone()[0]
    checks.append(("karantinalı birimin NC'si", quarantine_nc, 3))
    published = conn.execute(
        "SELECT COUNT(*) FROM training_modules WHERE published_at IS NOT NULL"
    ).fetchone()[0]
    checks.append(("yayınlı eğitim modülü", published, 2))
    return checks


def main():
    parser = argparse.ArgumentParser(description="Profesör demo verisi üretir")
    parser.add_argument(
        "--db", default="seed-demo.db", help="Hedef veritabanı (varsayılan: seed-demo.db)"
    )
    parser.add_argument(
        "--reset", action="store_true", help="Var olan hedef dosyayı silip yeniden oluştur"
    )
    args = parser.parse_args()

    target = os.path.abspath(args.db)
    production = os.path.join(ROOT, "profesor.db")
    if target == production:
        sys.exit(
            "Üretim veritabanı (profesor.db) demo verisiyle doldurulmaz. "
            "Farklı bir --db yolu verin."
        )
    if os.path.exists(target):
        if not args.reset:
            sys.exit(
                "%s zaten var. Yeniden üretmek için --reset ekleyin." % target
            )
        for suffix in ("", "-wal", "-shm"):
            try:
                os.remove(target + suffix)
            except OSError:
                pass

    os.environ["PROFESOR_DB_PATH"] = target
    os.environ["PROFESOR_NO_LOOPS"] = "1"
    sys.path.insert(0, ROOT)
    import server

    server.db_init()
    now = int(time.time())
    conn = server.db_connect()
    try:
        with conn:
            server.seed_units(conn)
            seed_staff(conn, server, now)
            seed_production(conn, server, now)
            nc_ids = seed_quality(conn, server, now)
            seed_measurements(conn, server, now, nc_ids)
            seed_ideas(conn, now)
            seed_near_misses(conn, server, now)
            seed_questions(conn, now)
            seed_training(conn, server, now)
            seed_sops(conn, now)
            seed_capa(conn, now, nc_ids.get(("wo-demo-2", 4), 0))
            seed_fmea(conn, now)
            seed_tenders(conn, server, now)
            seed_notices(conn, server, now)
            seed_memory(conn, now)
            conn.execute(
                "INSERT OR REPLACE INTO app_meta(key, value) VALUES('demo_seed_version', ?)",
                (DEMO_VERSION,),
            )
            conn.execute(
                "INSERT OR REPLACE INTO app_meta(key, value) VALUES('demo_seed_at', ?)",
                (str(now),),
            )
            seed_audit(conn, server, now)
            checks = verify(conn)
    finally:
        conn.close()

    print("Demo veri seti hazır: %s" % target)
    print("Personel girişi: profesor123 (%d kurgusal hesap)" % len(STAFF))
    for label, actual, expected in checks:
        mark = "ok" if actual == expected else "FARKLI"
        print("  %-28s %3d (beklenen %d) %s" % (label, actual, expected, mark))
    if any(actual != expected for _, actual, expected in checks):
        sys.exit("Demo veri doğrulaması başarısız.")
    print()
    print("Çalıştırma:")
    print("  PROFESOR_DB_PATH=%s python3 server.py --port 5173" % os.path.basename(target))


if __name__ == "__main__":
    main()
