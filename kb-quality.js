// Profesör yerel dayanak kütüphanesi — kalite ve uygunluk.
// Metinler bu proje için özgün olarak yazılmıştır; üçüncü taraf yayınlardan alıntı içermez.

export const QUALITY_ENTRIES = [
  {
    id: 'uygunsuzluk-yonetimi',
    title: 'Uygunsuzluk ve sapma yönetimi',
    category: 'Kalite',
    standards: ['Uygunsuzluk Yönetimi'],
    tags: ['uygunsuzluk', 'sapma', 'kayit', 'karantina', 'kapatma', 'sorumlu', 'siniflandirma'],
    summary: 'Uygunsuzluk kaydı; ne olduğunu, hangi süreç veya kayda etki ettiğini ve sorumlusunu açıkça tanımlar.',
    points: [
      'Kayıt açılırken uygunsuzluk tipi, etkilenen kayıt ve şiddet sınıflandırması belirtilir.',
      'Düzeltici faaliyet gerekip gerekmediği kayıt üzerinde karara bağlanır.',
      'Etkilenen ürün veya kayıt, karar verilene kadar karantinada tutulur.',
      'Kapanış; gerekçe ve kanıt olmadan yapılmaz, açık bağlı kayıt varsa engellenir.',
      'Benzer kayıtlar birbirine bağlanır; tekrar eden uygunsuzluklar ayrıca analiz edilir.'
    ]
  },
  {
    id: 'duzeltici-faaliyet',
    title: 'Düzeltici faaliyet (DÖF/CAPA)',
    category: 'Kalite',
    standards: ['Düzeltici Faaliyet'],
    tags: ['duzeltici', 'capa', 'faaliyet', 'kok', 'neden', 'aksiyon', 'dogrulama', 'etkinlik'],
    summary: 'Düzeltici faaliyet, kök nedeni ortadan kaldırarak sorunun tekrarını önlemeyi amaçlar.',
    points: [
      'Önce acil kontrol uygulanır; ardından kök neden analizi yapılır.',
      'Aksiyon, kök nedeni hedefler; belirtiyi maskeleyen geçici çözüm tek başına yeterli sayılmaz.',
      'Her aksiyonun sorumlusu ve hedef tarihi yazılır.',
      'Uygulama sonrası etkinlik doğrulanır; sonuç kanıtla desteklenir.',
      'Etkin olmayan aksiyon yeniden açılır; gerekirse 8D gibi yapılandırılmış yönteme geçilir.'
    ]
  },
  {
    id: 'kok-neden-analizi',
    title: 'Kök neden analizi',
    category: 'Kalite',
    standards: ['Kök Neden Analizi'],
    tags: ['kok', 'neden', 'analiz', 'balik', 'ishikawa', 'bes', 'neden', 'veri'],
    summary: 'Kök neden analizi, belirti ile neden arasındaki farkı ayırır ve tekrarlayan sorunun kaynağını bulur.',
    points: [
      'Önce sorun tek cümlelik, ölçülebilir bir tanımla yazılır.',
      'Nedenler insan, yöntem, makine, malzeme, ölçüm ve çevre başlıklarında toplanabilir.',
      'Her neden veri veya gözlemle doğrulanır; varsayım kök neden sayılmaz.',
      'En olası nedenler deney veya veriyle test edilir.',
      'Seçilen kök neden, düzeltici faaliyetin hedefi olur.'
    ]
  },
  {
    id: 'risk-fmea',
    title: 'Risk değerlendirmesi ve FMEA',
    category: 'Kalite',
    standards: ['Risk Değerlendirmesi'],
    tags: ['risk', 'fmea', 'rpn', 'siddet', 'olasilik', 'fark', 'onlem', 'kontrol'],
    summary: 'Risk değerlendirmesi; olayın olasılığı ile etkisini birlikte ele alır ve öncelikli aksiyonları belirler.',
    points: [
      'Her risk için şiddet, olasılık ve tespit edilebilirlik ayrı ayrı puanlanır.',
      'Öncelik sırası yalnızca toplam puana bırakılmaz; yüksek şiddetli riskler ayrıca ele alınır.',
      'Mevcut kontroller yazılır; kontrolün gerçekten çalıştığı doğrulanır.',
      'Her aksiyonun sorumlusu, süresi ve beklenen etkisi kayda geçirilir.',
      'Risk puanı, aksiyon sonrası yeniden değerlendirilir.'
    ]
  },
  {
    id: 'ic-denetim',
    title: 'İç denetim ve tetkik',
    category: 'Denetim',
    standards: ['İç Denetim'],
    tags: ['denetim', 'tetkik', 'bulgu', 'kanit', 'plan', 'gozden', 'gecirme', 'tarafsizlik'],
    summary: 'İç denetim, sürecin tanımlandığı gibi işleyip işlemediğini kanıt üzerinden değerlendirir.',
    points: [
      'Denetim planı; kapsam, ölçüt, tarih ve denetçi atamasını içerir.',
      'Denetçi kendi yürüttüğü işi denetlemez.',
      'Bulgular; kanıt, ölçüt ve sonuç ilişkisiyle yazılır.',
      'Her bulgu için düzeltici faaliyet açılır ve kapanışı izlenir.',
      'Sonuçlar yönetim gözden geçirmesine girdi olur.'
    ]
  },
  {
    id: 'egitim-yetkinlik',
    title: 'Eğitim ve yetkinlik yönetimi',
    category: 'İnsan',
    standards: ['Yetkinlik Yönetimi'],
    tags: ['egitim', 'yetkinlik', 'matris', 'sinav', 'sertifika', 'gorev', 'ihtiyac', 'degerlendirme'],
    summary: 'Yetkinlik, görevin gerektirdiği bilgi ve becerinin ölçülebilir biçimde karşılanmasıdır.',
    points: [
      'Her görev için gerekli yetkinlikler ve hedef seviye tanımlanır.',
      'Yetkinlik matrisi kişi ile görev gereksinimini karşılaştırır.',
      'Eğitim ihtiyacı; matristeki boşluk, uygunsuzluk ve değişikliklerden doğar.',
      'Eğitim sonunda ölçme yapılır; başarı ölçütü önceden belirtilir.',
      'Sertifika ve geçerlilik süreleri izlenir; süresi dolan yetkinlik askıya alınır.'
    ]
  },
  {
    id: 'tedarikci-degerlendirme',
    title: 'Tedarikçi değerlendirmesi',
    category: 'Kalite',
    standards: ['Tedarikçi Değerlendirme'],
    tags: ['tedarikci', 'degerlendirme', 'skor', 'kalite', 'teslimat', 'uygunsuzluk', 'onay'],
    summary: 'Tedarikçi performansı; kalite, teslimat ve iş birliği ölçütleriyle düzenli olarak puanlanır.',
    points: [
      'Değerlendirme ölçütleri ve ağırlıkları önceden tanımlanır.',
      'Puan; gelen kalite, uygunsuzluk ve teslimat verisinden hesaplanır.',
      'Eşiğin altında kalan tedarikçi için iyileştirme planı istenir.',
      'Kritik tedarikçiler için yerinde denetim planlanabilir.',
      'Onaylı tedarikçi listesi güncel tutulur.'
    ]
  }
];
