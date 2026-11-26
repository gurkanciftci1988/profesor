# Profesör — Kurumsal Hafıza ve Süreç Yöneticisi

Kurum içi süreçleri, prosedürleri, kalite kayıtlarını, eğitimleri ve teknik hafızayı tek yerde toplayan; tarayıcıda ve telefonda çalışan, yerel-first (local-first) bir platform. Profesör belirli bir sektöre bağlı değildir: modüler mekanik/elektronik montaj, kalite kontrol, bakım ve üretim planlama gibi genel endüstriyel üretim/operasyon merkezlerinde kullanılmak üzere tasarlanmıştır.

Kurulum gerektirmeyen bir ön yüz (PWA), yalnızca Python standart kütüphanesiyle çalışan bir sunucu ve SQLite veritabanından oluşur. Derleme adımı, üçüncü taraf Python paketi veya bulut bağımlılığı yoktur.

![Profesör tanıtım görseli](assets/intro/profesor-hero.jpg)

## Modüller

| Modül | Kapsam |
| --- | --- |
| **Dijital Asistan** | Yerel bilgi tabanıyla çalışan sohbet; prosedür, kalite, İSG ve eğitim sorularını yanıtlar, ilgili kayda yönlendirir. |
| **Kurumsal Hafıza** | Kapanış dersleri, uygunsuzluk görüşmeleri, taslak prosedür ve soru önerileri; yıllık hafıza raporu ve dışa aktarım. |
| **Operasyon / Süreç Takibi** | Teklif → iş emri → üretim rotası; birim aşamaları, sert geçiş kapıları, parça/seri izlenebilirliği, ölçüm ve eşleştirme, ürün karnesi ve A4/PDF rapor. |
| **Teknik Danışmanlık** | Şartname kütüphanesi, sürüm/erişim yönetimi, Gap Matrix ile şartname–süreç karşılaştırması; FMEA/RPN, 8D/CAPA, kalibrasyon ve tedarikçi skorkartı. |
| **İhale / Fırsat Tarayıcı** | Açık ihale kaynaklarını tarar, ilanları sınıflandırır, uygunluk analiziyle satış fırsatına dönüştürür. |

Bunlara ek olarak:

- **İş sağlığı ve güvenliği:** ramak kala bildirimi, otomatik risk puanı ve İSG birimine yönlendirme.
- **Eğitim ve yetkinlik:** zorunlu eğitim döngüsü, blok okuma + sınav, yetkinlik matrisi ve bağımsız sertifika programı.
- **Yönetim:** modül × yetki düzeyi matrisi, sahiplik/SLA, değiştirilemez denetim izi, günlük yedek ve doğrulama.
- **Diller:** Türkçe, English.

## Mimari

```
Tarayıcı (PWA)                 Yerel sunucu (Python stdlib)       Disk
┌──────────────────┐   HTTP   ┌────────────────────────────┐   ┌─────────────┐
│ index.html/app.js│ ───────▶ │ server.py                  │──▶│ profesor.db │
│ admin.html/js    │          │  REST API + statik dosyalar│   │  (SQLite)   │
│ i18n.js, kb.js   │ ◀─────── │  oturum, yetki, denetim    │   └─────────────┘
└──────────────────┘          └────────────────────────────┘
```

- **Ön yüz:** derlemesiz ES modülleri ve service worker. Çevrimdışı kuyruk ve yerel önbellek.
- **Sunucu:** `ThreadingHTTPServer`; personel, yönetim ve entegrasyon uç noktaları tek dosyada.
- **Veri:** SQLite (WAL). Tablolar ilk çalıştırmada otomatik oluşturulur; ayrı kurulum betiği yoktur.

## Hızlı başlangıç

**Gereksinimler:** Python 3.9 veya üzeri ve güncel bir tarayıcı. Ek paket veya derleme adımı yoktur.

```bash
git clone https://github.com/gurkanciftci1988/profesor.git profesor
cd profesor
cp .env.example .env      # isteğe bağlı: port, yollar, anahtarlar
python3 server.py
```

- Personel uygulaması: <http://localhost:5173>
- Yönetim paneli: <http://localhost:5173/admin.html>

macOS'ta çift tıklanabilir başlatıcı da kullanılabilir:

```bash
./start.command
```

İlk çalıştırmada yönetici şifresi üretilir ve depo kökündeki `admin-password.txt` dosyasına yazılır. Bu dosyayı paylaşmayın ve sürüm kontrolüne eklemeyin (`.gitignore`'da hariç tutulur).

Telefonla erişim için bilgisayar ve telefon aynı yerel ağda olmalıdır; başlatıcı yerel IP adresini gösterir. Uzak erişim gerekiyorsa platformu doğrudan internete açmak yerine TLS sonlandıran bir ters vekil arkasında çalıştırın.

## Demo veri seti

`seed_demo.py`, kurgusal bir modüler montaj ve kalite kontrol merkezini simüle eden bağımsız bir veri üreticisidir. Üretim veritabanına dokunmaz; ayrı bir veritabanı dosyasına yazar.

```bash
python3 seed_demo.py --db seed-demo.db
PROFESOR_DB_PATH=seed-demo.db python3 server.py --port 5173
```

Üretilen veri seti:

- 10 kurgusal ekip üyesi (üretim operatörü, kalite uzmanı, bakım teknisyeni, süreç mühendisi vb.) ve demo giriş şifresi `profesor123`.
- Üretim hattı ve operasyon adımları, seri bazlı izlenebilirlik; tolerans dışı örnekler otomatik karantinaya alınır.
- 15 kaizen/yerinde iyileştirme fikri (onaylı, değerlendirmede, uygulandı durumlarında).
- 10 ramak kala (İSG/operasyonel risk) bildirimi ve aksiyon kayıtları.
- Ölçüm hatası, kalibrasyon, İSG ve prosedür konularında teknik soru-cevap geçmişi; kurumsal hafıza ve mikro-eğitim atamalarını tetikler.
- 5–6 örnek ihale/tedarik fırsatı tarama sonucu ve uygunluk analizi.

Demo veri seti yalnızca geliştirme ve sunum içindir; gerçek kurum verisiyle karıştırılmamalıdır. Üretimde temiz bir veritabanıyla başlayın.

## İlk kurulum sırası

1. `admin-password.txt` içindeki şifreyle yönetim paneline girin.
2. **Birimler** sekmesinde kurum birimlerini gözden geçirin.
3. Personel kayıtlarını **Üyelikler** sekmesinden onaylayın; birim sorumlularını atayın.
4. **Prosedürler**, **Eğitim** ve **Şartnameler** sekmelerinde kurum içeriğini oluşturun.
5. Gerekirse **Ayarlar** altında yedekleme ve ihale kaynaklarını yapılandırın.

## Roller

| Rol | Kapsam |
| --- | --- |
| Sahip (owner) | Tüm modüller, yetki matrisi, sahiplik ve denetim |
| Yönetici (admin) | Atanan modüller ve kurumsal içerik |
| Birim yöneticisi (unit_admin) | Yalnızca kendi biriminin kayıtları ve ekibi |
| Takım lideri (team_lead) | Kendi birimindeki iş dağıtımı ve onayları |
| Personel | Kendi görevleri, eğitimleri, sertifikaları ve başvuruları |

Rol ve yetki değişiklikleri yalnızca denetlenen sahip panelinden yapılır.

## Güvenlik ve yerel kurulum

Profesör şirket içi (on-premise) kullanım için tasarlanmıştır; veri varsayılan olarak makineden çıkmaz.

- **Kimlik doğrulama:** personel ve yönetici oturumları sunucu tarafında tutulur; parolalar PBKDF2 ile özetlenir, düz metin saklanmaz.
- **Yerel veri:** veritabanı, yüklemeler ve yedekler yalnızca yerel diskte; `uploads/`, `backups/`, `.env` ve anahtar dosyaları HTTP üzerinden sunulmaz.
- **Dosya izinleri:** sunucu `umask 077` ile çalışır; gizli dosyalar sahibine özeldir.
- **Denetim izi:** kritik işlemler değiştirilemez (append-only) kayıt altına alınır.
- **Yedekleme:** günlük otomatik yedek, doğrulama tarafı ve bozuk yedek karantinası.
- **Ağ:** varsayılan olarak yalnızca yerel ağa açılır. İnternete açacaksanız TLS sonlandıran bir ters vekil ve güçlü şifre politikası kullanın.
- **Sırlar:** API anahtarları ve `.env` sürüm kontrolüne eklenmez; örnek değerler `.env.example` içinde yer alır.

## Komut satırı

```bash
python3 server.py --port 8080          # farklı port
python3 server.py --backup             # hemen yedek al ve doğrula
python3 server.py --verify-backups     # mevcut yedekleri doğrula
python3 server.py --restore backups/profesor-YYYYMMDD-HHMMSS.db
python3 server.py --reset-password     # yönetici şifresini yenile
```

Geri yükleme yalnızca sunucu kapalıyken yapılmalıdır. Yedekler `backups/` klasöründe tutulur ve `uploads/` arşiviyle birlikte doğrulanır.

### Ortam değişkenleri

`.env` dosyası (`.env.example` şablonundan kopyalanır) ve ortam değişkenleri:

| Değişken | Amaç |
| --- | --- |
| `PROFESOR_HOST` | Sunucunun dinleyeceği adres (varsayılan `0.0.0.0`) |
| `PROFESOR_PORT` | Varsayılan port (varsayılan `5173`) |
| `PROFESOR_DB_PATH` | Veritabanı yolu (varsayılan `profesor.db`) |
| `PROFESOR_BACKUP_DIR` | Yedek klasörü (varsayılan `backups`) |
| `PROFESOR_UPLOAD_DIR` | Yükleme klasörü (varsayılan `uploads`) |
| `PROFESOR_ADMIN_PASSWORD` | İlk kurulumda yönetici şifresini belirler |
| `PROFESOR_ADMIN_PATH` | Yönetici kimlik dosyası (varsayılan `admin.json`) |
| `PROFESOR_SAM_KEY_PATH` | İhale kaynağı anahtar dosyası (varsayılan `profesor-sam.json`) |
| `PROFESOR_SAM_API_KEY` | İhale kaynağı için sunucu tarafı API anahtarı |
| `PROFESOR_NO_LOOPS` | Arka plan döngülerini (yedek, ihale tarama) kapatır |

## Veri ve gizlilik

| Yol | İçerik |
| --- | --- |
| `profesor.db` | SQLite veritabanı (WAL modu) |
| `backups/` | Günlük yedekler ve doğrulama dosyaları |
| `uploads/` | Yüklenen belge ve fotoğraflar |
| `profesor-sam.json` | İsteğe bağlı ihale kaynağı anahtarı (varsa) |
| `admin-password.txt` | Yönetici şifresi (yalnızca yerel) |
| `.env` | Yerel yapılandırma ve sırlar |

Bu dosyaların tamamı `.gitignore` ile sürüm kontrolünün dışında tutulur.

- Platform telemetri veya reklam göndermez.
- Dış servis çağrıları yalnızca kullanıcı eylemiyle ve istek başına yapılır; arka planda toplu istek üretilmez.
- Parolalar PBKDF2 ile özetlenir; düz metin parola saklanmaz.

## Testler

```bash
python3 -m unittest discover -s tests -t .
```

Testler izole geçici veritabanları kullanır ve üretim verisine dokunmaz.

## Dizin yapısı

```
server.py             Python HTTP sunucusu, API ve SQLite şeması
seed_demo.py          Kurgusal demo veri üreticisi
index.html            Personel uygulaması (PWA)
admin.html            Yönetim paneli
app.js / admin.js     Arayüz mantığı
i18n.js               tr/en/pl sözlüğü
kb.js                 Yerel bilgi tabanı ve yanıt motoru
kb-process.js         Süreç dayanakları
kb-quality.js         Kalite dayanakları
sw.js                 Service worker ve önbellek
tests/                Birim testleri
tools/                Yardımcı araçlar (yük testi vb.)
assets/ icons/        Görseller ve uygulama simgeleri
```

## Lisans ve içerik

Kod **MIT Lisansı** ile yayımlanır; ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

Bu depoda hiçbir standart kuruluşunun telifli metni, madde çevirisi veya kişisel verisi bulunmaz. Şartname kayıtları ve standart referansları kullanıcı tarafından eklenir; ilgili metinlerin lisansı kullanıcıya aittir. Resmî standart metinleri her zaman yetkili yayıncılardan edinin. Depodaki demo kayıtlar kurgusaldır.

---

## English quickstart

**Profesör** is a local-first corporate memory and process management platform for general industrial production and operations centers. It bundles a digital assistant, corporate memory, operations and process tracking (quotation → work order → production route), technical consulting (specification library, gap matrix, FMEA, 8D/CAPA, calibration), a tender/opportunity scanner, OHS reporting, training and competency, an append-only audit trail, and backup verification.

**Requirements:** Python 3.9+ and a modern browser. No build step and no third-party Python packages.

```bash
cp .env.example .env         # optional configuration
python3 server.py            # http://localhost:5173
./start.command              # macOS launcher
```

The admin password is generated on first run and stored in `admin-password.txt`. Open `/admin.html` to sign in. Create a fictional demo dataset in a separate database with:

```bash
python3 seed_demo.py --db seed-demo.db
PROFESOR_DB_PATH=seed-demo.db python3 server.py
```

The demo staff password is `profesor123`. All runtime data (`profesor.db`, `backups/`, `uploads/`, `.env`, key files) stays local and is git-ignored. Run the tests with:

```bash
python3 -m unittest discover -s tests -t .
```

Licensed under the MIT License. No third-party standard text is redistributed; users are responsible for supplying licensed specification content. All demo records are fictional.
