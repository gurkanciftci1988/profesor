"""Ihale tarayici yardimci fonksiyonlari icin birim testleri.

Calistirma: python3 -m unittest tests.test_tender -v
"""

import datetime
import io
import os
import sqlite3
import sys
import tempfile
import time
import unittest
import zipfile
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


DEFAULT_KEYWORDS = list(server.TENDER_DEFAULT_KEYWORDS)


class KeywordFilterTests(unittest.TestCase):
    def test_empty_filter_accepts_everything(self):
        self.assertTrue(server.tender_matches_keywords({"title": "Road works"}, []))

    def test_matches_any_field(self):
        hit = {"title": "Supply of distribution product", "buyer": "", "summary": "", "country": ""}
        self.assertTrue(server.tender_matches_keywords(hit, ["product"]))
        self.assertTrue(server.tender_matches_keywords(hit, ["ürün", "product"]))
        self.assertFalse(server.tender_matches_keywords(hit, ["switchgear"]))

    def test_matches_turkish_case_and_diacritics(self):
        hit = {"title": "ÜRÜN MERKEZİ YENİLEME İŞİ", "buyer": "", "summary": "", "country": ""}
        self.assertTrue(server.tender_matches_keywords(hit, ["ürün merkezi"]))
        hit = {"title": "Kontrol panosu alımı", "buyer": "", "summary": "", "country": ""}
        self.assertTrue(server.tender_matches_keywords(hit, ["pano"]))

    def test_matches_buyer_and_country(self):
        hit = {"title": "Works", "buyer": "Elektrik Pano Ltd.", "summary": "", "country": ""}
        self.assertTrue(server.tender_matches_keywords(hit, ["pano"]))
        hit = {"title": "Works", "buyer": "", "summary": "", "country": "Polska"}
        self.assertTrue(server.tender_matches_keywords(hit, ["polska"]))

    def test_rejects_unrelated_notice(self):
        hit = {"title": "Catering services for schools", "buyer": "City", "summary": "", "country": "PL"}
        self.assertFalse(server.tender_matches_keywords(hit, DEFAULT_KEYWORDS))

    def test_default_keywords_cover_required_terms(self):
        for term in ("montaj", "assembly", "control panel", "automation",
                     "quality inspection", "kalite kontrol", "pano", "montaż",
                     "сборка"):
            self.assertIn(term, DEFAULT_KEYWORDS)

    def test_keywords_set_dedupes_and_trims(self):
        conn = sqlite3.connect(":memory:")
        conn.row_factory = sqlite3.Row
        conn.execute("CREATE TABLE app_meta(key TEXT PRIMARY KEY, value TEXT)")
        words = server.tender_keywords_set(conn, "ürün\nÜRÜN\n pano \n\nswitchgear")
        self.assertEqual(words, ["ürün", "pano", "switchgear"])
        self.assertEqual(server.tender_keywords(conn), words)

    def test_keywords_set_caps_at_40(self):
        conn = sqlite3.connect(":memory:")
        conn.row_factory = sqlite3.Row
        conn.execute("CREATE TABLE app_meta(key TEXT PRIMARY KEY, value TEXT)")
        words = server.tender_keywords_set(conn, ["k%02d" % i for i in range(60)])
        self.assertEqual(len(words), 40)

    def test_keywords_defaults_when_missing_or_broken(self):
        conn = sqlite3.connect(":memory:")
        conn.row_factory = sqlite3.Row
        conn.execute("CREATE TABLE app_meta(key TEXT PRIMARY KEY, value TEXT)")
        self.assertEqual(server.tender_keywords(conn), DEFAULT_KEYWORDS)
        conn.execute("INSERT INTO app_meta(key, value) VALUES(?, ?)", ("tender_keywords", "{broken"))
        self.assertEqual(server.tender_keywords(conn), DEFAULT_KEYWORDS)


class DedupKeyTests(unittest.TestCase):
    def test_prefers_source_and_notice_ref(self):
        hit = {"notice_ref": "123456-2026", "url": "https://ted.europa.eu/en/notice/123456-2026"}
        key = server.tender_dedup_key(hit, {"id": "src-ted"})
        self.assertEqual(key, ("ref", "src-ted", "123456-2026"))

    def test_same_ref_different_source_is_distinct(self):
        first = server.tender_dedup_key({"notice_ref": "A1"}, {"id": "src-ted"})
        second = server.tender_dedup_key({"notice_ref": "A1"}, {"id": "src-wb"})
        self.assertNotEqual(first, second)

    def test_falls_back_to_url(self):
        key = server.tender_dedup_key({"notice_ref": "", "url": "https://example.com/tender/9"}, {"id": "x"})
        self.assertEqual(key, ("url", "", "https://example.com/tender/9"))

    def test_normalizes_host_fragment_and_trailing_slash(self):
        key = server.tender_dedup_key(
            {"url": "HTTPS://Example.COM:443/tender/9/?utm=1#top"}, {"id": "x"}
        )
        self.assertEqual(key, ("url", "", "https://example.com/tender/9?utm=1"))

    def test_returns_none_without_ref_and_url(self):
        self.assertIsNone(server.tender_dedup_key({"notice_ref": "", "url": ""}, {"id": "x"}))
        self.assertIsNone(server.tender_dedup_key({"url": "javascript:alert(1)"}, {"id": "x"}))


class DateParsingTests(unittest.TestCase):
    def _day(self, value):
        return time.strftime("%Y-%m-%d", time.localtime(server.tender_day_epoch(value)))

    def test_iso_date(self):
        self.assertEqual(self._day("2026-11-16"), "2026-11-16")

    def test_iso_datetime(self):
        self.assertEqual(self._day("2026-11-16T14:30:00+01:00"), "2026-11-16")

    def test_european_formats(self):
        self.assertEqual(self._day("16.11.2026"), "2026-11-16")
        self.assertEqual(self._day("16/11/2026"), "2026-11-16")
        self.assertEqual(self._day("16-Nov-2026"), "2026-11-16")

    def test_rfc_822(self):
        self.assertEqual(self._day("Mon, 16 Nov 2026 08:00:00 GMT"), "2026-11-16")

    def test_empty_is_zero(self):
        self.assertEqual(server.tender_day_epoch(""), 0)
        self.assertEqual(server.tender_day_epoch(None), 0)


class AmountParsingTests(unittest.TestCase):
    def test_plain_number_with_code(self):
        self.assertEqual(server.tender_amount_parse("250000 EUR"), (250000.0, "EUR"))

    def test_dot_thousands_and_comma_decimal(self):
        self.assertEqual(server.tender_amount_parse("1.250.000,50 EUR"), (1250000.5, "EUR"))

    def test_comma_thousands_and_dot_decimal(self):
        self.assertEqual(server.tender_amount_parse("1,250,000.50 USD"), (1250000.5, "USD"))

    def test_symbol_currency(self):
        self.assertEqual(server.tender_amount_parse("€ 250 000"), (250000.0, "EUR"))
        self.assertEqual(server.tender_amount_parse("₺1.500.000"), (1500000.0, "TRY"))

    def test_whole_number_with_currency_word(self):
        amount, currency = server.tender_amount_parse("Tahmini bedel 450000 TRY")
        self.assertEqual((amount, currency), (450000.0, "TRY"))

    def test_single_decimal_comma(self):
        self.assertEqual(server.tender_amount_parse("1234,5 EUR"), (1234.5, "EUR"))

    def test_single_dot_thousands(self):
        self.assertEqual(server.tender_amount_parse("850.000 TRY"), (850000.0, "TRY"))
        self.assertEqual(server.tender_amount_parse("12.500 TL"), (12500.0, ""))

    def test_no_invention(self):
        self.assertEqual(server.tender_amount_parse(""), (0.0, ""))
        self.assertEqual(server.tender_amount_parse("belirtilmedi"), (0.0, ""))
        self.assertEqual(server.tender_amount_parse("0 EUR"), (0.0, "EUR"))

    def test_amount_text_uses_currency(self):
        self.assertEqual(server.tender_amount_text("250 000 EUR", "EUR"), "250 000 EUR")
        self.assertEqual(server.tender_amount_text(250000, "EUR"), "250000 EUR")
        self.assertEqual(server.tender_amount_text(0, "EUR"), "")


class CsvImportTests(unittest.TestCase):
    def test_header_aliases_turkish(self):
        text = (
            "başlık;kurum;ülke;bağlantı;son tarih;özet;ilan no;tahmini tutar;para birimi\n"
            "Pano alımı;Enerji Donanım;TR;https://example.com/a;2026-12-01;Özet;REF-1;250000;EUR\n"
        )
        parsed, skipped, problem = server.tender_csv_parse(text)
        self.assertEqual(problem, "")
        self.assertEqual(skipped, [])
        self.assertEqual(len(parsed), 1)
        item = parsed[0]
        self.assertEqual(item["title"], "Pano alımı")
        self.assertEqual(item["buyer"], "Enerji Donanım")
        self.assertEqual(item["notice_ref"], "REF-1")
        self.assertEqual(item["amount_value"], 250000.0)
        self.assertEqual(item["currency"], "EUR")
        self.assertEqual(item["deadline_at"], server.tender_day_epoch("2026-12-01"))

    def test_header_aliases_english_and_comma(self):
        text = (
            "title,buyer,country,url,deadline,summary,ref,estimated value,currency\n"
            "Switchgear supply,Utility,PL,https://example.com/b,2026-12-05,Sum,R-2,\"1,250,000\",PLN\n"
        )
        parsed, skipped, problem = server.tender_csv_parse(text)
        self.assertEqual(problem, "")
        self.assertEqual(skipped, [])
        self.assertEqual(parsed[0]["amount_value"], 1250000.0)
        self.assertEqual(parsed[0]["currency"], "PLN")

    def test_skips_bad_rows_with_line_report(self):
        text = (
            "title,url\n"
            "Good one,https://example.com/ok\n"
            ",https://example.com/no-title\n"
            "Bad link,javascript:alert(1)\n"
            "Also good,\n"
        )
        parsed, skipped, problem = server.tender_csv_parse(text)
        self.assertEqual(problem, "")
        self.assertEqual([p["title"] for p in parsed], ["Good one", "Also good"])
        self.assertEqual(skipped, [{"line": 3, "reason": "title"}, {"line": 4, "reason": "url"}])

    def test_positional_fallback_without_header(self):
        text = (
            "Pano temini,Enerji Donanım,TR,https://example.com/c,2026-12-09,Özet satırı\n"
            ";,TR,,,\n"
        )
        parsed, skipped, problem = server.tender_csv_parse(text)
        self.assertEqual(problem, "")
        self.assertEqual(parsed[0]["title"], "Pano temini")
        self.assertEqual(parsed[0]["buyer"], "Enerji Donanım")
        self.assertEqual(skipped, [])

    def test_empty_csv(self):
        self.assertEqual(server.tender_csv_parse(""), ([], [], "CSV bos"))
        self.assertEqual(server.tender_csv_parse("   "), ([], [], "CSV bos"))

    def test_amount_currency_falls_back_to_text(self):
        parsed, _, _ = server.tender_csv_parse(
            "title,amount,currency\nÜrün,\"250 000 €\",\n"
        )
        self.assertEqual(parsed[0]["amount_value"], 250000.0)
        self.assertEqual(parsed[0]["currency"], "EUR")


class PolskaAdapterTests(unittest.TestCase):
    NOTICE = {
        "noticeNumber": "2026/BZP 00429660/01",
        "orderObject": "Budowa linii montażu elektroniki",
        "organizationName": "Gmina Wałbrzych",
        "organizationCountry": "PL",
        "publicationDate": "2026-10-28T09:10:32.2519893Z",
        "submittingOffersDate": "2026-11-20T08:00:00Z",
        "tenderId": "ocds-148610-ca0d8c7a-0819-48b6-b5a1-31213402d4de",
    }

    def test_maps_notice_fields(self):
        hit = server.tender_pl_hit(self.NOTICE)
        self.assertEqual(hit["notice_ref"], "2026/BZP 00429660/01")
        self.assertEqual(hit["buyer"], "Gmina Wałbrzych")
        self.assertEqual(hit["country"], "POL")
        self.assertEqual(
            hit["url"],
            "https://ezamowienia.gov.pl/mp-client/search/list/"
            "ocds-148610-ca0d8c7a-0819-48b6-b5a1-31213402d4de",
        )
        self.assertEqual(
            hit["published_at"], server.tender_day_epoch("2026-10-28")
        )
        self.assertEqual(hit["deadline_at"], server.tender_day_epoch("2026-11-20"))
        self.assertEqual(hit["amount"], "")
        self.assertEqual(hit["currency"], "")

    def test_matches_default_keywords(self):
        hit = server.tender_pl_hit(self.NOTICE)
        self.assertTrue(server.tender_matches_keywords(hit, DEFAULT_KEYWORDS))

    def test_skips_notice_without_ref_or_title(self):
        self.assertIsNone(server.tender_pl_hit({}))
        self.assertIsNone(
            server.tender_pl_hit({"noticeNumber": "2026/BZP 1", "orderObject": ""})
        )
        self.assertIsNone(
            server.tender_pl_hit({"orderObject": "Dostawa rozdzielnic"})
        )

    def test_missing_tender_id_leaves_link_empty(self):
        notice = dict(self.NOTICE)
        notice.pop("tenderId")
        self.assertEqual(server.tender_pl_hit(notice)["url"], "")

    def test_adapter_registered(self):
        self.assertIn("pl", server.TENDER_KINDS)
        self.assertIs(server.TENDER_ADAPTERS["pl"], server.tender_pl_hits)


class FtsAdapterTests(unittest.TestCase):
    RELEASE = {
        "id": "108678-2026",
        "ocid": "ocds-h6vhtk-07bd2a",
        "date": "2026-11-16T17:12:58Z",
        "tag": ["tender"],
        "buyer": {"name": "Shetland Islands Council"},
        "tender": {
            "title": "Supply of electronic assembly lines",
            "description": "Framework for modular assembly lines and spare parts.",
            "classification": {"scheme": "CPV", "id": "30000000", "description": "Machinery"},
            "value": {"amount": 1165000, "currency": "GBP"},
            "tenderPeriod": {"endDate": "2026-12-16T12:00:00Z"},
        },
    }

    def test_maps_release_fields(self):
        hit = server.tender_fts_hit(self.RELEASE)
        self.assertEqual(hit["notice_ref"], "108678-2026")
        self.assertEqual(hit["title"], "Supply of electronic assembly lines")
        self.assertEqual(hit["buyer"], "Shetland Islands Council")
        self.assertEqual(hit["country"], "GBR")
        self.assertEqual(
            hit["url"], "https://www.find-tender.service.gov.uk/Notice/108678-2026"
        )
        self.assertIn("CPV 30000000", hit["summary"])
        self.assertEqual(hit["amount_value"], 1165000.0)
        self.assertEqual(hit["currency"], "GBP")
        self.assertEqual(hit["amount"], "1165000 GBP")
        self.assertEqual(hit["published_at"], server.tender_day_epoch("2026-11-16"))
        self.assertEqual(hit["deadline_at"], server.tender_day_epoch("2026-12-16"))

    def test_matches_default_keywords(self):
        hit = server.tender_fts_hit(self.RELEASE)
        self.assertTrue(server.tender_matches_keywords(hit, DEFAULT_KEYWORDS))

    def test_skips_release_without_ref_or_title(self):
        self.assertIsNone(server.tender_fts_hit({}))
        self.assertIsNone(server.tender_fts_hit({"id": "1", "tender": {"title": ""}}))
        self.assertIsNone(server.tender_fts_hit({"tender": {"title": "Ürün"}}))

    def test_missing_value_leaves_amount_empty(self):
        release = dict(self.RELEASE)
        release["tender"] = dict(self.RELEASE["tender"])
        release["tender"].pop("value")
        hit = server.tender_fts_hit(release)
        self.assertEqual(hit["amount"], "")
        self.assertEqual(hit["amount_value"], 0.0)
        self.assertEqual(hit["currency"], "")

    def test_adapter_registered(self):
        self.assertIn("fts", server.TENDER_KINDS)
        self.assertIs(server.TENDER_ADAPTERS["fts"], server.tender_fts_hits)


class SamAdapterTests(unittest.TestCase):
    OPPORTUNITY = {
        "noticeId": "ff826a59eac743c4a1a07ff5e0cf3e3a",
        "title": "Control panel maintenance and assembly services",
        "solicitationNumber": "W912QR-26-R-0042",
        "fullParentPathName": "DEPT OF DEFENSE.DEPT OF THE ARMY.USACE",
        "department": "DEPT OF DEFENSE",
        "postedDate": "2026-11-10",
        "type": "Solicitation",
        "baseType": "Solicitation",
        "naicsCode": "334419",
        "responseDeadLine": "2026-12-01T17:00:00-05:00",
        "award": {"amount": "250000.00"},
    }

    def test_maps_opportunity_fields(self):
        hit = server.tender_sam_hit(self.OPPORTUNITY)
        self.assertEqual(hit["notice_ref"], "W912QR-26-R-0042")
        self.assertEqual(hit["buyer"], "DEPT OF DEFENSE · DEPT OF THE ARMY · USACE")
        self.assertEqual(hit["country"], "USA")
        self.assertEqual(
            hit["url"],
            "https://sam.gov/opp/ff826a59eac743c4a1a07ff5e0cf3e3a/view",
        )
        self.assertIn("334419", hit["summary"])
        self.assertEqual(hit["published_at"], server.tender_day_epoch("2026-11-10"))
        self.assertEqual(hit["deadline_at"], server.tender_day_epoch("2026-12-01"))
        self.assertEqual(hit["amount_value"], 250000.0)
        self.assertEqual(hit["currency"], "USD")
        self.assertEqual(hit["amount"], "250000 USD")

    def test_falls_back_to_notice_id(self):
        opportunity = dict(self.OPPORTUNITY)
        opportunity.pop("solicitationNumber")
        hit = server.tender_sam_hit(opportunity)
        self.assertEqual(hit["notice_ref"], "ff826a59eac743c4a1a07ff5e0cf3e3a")

    def test_matches_default_keywords(self):
        hit = server.tender_sam_hit(self.OPPORTUNITY)
        self.assertTrue(server.tender_matches_keywords(hit, DEFAULT_KEYWORDS))

    def test_skips_opportunity_without_ref_or_title(self):
        self.assertIsNone(server.tender_sam_hit({}))
        self.assertIsNone(
            server.tender_sam_hit({"noticeId": "x", "title": ""})
        )

    def test_missing_key_raises(self):
        source = {
            "id": "tender-sam",
            "kind": "sam",
            "query": "ncode=335311",
            "lookback_days": 30,
        }
        with mock.patch.object(server, "tender_sam_key", return_value=""):
            with self.assertRaises(ValueError):
                server.tender_sam_hits(source)

    def test_key_reads_from_server_side_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "profesor-sam.json")
            with open(path, "w", encoding="utf-8") as handle:
                handle.write('{"api_key": "0123456789abcdef0123456789abcdef01234567"}')
            with mock.patch.dict(os.environ, {"PROFESOR_SAM_API_KEY": ""}):
                with mock.patch.object(server, "SAM_KEY_PATH", path):
                    self.assertEqual(
                        server.tender_sam_key(),
                        "0123456789abcdef0123456789abcdef01234567",
                    )

    def test_adapter_registered(self):
        self.assertIn("sam", server.TENDER_KINDS)
        self.assertIs(server.TENDER_ADAPTERS["sam"], server.tender_sam_hits)


class TedLinkTests(unittest.TestCase):
    def test_detail_route(self):
        self.assertEqual(
            server.tender_ted_link("718912-2026"),
            "https://ted.europa.eu/en/notice/-/detail/718912-2026",
        )

    def test_empty_reference(self):
        self.assertEqual(server.tender_ted_link(""), "")
        self.assertEqual(server.tender_ted_link(None), "")


class ListVisibilityTests(unittest.TestCase):
    KEYWORDS = list(server.TENDER_DEFAULT_KEYWORDS)

    def row(self, kind, title, status="new", summary="", buyer="", country=""):
        return {
            "source_kind": kind,
            "title": title,
            "buyer": buyer,
            "summary": summary,
            "country": country,
            "status": status,
            "classification": "",
        }

    def test_manual_and_csv_always_visible(self):
        self.assertTrue(
            server.tender_list_visible(
                self.row("manual", "Kablo alımı"), self.KEYWORDS
            )
        )
        self.assertTrue(
            server.tender_list_visible(self.row("csv", "Kablo alımı"), self.KEYWORDS)
        )

    def test_auto_rows_need_keyword(self):
        self.assertFalse(
            server.tender_list_visible(
                self.row("wb", "Supply and installation of solar system"),
                self.KEYWORDS,
            )
        )
        self.assertTrue(
            server.tender_list_visible(
                self.row("wb", "Supply of electronic assembly lines"), self.KEYWORDS
            )
        )

    def test_actioned_rows_stay_visible(self):
        self.assertTrue(
            server.tender_list_visible(
                self.row("ted", "Sewage treatment plant", status="converted"),
                self.KEYWORDS,
            )
        )

    def test_empty_keywords_show_everything(self):
        self.assertTrue(
            server.tender_list_visible(self.row("ted", "Anything at all"), [])
        )

    def test_product_cpv_keeps_row_visible(self):
        row = self.row("prozorro", "Послуги з ремонту")
        row["classification"] = "30000000-9"
        self.assertTrue(server.tender_list_visible(row, self.KEYWORDS))

    def test_other_cpv_still_needs_keyword(self):
        row = self.row("prozorro", "Послуги з ремонту")
        row["classification"] = "66510000-8"
        self.assertFalse(server.tender_list_visible(row, self.KEYWORDS))


class CpvCodeTests(unittest.TestCase):
    def test_text_codes(self):
        self.assertEqual(
            server.tender_cpv_code("CPV 31200000-8 · products"),
            "31200000-8",
        )
        self.assertEqual(server.tender_cpv_code("30000000"), "30000000")

    def test_list_and_dict(self):
        self.assertEqual(
            server.tender_cpv_code(["45000000-7", "31700000-1"]), "31700000-1"
        )
        self.assertEqual(
            server.tender_cpv_code({"id": "31000000-6", "description": "x"}),
            "31000000-6",
        )

    def test_unrelated_codes_ignored(self):
        self.assertEqual(server.tender_cpv_code("66510000-8"), "")
        self.assertEqual(server.tender_cpv_code(""), "")


class ProzorroMappingTests(unittest.TestCase):
    TENDER = {
        "tenderID": "UA-2026-11-16-000123-a",
        "title": "Модульні складальні лінії",
        "date": "2026-11-10T09:00:00+02:00",
        "procuringEntity": {"name": "ПрАТ «Укренерго»"},
        "tenderPeriod": {"endDate": "2026-12-01T12:00:00+02:00"},
        "value": {"amount": 4500000, "currency": "UAH"},
        "items": [
            {
                "classification": {
                    "id": "30000000-9",
                    "description": "Машини та обладнання",
                },
                "quantity": 2,
                "unit": {"name": "шт"},
            }
        ],
    }

    def test_maps_required_fields(self):
        hit = server.tender_prozorro_hit(self.TENDER)
        self.assertEqual(hit["notice_ref"], "UA-2026-11-16-000123-a")
        self.assertEqual(hit["title"], "Модульні складальні лінії")
        self.assertEqual(hit["buyer"], "ПрАТ «Укренерго»")
        self.assertEqual(hit["country"], "UKR")
        self.assertEqual(hit["classification"], "30000000-9")
        self.assertEqual(
            hit["url"],
            "https://prozorro.gov.ua/tender/UA-2026-11-16-000123-a",
        )
        self.assertEqual(hit["currency"], "UAH")
        self.assertEqual(hit["amount_value"], 4500000.0)
        self.assertIn("30000000-9", hit["summary"])
        self.assertEqual(
            hit["deadline_at"],
            int(time.mktime((2026, 12, 1, 0, 0, 0, 0, 0, -1))),
        )

    def test_missing_title_rejected(self):
        tender = dict(self.TENDER)
        tender["title"] = ""
        self.assertIsNone(server.tender_prozorro_hit(tender))

    def test_adapter_registered(self):
        self.assertIn("prozorro", server.TENDER_KINDS)
        self.assertIs(
            server.TENDER_ADAPTERS["prozorro"], server.tender_prozorro_hits
        )


class ExportRowTests(unittest.TestCase):
    KEYS = [
        "ihale_id",
        "kaynak_platform",
        "siniflandirma_kodu",
        "ihale_basligi",
        "ulke",
        "kurum",
        "alim_turu",
        "ürün_tipi",
        "teknik_detaylar",
        "tahmini_butce",
        "yayin_tarihi",
        "son_teklif_tarihi",
        "kaynak_url",
    ]

    def row(self, **overrides):
        data = {
            "id": "tender-1",
            "notice_ref": "UA-2026-11-16-000123-a",
            "title": "Модульні складальні лінії",
            "summary": "31200000-8 · Elektronik montaj · 2 adet",
            "buyer": "ПрАТ «Укренерго»",
            "country": "UKR",
            "url": "https://prozorro.gov.ua/tender/UA-2026-11-16-000123-a",
            "classification": "31200000-8",
            "source_kind": "prozorro",
            "source_label": "Prozorro — Ukrayna",
            "published_at": int(time.mktime((2026, 11, 10, 0, 0, 0, 0, 0, -1))),
            "deadline_at": int(time.mktime((2026, 12, 1, 0, 0, 0, 0, 0, -1))),
            "amount_text": "4500000 UAH",
            "amount_value": 4500000.0,
            "currency": "UAH",
        }
        data.update(overrides)
        return data

    def test_schema_order_and_values(self):
        item = server.tender_export_row(self.row())
        self.assertEqual(list(item), self.KEYS)
        self.assertEqual(item["kaynak_platform"], "Prozorro (Ukrayna)")
        self.assertEqual(item["siniflandirma_kodu"], "31200000-8")
        self.assertEqual(item["ürün_tipi"], "Elektronik montaj")
        self.assertEqual(item["tahmini_butce"], "4500000 UAH")
        self.assertEqual(item["yayin_tarihi"], "2026-11-10")
        self.assertEqual(item["son_teklif_tarihi"], "2026-12-01")

    def test_missing_fields_use_placeholder(self):
        item = server.tender_export_row(
            self.row(
                title="Documentation package",
                buyer="",
                country="",
                summary="",
                classification="",
                amount_text="",
                amount_value=0.0,
                currency="",
                deadline_at=0,
                url="",
            )
        )
        for key in (
            "siniflandirma_kodu",
            "ulke",
            "kurum",
            "alim_turu",
            "ürün_tipi",
            "teknik_detaylar",
            "tahmini_butce",
            "son_teklif_tarihi",
            "kaynak_url",
        ):
            self.assertEqual(item[key], "Belirtilmemiş", key)

    def test_platform_labels(self):
        for kind, label in (
            ("ted", "TED (Avrupa Birliği)"),
            ("wb", "World Bank"),
            ("pl", "e-Zamówienia (Polska)"),
            ("fts", "Find a Tender (BK)"),
            ("sam", "SAM.gov (ABD)"),
            ("ekap", "EKAP (Türkiye)"),
            ("manual", "Manuel giriş"),
        ):
            item = server.tender_export_row(
                self.row(source_kind=kind, source_label="")
            )
            self.assertEqual(item["kaynak_platform"], label, kind)

    def test_electronic_assembly_type_and_supply(self):
        item = server.tender_export_row(
            self.row(
                title="Supply of electronic assembly lines",
                summary="",
                classification="31200000-8",
            )
        )
        self.assertEqual(item["alim_turu"], "Mal alımı")
        self.assertEqual(item["ürün_tipi"], "Elektronik montaj")

    def test_generic_assembly_word(self):
        item = server.tender_export_row(
            self.row(title="Montaż elektroniki", summary="", classification="30000000-9")
        )
        self.assertEqual(item["ürün_tipi"], "Elektronik montaj")


class SourcePayloadTests(unittest.TestCase):
    @staticmethod
    def row(kind="sam"):
        return {
            "id": "src-1",
            "label": "Kaynak",
            "kind": kind,
            "query": "ncode=335311",
            "url": "",
            "lookback_days": 30,
            "enabled": 1,
            "last_scan_at": None,
            "last_status": None,
            "last_count": 0,
            "last_added": 0,
            "last_updated": 0,
            "last_duration_ms": 0,
        }

    def test_sam_flags_missing_key(self):
        item = server.tender_source_public(self.row("sam"), sam_ready=False)
        self.assertTrue(item["needsKey"])

    def test_sam_with_key_has_no_flag(self):
        item = server.tender_source_public(self.row("sam"), sam_ready=True)
        self.assertFalse(item["needsKey"])

    def test_open_sources_never_flag_key(self):
        for kind in ("ted", "wb", "pl", "fts"):
            item = server.tender_source_public(self.row(kind), sam_ready=False)
            self.assertFalse(item["needsKey"], kind)


class PasteParserTests(unittest.TestCase):
    SAMPLE = "\n".join(
        [
            "İKN : 2026/1234567",
            "İhale Konusu : 400 adet kontrol panosu alımı",
            "İdare Adı : Enerji Donanım A.Ş.",
            "Son Teklif Verme Tarihi : 03.12.2026 10:30",
            "Yaklaşık Maliyet : 12.500.000,00 TL",
            "İhale Usulü : Açık ihale",
            "https://ekap.kik.gov.tr/EKAP/Ilan/Detay/2026/1234567",
        ]
    )

    def test_labeled_single_notice(self):
        items = server.tender_paste_parse(self.SAMPLE)
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual(item["title"], "400 adet kontrol panosu alımı")
        self.assertEqual(item["buyer"], "Enerji Donanım A.Ş.")
        self.assertEqual(item["noticeRef"], "2026/1234567")
        self.assertEqual(item["country"], "Türkiye")
        self.assertEqual(item["amountValue"], 12500000.0)
        self.assertEqual(item["currency"], "TRY")
        self.assertEqual(item["summary"], "İhale usulü: Açık ihale")
        self.assertEqual(
            item["deadlineAt"],
            int(time.mktime((2026, 12, 3, 0, 0, 0, 0, 0, -1))),
        )
        self.assertTrue(item["url"].startswith("https://ekap.kik.gov.tr/"))

    def test_multi_notice_blank_line(self):
        second = "\n".join(
            [
                "İKN : 2026/7777777",
                "İhale Konusu : Üniversite kampüsü bakım hizmeti alımı",
                "İdare Adı : Enerji Donanım 12. Bölge Müdürlüğü",
                "Son Teklif Verme Tarihi : 20.11.2026 14:00",
                "Yaklaşık Maliyet : 3.400.000 TL",
            ]
        )
        items = server.tender_paste_parse(self.SAMPLE + "\n\n" + second)
        self.assertEqual(len(items), 2)
        self.assertEqual(
            [item["noticeRef"] for item in items], ["2026/1234567", "2026/7777777"]
        )
        self.assertEqual(items[1]["amountValue"], 3400000.0)

    def test_multi_notice_without_blank_line(self):
        text = "\n".join(
            [
                "İhale Bülteni 46. sayı",
                "İKN : 2026/1111111",
                "İhale Konusu : Pano alımı",
                "Son Teklif Verme Tarihi : 01.12.2026",
                "İKN : 2026/2222222",
                "İhale Konusu : Kablo demeti alımı",
                "Son Teklif Verme Tarihi : 02.12.2026",
            ]
        )
        items = server.tender_paste_parse(text)
        self.assertEqual(len(items), 2)
        self.assertEqual(items[0]["title"], "Pano alımı")
        self.assertEqual(items[1]["title"], "Kablo demeti alımı")

    def test_prose_without_colons(self):
        text = "\n".join(
            [
                "2026/9876543",
                "Enerji Donanım bakım hizmeti alımı",
                "İdare: Enerji Donanım 12. Bölge Müdürlüğü",
                "Son teklif verme tarihi 20.11.2026 saat 14:00",
                "Yaklaşık maliyet 3.400.000 TL",
            ]
        )
        items = server.tender_paste_parse(text)
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual(
            item["title"], "Enerji Donanım bakım hizmeti alımı"
        )
        self.assertEqual(item["buyer"], "Enerji Donanım 12. Bölge Müdürlüğü")
        self.assertEqual(item["noticeRef"], "2026/9876543")
        self.assertEqual(item["amountValue"], 3400000.0)
        self.assertEqual(
            item["deadlineAt"],
            int(time.mktime((2026, 11, 20, 0, 0, 0, 0, 0, -1))),
        )

    def test_text_without_notice_returns_empty(self):
        self.assertEqual(server.tender_paste_parse("Merhaba dünya bu bir deneme"), [])
        self.assertEqual(server.tender_paste_parse(""), [])
        self.assertEqual(server.tender_paste_parse("İKN : 2026/1234567"), [])

    def test_currency_defaults_to_try(self):
        text = "İKN : 2026/3333333\nİhale Konusu : Kablo alımı\nTahmini Bedel : 850.000 TL"
        items = server.tender_paste_parse(text)
        self.assertEqual(items[0]["amount"], "850000 TRY")
        self.assertEqual(items[0]["currency"], "TRY")

    def test_dedup_same_reference(self):
        items = server.tender_paste_parse(self.SAMPLE + "\n\n" + self.SAMPLE)
        self.assertEqual(len(items), 1)

    def test_item_cap(self):
        blocks = [
            "İKN : 2026/%07d\nİhale Konusu : %d numaralı ürün alımı" % (i, i)
            for i in range(60)
        ]
        self.assertEqual(
            len(server.tender_paste_parse("\n\n".join(blocks))),
            server.PASTE_MAX_ITEMS,
        )


class EkapPasteTests(unittest.TestCase):
    SAMPLE = "\n".join(
        [
            "2026/271215",
            "Siber Güvenlik Hizmeti Alım İşi",
            "BİLGİ İŞLEM DAİRE BAŞKANLIĞI",
            "MARDİN, 10.11.2026 14:30",
            "",
            "2026/1824919",
            "28 KALEM GIDA MALZEMESİ ALIMI",
            "İL SAĞLIK MÜDÜRLÜĞÜ",
            "ANKARA, 12.11.2026 10:00",
        ]
    )

    def test_okas_normalization(self):
        self.assertEqual(server.tender_ekap_okas("30000000"), "30000000")
        self.assertEqual(server.tender_ekap_okas("30000000-1"), "30000000-1")
        self.assertEqual(server.tender_ekap_okas(" 31200000 "), "31200000")
        self.assertEqual(server.tender_ekap_okas("3000"), "")
        self.assertEqual(server.tender_ekap_okas("ürün"), "")
        self.assertEqual(server.tender_ekap_okas(""), "")

    def test_parses_result_cards(self):
        items = server.tender_paste_parse(self.SAMPLE, "30000000")
        self.assertEqual(len(items), 2)
        first = items[0]
        self.assertEqual(first["noticeRef"], "2026/271215")
        self.assertEqual(first["title"], "Siber Güvenlik Hizmeti Alım İşi")
        self.assertEqual(first["buyer"], "BİLGİ İŞLEM DAİRE BAŞKANLIĞI")
        self.assertEqual(first["country"], "Türkiye")
        self.assertEqual(first["classification"], "30000000")
        self.assertEqual(first["sourceKind"], "ekap")
        self.assertEqual(first["url"], server.EKAP_SEARCH_URL)
        self.assertEqual(
            first["deadlineAt"],
            int(time.mktime((2026, 11, 10, 14, 30, 0, 0, 0, -1))),
        )
        self.assertIn("MARDİN", first["summary"])
        self.assertEqual(items[1]["noticeRef"], "2026/1824919")

    def test_dedup_same_ikn(self):
        items = server.tender_paste_parse(self.SAMPLE + "\n" + self.SAMPLE, "30000000")
        self.assertEqual(len(items), 2)

    def test_empty_okas_leaves_classification_empty(self):
        items = server.tender_paste_parse(self.SAMPLE)
        self.assertEqual(items[0]["classification"], "")

    def test_card_without_city(self):
        text = "2026/5555555\nBakım hizmeti\nEnerji Donanım\n06.12.2026 09:15"
        items = server.tender_paste_parse(text, "30000000")
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["buyer"], "Enerji Donanım")
        self.assertEqual(items[0]["summary"], "EKAP OKAS araması")

    def test_labeled_paste_still_wins_when_no_cards(self):
        text = (
            "İKN : 2026/3333333\n"
            "İhale Konusu : 400 adet pano alımı\n"
            "İdare Adı : Enerji Donanım\n"
        )
        items = server.tender_paste_parse(text, "30000000")
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["noticeRef"], "2026/3333333")
        self.assertEqual(items[0]["sourceKind"], "manual")


class EkapBulletinTests(unittest.TestCase):
    SAMPLE = "\n".join(
        [
            "İhale Kayıt Numarası : 2026/1000001",
            "1.1. Adı : Marmara Enerji Donanım A.Ş.",
            "1.2. Adresi : Sanayi Cad. 26 Tepebaşı/Eskişehir",
            "2.1. Tarih ve Saati : 11.12.2026 - 14:30",
            "3.1. Adı : 1 Adet Kontrol Panosu (IP54)",
            "3.2. Niteliği, türü ve miktarı : 1 adet",
            "",
            "İhale Kayıt Numarası : 2026/1000002",
            "1.1. Adı : Antalya Büyükşehir Belediyesi",
            "1.2. Adresi : Antalya",
            "2.1. Tarih ve Saati : 12.12.2026 - 10:00",
            "3.1. Adı : Gıda Malzemesi Alımı İşi",
            "3.2. Niteliği, türü ve miktarı : 28 kalem",
        ]
    )

    def test_dates_are_business_days_backwards(self):
        dates = server.tender_ekapb_dates(7)
        self.assertLessEqual(len(dates), 7)
        parsed = [datetime.datetime.strptime(value, "%d.%m.%Y") for value in dates]
        for item in parsed:
            self.assertLess(item.weekday(), 5)
        self.assertEqual(parsed, sorted(parsed, reverse=True))
        if datetime.date.today().weekday() < 5:
            self.assertEqual(parsed[0].date(), datetime.date.today())

    def test_date_epoch_roundtrip(self):
        epoch = server.tender_ekapb_date_epoch("12.11.2026")
        self.assertEqual(
            time.strftime("%d.%m.%Y", time.localtime(epoch)), "12.11.2026"
        )
        self.assertEqual(server.tender_ekapb_date_epoch(""), 0)
        self.assertEqual(server.tender_ekapb_date_epoch("2026-11-12"), 0)

    def test_notices_split_and_filtered(self):
        hits = server.tender_ekapb_notices(
            self.SAMPLE, "12.11.2026", "Mal alımı", ["pano"]
        )
        self.assertEqual(len(hits), 1)
        hit = hits[0]
        self.assertEqual(hit["notice_ref"], "2026/1000001")
        self.assertEqual(hit["title"], "1 Adet Kontrol Panosu (IP54)")
        self.assertEqual(hit["buyer"], "Marmara Enerji Donanım A.Ş.")
        self.assertEqual(hit["country"], "Türkiye")
        self.assertEqual(hit["url"], server.EKAP_SEARCH_URL)
        self.assertEqual(
            hit["summary"], "Kamu İhale Bülteni · 12.11.2026 · Mal alımı"
        )
        self.assertEqual(hit["published_at"], server.tender_ekapb_date_epoch("12.11.2026"))
        self.assertEqual(
            hit["deadline_at"],
            int(time.mktime((2026, 12, 11, 14, 30, 0, 0, 0, -1))),
        )

    def test_empty_filter_keeps_every_notice(self):
        hits = server.tender_ekapb_notices(self.SAMPLE, "12.11.2026", "Mal alımı", [])
        self.assertEqual([hit["notice_ref"] for hit in hits],
                         ["2026/1000001", "2026/1000002"])

    def test_next_heading_line_does_not_leak_keywords(self):
        text = "\n".join(
            [
                "İhale Kayıt Numarası : 2026/1000003",
                "1.1. Adı : Belediye",
                "3.1. Adı : Davlumbaz Alımı",
                "3.2. Niteliği, türü ve miktarı : 5 adet",
                "58.   2026/1000004       ÜRÜN MERKEZİ BAKIM İŞİ",
                "İhale Kayıt Numarası : 2026/1000004",
                "1.1. Adı : Elektrik Ltd.",
                "3.1. Adı : Ürün Merkezi Bakım İşi",
                "3.2. Niteliği, türü ve miktarı : 1 iş",
            ]
        )
        hits = server.tender_ekapb_notices(text, "12.11.2026", "Hizmet alımı", ["ürün"])
        self.assertEqual([hit["notice_ref"] for hit in hits], ["2026/1000004"])

    def test_pdf_picks_open_bulletin_only(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("BULTEN_12112026_MAL.pdf", b"open")
            archive.writestr("BULTEN_12112026_MAL_SONUC.pdf", b"result")
        self.assertEqual(server.tender_ekapb_pdf(buffer.getvalue()), b"open")
        empty = io.BytesIO()
        with zipfile.ZipFile(empty, "w"):
            pass
        self.assertEqual(server.tender_ekapb_pdf(empty.getvalue()), b"")

    def test_cmap_reads_array_ranges_for_turkish_caps(self):
        payload = b"\n".join(
            [
                b"1 beginbfchar",
                b"<0001> <0041>",
                b"endbfchar",
                b"2 beginbfrange",
                b"<0002> <0003> <0062>",
                b"endbfrange",
                b"3 beginbfrange",
                b"<0067> <0068> [<00D6> <00DC>]",
                b"<00F8> <00F8> [<0130>]",
                b"endbfrange",
            ]
        )
        mapping = server.tender_pdf_cmap(payload)
        self.assertEqual(mapping[0x0001], "A")
        self.assertEqual(mapping[0x0002], "b")
        self.assertEqual(mapping[0x0003], "c")
        self.assertEqual(mapping[0x0067], "Ö")
        self.assertEqual(mapping[0x0068], "Ü")
        self.assertEqual(mapping[0x00F8], "İ")
        self.assertNotIn(0x00F9, mapping)

    def test_adapter_and_seed_registered(self):
        self.assertIn("ekapb", server.TENDER_KINDS)
        self.assertIs(server.TENDER_ADAPTERS["ekapb"], server.tender_ekapb_hits)
        self.assertIn("ekapb", server.TENDER_PLATFORM_LABELS)
        seeds = dict(server.TENDER_EXTRA_SEEDS)
        self.assertIn("tender_seeded_ekapb", seeds)
        self.assertEqual(seeds["tender_seeded_ekapb"][2], "ekapb")


class EkapBulletinLedgerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old_path = server.DB_PATH
        server.DB_PATH = os.path.join(self.tmp.name, "profesor.db")
        conn = sqlite3.connect(server.DB_PATH)
        conn.execute(
            """
            CREATE TABLE tender_bulletins (
                source_id TEXT NOT NULL DEFAULT '',
                btype TEXT NOT NULL DEFAULT '',
                bdate TEXT NOT NULL DEFAULT '',
                notice_count INTEGER NOT NULL DEFAULT 0,
                fetched_at INTEGER NOT NULL,
                PRIMARY KEY (source_id, btype, bdate)
            )
            """
        )
        conn.commit()
        conn.close()

    def tearDown(self):
        server.DB_PATH = self.old_path
        self.tmp.cleanup()

    def test_mark_and_seen_is_idempotent(self):
        self.assertEqual(server.tender_ekapb_seen("tender-ekapb"), set())
        server.tender_ekapb_mark("tender-ekapb", "1", "12.11.2026", 3)
        server.tender_ekapb_mark("tender-ekapb", "1", "12.11.2026", 4)
        server.tender_ekapb_mark("tender-ekapb", "3", "12.11.2026", 0)
        self.assertEqual(
            server.tender_ekapb_seen("tender-ekapb"),
            {("1", "12.11.2026"), ("3", "12.11.2026")},
        )
        conn = sqlite3.connect(server.DB_PATH)
        count = conn.execute(
            "SELECT notice_count FROM tender_bulletins WHERE btype = '1'"
        ).fetchone()[0]
        conn.close()
        self.assertEqual(count, 4)


class TenderBulletinLinkMigrationTests(unittest.TestCase):
    def setUp(self):
        self.conn = sqlite3.connect(":memory:")
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("CREATE TABLE app_meta(key TEXT PRIMARY KEY, value TEXT)")

    def tearDown(self):
        self.conn.close()

    def _insert(self, hit_id, kind, url):
        now = int(time.time())
        self.conn.execute(
            "INSERT INTO tender_hits(id, source_id, source_label, source_kind, "
            "notice_ref, title, url, fetched_at, created_at, updated_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?)",
            (hit_id, "tender-ekapb", "Bülten", kind, "2026/%s" % hit_id,
             "Ürün alımı", url, now, now, now),
        )

    def test_bulletin_rows_get_shared_search_link(self):
        server.migrate_tender(self.conn)
        self._insert("a", "ekapb", "")
        self._insert("b", "ekapb", "")
        server.migrate_tender(self.conn)
        urls = [
            row[0]
            for row in self.conn.execute(
                "SELECT url FROM tender_hits WHERE source_kind = 'ekapb' ORDER BY id"
            )
        ]
        self.assertEqual(urls, [server.EKAP_SEARCH_URL, server.EKAP_SEARCH_URL])
        with self.assertRaises(sqlite3.IntegrityError):
            self._insert("c", "ted", "https://example.com/notice")
            self._insert("d", "ted", "https://example.com/notice")


class SalesOwnerTests(unittest.TestCase):
    def setUp(self):
        self.conn = sqlite3.connect(":memory:")
        self.conn.row_factory = sqlite3.Row
        self.conn.execute(
            "CREATE TABLE staff (id TEXT PRIMARY KEY, name TEXT NOT NULL, "
            "department TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active')"
        )
        self.conn.execute(
            "INSERT INTO staff(id, name, status) VALUES ('s1', 'Ayşe Kaya', 'active')"
        )
        self.conn.execute(
            "INSERT INTO staff(id, name, status) VALUES ('s2', 'Eski Üye', 'pending')"
        )
        self.conn.commit()

    def tearDown(self):
        self.conn.close()

    def test_blank_owner_clears_assignment(self):
        self.assertEqual(server.sales_owner(self.conn, ""), ("", ""))
        self.assertEqual(server.sales_owner(self.conn, None), ("", ""))

    def test_unknown_or_inactive_owner_is_rejected(self):
        self.assertIsNone(server.sales_owner(self.conn, "missing"))
        self.assertIsNone(server.sales_owner(self.conn, "s2"))

    def test_active_member_returns_id_and_name(self):
        self.assertEqual(server.sales_owner(self.conn, "s1"), ("s1", "Ayşe Kaya"))


if __name__ == "__main__":
    unittest.main()
