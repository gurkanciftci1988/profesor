// Profesör yerel dayanak kütüphanesi — süreç yönetimi.
// Metinler bu proje için özgün olarak yazılmıştır; üçüncü taraf yayınlardan alıntı içermez.
// Kurumlar kendi prosedür ve kayıtlarını yönetim panelinden ekler.

export const PROCESS_ENTRIES = [
  {
    id: 'surec-tasarimi',
    title: 'Süreç tasarımı ve sahipliği',
    category: 'Süreç',
    standards: ['Süreç Yönetimi'],
    tags: ['surec', 'akis', 'sorumlu', 'girdi', 'cikti', 'kontrol', 'sahip', 'adim'],
    summary: 'Her süreç; bir sahibi, tanımlı girdi ve çıktıları, adımları, kontrol noktaları ve ölçütleriyle tanımlanır.',
    points: [
      'Sürecin tek bir sahibi olur; sahip akışın bütünlüğünden ve performansından sorumludur.',
      'Girdi, adımlar, karar noktaları ve çıktı tek bir akış şemasında gösterilir; belirsizlik bırakılmaz.',
      'Kontrol noktaları, hata oluşmadan yakalama amacıyla sürecin kritik adımlarına yerleştirilir.',
      'Her adımın sorumlusu, süresi ve kullandığı kayıt tanımlanır.',
      'Süreç değişikliği yalnızca değişiklik yönetimi akışıyla yapılır; eski sürüm arşivlenir.'
    ]
  },
  {
    id: 'prosedur-talimat',
    title: 'Prosedür ve talimat yazımı',
    category: 'Süreç',
    standards: ['Doküman Kontrolü'],
    tags: ['prosedur', 'talimat', 'adim', 'sorumlu', 'kayit', 'revizyon', 'yayin'],
    summary: 'Prosedür; amacı, kapsamı, sorumluları, adımları ve ilgili kayıtları açık biçimde tanımlayan kısa bir dokümandır.',
    points: [
      'Amaç ve kapsam iki-üç cümleyi geçmez; prosedürün neyi kapsamadığı da yazılır.',
      'Adımlar emir kipiyle, numaralı ve tek anlamlı yazılır; her adımın sorumlusu belirtilir.',
      'Talimatlar prosedürün içine gömülmez; ayrı doküman olarak bağlanır.',
      'Her prosedürün revizyon numarası ve yürürlük tarihi bulunur.',
      'Yayın öncesi süreç sahibi ve ilgili birim onayı alınır.'
    ]
  },
  {
    id: 'dokuman-kayit',
    title: 'Doküman ve kayıt kontrolü',
    category: 'Süreç',
    standards: ['Doküman Kontrolü'],
    tags: ['dokuman', 'dokumantasyon', 'kayit', 'revizyon', 'arsiv', 'saklama', 'erisim'],
    summary: 'Dokümanlar yürürlükteki sürümleriyle erişilebilir olmalı; geçersiz sürümler karışmayacak biçimde ayrılır.',
    points: [
      'Her dokümanın kod, revizyon ve yürürlük tarihi tek bir kayıt defterinde izlenir.',
      'Yürürlükten kalkan sürümler arşivlenir ve kullanım alanlarından kaldırılır.',
      'Kayıtların saklama süresi ve sorumlusu tanımlanır; süre sonunda kontrollü şekilde bertaraf edilir.',
      'Kayda yapılan düzeltmeler silinmez; kim, ne zaman ve neden düzelttiği görünür olur.',
      'Erişim yetkisi görevle sınırlıdır; hassas kayıtlar ayrıca korunur.'
    ]
  },
  {
    id: 'talep-onay',
    title: 'Talep ve onay akışları',
    category: 'Süreç',
    standards: ['Onay Akışı'],
    tags: ['talep', 'onay', 'akis', 'yetki', 'sla', 'eskalasyon', 'bekleme'],
    summary: 'Talepler tek bir giriş noktasından açılır, tanımlı yetki seviyelerinde onaylanır ve bekleme süresi ölçülür.',
    points: [
      'Talep formu zorunlu alanları netleştirir; eksik talep geri gönderilir.',
      'Onay yetkisi tutar veya risk düzeyine göre kademelendirilir.',
      'Her adımın hedef süresi (SLA) ve süre aşımında devreye girecek eskalasyon kuralı tanımlıdır.',
      'Onay ve ret kararları gerekçesiyle birlikte kaydedilir.',
      'Açık talepler tek ekranda izlenir; yaşlanan talepler öne çıkarılır.'
    ]
  },
  {
    id: 'degisiklik-yonetimi',
    title: 'Değişiklik yönetimi',
    category: 'Süreç',
    standards: ['Değişiklik Yönetimi'],
    tags: ['degisiklik', 'revizyon', 'etki', 'risk', 'onay', 'geri', 'plan'],
    summary: 'Süreç, doküman veya sistem değişiklikleri etki analizi ve onayla yürürlüğe girer.',
    points: [
      'Değişiklik talebi gerekçe, kapsam ve etkilenen kayıtlarla açılır.',
      'Etki analizi; diğer süreçler, eğitimler ve kayıtlar üzerindeki sonuçları listeler.',
      'Riskli değişikliklerde pilot uygulama ve geri dönüş planı tanımlanır.',
      'Onaylanan değişiklik ilgili personele duyurulur ve eğitim ihtiyacı değerlendirilir.',
      'Yürürlük tarihi ve eski sürümün kapanışı kayda geçirilir.'
    ]
  },
  {
    id: 'performans-kpi',
    title: 'Süreç performansı ve KPI',
    category: 'Süreç',
    standards: ['Performans Ölçümü'],
    tags: ['performans', 'kpi', 'hedef', 'olcum', 'trend', 'sure', 'iyilestirme'],
    summary: 'Her kritik süreç için az sayıda, ölçülebilir ve sahibi belli göstergeler tanımlanır.',
    points: [
      'Gösterge; tanım, formül, veri kaynağı, hedef ve ölçüm sıklığıyla birlikte yazılır.',
      'Süre, hata oranı ve tekrar işlem gibi göstergeler trend olarak izlenir.',
      'Hedefin altında kalan göstergeler için iyileştirme aksiyonu açılır.',
      'Gösterge sayısı sınırlı tutulur; ölçülmeyen veri için gösterge tanımlanmaz.',
      'Sonuçlar dönemsel yönetim gözden geçirmesinde değerlendirilir.'
    ]
  }
];
