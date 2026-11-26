// Ülke bazlı şartname/standart sicili. Etiketler normalizeTag biçiminde (küçük harf, Türkçe
// karakterler sadeleştirilmiş) tutulur; eşleştirme birebir etiket karşılaştırmasıyla yapılır.

export const COUNTRIES = [
  {
    id: 'tr',
    tags: ['turkiye', 'turkey', 'turcja', 'tr'],
    name: { tr: 'Türkiye', en: 'Türkiye', pl: 'Turcja' },
    freq: 50,
    standards: [
      { id: 'TS EN ISO 9001', level: 'summary' },
      { id: 'TS ISO 45001', level: 'summary' },
      { id: 'TS EN ISO/IEC 17025', level: 'summary' },
      { id: 'CE uygunluk beyanı', level: 'full' },
      { id: 'TSE belgelendirme mevzuatı', level: 'full' }
    ],
    certs: ['CE', 'TSE'],
    note: {
      tr: 'Kalite yönetimi ISO 9001, iş sağlığı ve güvenliği ISO 45001 ile yürür; ölçüm laboratuvarları ISO/IEC 17025 kapsamında akredite edilir.',
      en: 'Quality management follows ISO 9001 and occupational safety ISO 45001; measurement laboratories are accredited under ISO/IEC 17025.',
      pl: 'Zarządzanie jakością wg ISO 9001, bezpieczeństwo pracy wg ISO 45001; laboratoria pomiarowe akredytowane wg ISO/IEC 17025.'
    }
  },
  {
    id: 'de',
    tags: ['almanya', 'germany', 'deutschland', 'niemcy', 'de'],
    name: { tr: 'Almanya', en: 'Germany', pl: 'Niemcy' },
    freq: 50,
    standards: [
      { id: 'DIN EN ISO 9001', level: 'summary' },
      { id: 'DIN EN 60204-1', level: 'summary' },
      { id: 'DIN VDE 0100', level: 'summary' },
      { id: 'DGUV Vorschrift 3', level: 'full' }
    ],
    certs: ['CE'],
    note: {
      tr: 'DIN EN 60204-1 makine elektrik donanımı, DIN VDE 0100 alçak gerilim tesisleri, DGUV Vorschrift 3 elektrikli iş ekipmanı periyodik kontrolünü düzenler.',
      en: 'DIN EN 60204-1 covers machine electrical equipment, DIN VDE 0100 low-voltage installations, and DGUV Vorschrift 3 periodic inspection of electrical equipment.',
      pl: 'DIN EN 60204-1 dotyczy wyposażenia elektrycznego maszyn, DIN VDE 0100 instalacji niskiego napięcia, DGUV Vorschrift 3 okresowych kontroli sprzętu elektrycznego.'
    }
  },
  {
    id: 'uk',
    tags: ['ingiltere', 'uk', 'birlesik krallik', 'united kingdom', 'england', 'wielka brytania', 'gb'],
    name: { tr: 'İngiltere', en: 'United Kingdom', pl: 'Wielka Brytania' },
    freq: 50,
    standards: [
      { id: 'BS EN ISO 9001', level: 'summary' },
      { id: 'BS 7671', level: 'summary' },
      { id: 'PUWER 1998', level: 'full' },
      { id: 'UKCA', level: 'full' }
    ],
    certs: ['UKCA'],
    note: {
      tr: 'UKCA işareti geçerli; BS 7671 elektrik tesisatı, PUWER 1998 iş ekipmanı güvenliğini düzenler.',
      en: 'UKCA marking applies; BS 7671 covers electrical installations and PUWER 1998 governs work equipment safety.',
      pl: 'Obowiązuje znak UKCA; BS 7671 dotyczy instalacji elektrycznych, PUWER 1998 bezpieczeństwa sprzętu roboczego.'
    }
  },
  {
    id: 'us',
    tags: ['abd', 'usa', 'us', 'amerika', 'united states', 'stany zjednoczone', 'america'],
    name: { tr: 'ABD', en: 'United States', pl: 'Stany Zjednoczone' },
    freq: 60,
    standards: [
      { id: 'ANSI/ESD S20.20', level: 'summary' },
      { id: 'NFPA 70 (NEC)', level: 'summary' },
      { id: 'OSHA 29 CFR 1910', level: 'full' },
      { id: 'ISO 9001', level: 'summary' }
    ],
    certs: ['UL', 'CSA'],
    note: {
      tr: 'ANSI/ESD S20.20 statik kontrol programını, NFPA 70 (NEC) elektrik tesisatını, OSHA 29 CFR 1910 işyeri güvenliğini düzenler; UL/CSA listeleme beklenir.',
      en: 'ANSI/ESD S20.20 covers static control, NFPA 70 (NEC) electrical installations, and OSHA 29 CFR 1910 workplace safety; UL/CSA listing is expected.',
      pl: 'ANSI/ESD S20.20 dotyczy kontroli elektrostatycznej, NFPA 70 (NEC) instalacji elektrycznych, OSHA 29 CFR 1910 bezpieczeństwa pracy; oczekiwany certyfikat UL/CSA.'
    }
  },
  {
    id: 'cn',
    tags: ['cin', 'china', 'chiny', 'cn'],
    name: { tr: 'Çin', en: 'China', pl: 'Chiny' },
    freq: 50,
    standards: [
      { id: 'GB/T 19001', level: 'summary' },
      { id: 'GB 5226.1', level: 'summary' },
      { id: 'CCC', level: 'full' }
    ],
    certs: ['CCC'],
    note: {
      tr: 'GB/T 19001 ISO 9001 tabanlı ulusal kabuldür; GB 5226.1 makine elektrik donanımını, CCC zorunlu belgelendirmeyi düzenler.',
      en: 'GB/T 19001 is the ISO 9001-based national adoption; GB 5226.1 covers machinery electrical equipment and CCC is the mandatory certification.',
      pl: 'GB/T 19001 to krajowa adopcja ISO 9001; GB 5226.1 dotyczy wyposażenia elektrycznego maszyn, CCC to obowiązkowa certyfikacja.'
    }
  },
  {
    id: 'in',
    tags: ['hindistan', 'india', 'indie', 'in'],
    name: { tr: 'Hindistan', en: 'India', pl: 'Indie' },
    freq: 50,
    standards: [
      { id: 'IS/ISO 9001', level: 'summary' },
      { id: 'IS 15885', level: 'summary' },
      { id: 'BIS QCO', level: 'summary' }
    ],
    certs: ['BIS'],
    note: {
      tr: 'BIS zorunlu belgelendirme (QCO) kapsamı belirleyici; IS/ISO 9001 kalite yönetimi çerçevesini verir.',
      en: 'BIS mandatory certification (QCO) governs the market; IS/ISO 9001 provides the quality management framework.',
      pl: 'Obowiązkowa certyfikacja BIS (QCO); IS/ISO 9001 określa ramy zarządzania jakością.'
    }
  },
  {
    id: 'sa',
    tags: ['suudi arabistan', 'saudi arabia', 'suudi', 'ksa', 'arabia saudyjska', 'sa'],
    name: { tr: 'Suudi Arabistan', en: 'Saudi Arabia', pl: 'Arabia Saudyjska' },
    freq: 60,
    standards: [
      { id: 'ISO 9001', level: 'summary' },
      { id: 'SASO / SABER', level: 'summary' },
      { id: 'IEC 60204-1', level: 'summary' }
    ],
    certs: ['SASO (SABER)'],
    note: {
      tr: 'SASO/SABER belgelendirmesi zorunlu; alıcı şartnamesi olarak IEC 60204-1 ve yerel iş güvenliği kuralları ayrıca uygulanır.',
      en: 'SASO/SABER certification is mandatory; IEC 60204-1 and local occupational safety rules apply as buyer specifications.',
      pl: 'Certyfikacja SASO/SABER jest obowiązkowa; IEC 60204-1 i lokalne przepisy BHP stosuje się jako specyfikację odbiorcy.'
    }
  },
  {
    id: 'ae',
    tags: ['bae', 'uae', 'emirlikler', 'emirates', 'zjednoczone emiraty', 'ae'],
    name: { tr: 'BAE', en: 'United Arab Emirates', pl: 'Zjednoczone Emiraty Arabskie' },
    freq: 50,
    standards: [
      { id: 'ISO 9001', level: 'summary' },
      { id: 'ESMA / ECAS', level: 'summary' },
      { id: 'IEC 60204-1', level: 'summary' }
    ],
    certs: ['ESMA (ECAS)'],
    note: {
      tr: 'ESMA/ECAS belgelendirmesi ve alıcı kurum şartnameleri geçerli; IEC 60204-1 makine elektrik donanımı için referanstır.',
      en: 'ESMA/ECAS certification and buyer specifications apply; IEC 60204-1 is the reference for machinery electrical equipment.',
      pl: 'Obowiązuje certyfikacja ESMA/ECAS i specyfikacje odbiorcy; IEC 60204-1 to referencja dla wyposażenia elektrycznego maszyn.'
    }
  },
  {
    id: 'eu',
    tags: ['ab', 'eu', 'avrupa birligi', 'european union', 'uniao europeia', 'ue'],
    name: { tr: 'Avrupa Birliği', en: 'European Union', pl: 'Unia Europejska' },
    freq: 50,
    standards: [
      { id: 'EN ISO 9001', level: 'full' },
      { id: 'Makine Emniyeti 2006/42/AT', level: 'full' },
      { id: 'EMC 2014/30/AB', level: 'full' },
      { id: 'Alçak Gerilim 2014/35/AB', level: 'full' }
    ],
    certs: ['CE'],
    note: {
      tr: 'Makine Emniyeti, EMC ve Alçak Gerilim direktifleri CE işaretinin temelini oluşturur; piyasa gözetimi ve uygunluk beyanı zorunludur.',
      en: 'The Machinery, EMC and Low Voltage directives underpin CE marking; market surveillance and a declaration of conformity are required.',
      pl: 'Dyrektywy maszynowa, EMC i niskonapięciowa stanowią podstawę oznakowania CE; wymagany nadzór rynku i deklaracja zgodności.'
    }
  }
];

export const COUNTRY_TAG_LIMIT = 2;

export function matchCountryTags(tags = []) {
  const found = [];
  const rest = [];
  for (const tag of tags) {
    const hit = COUNTRIES.find((c) => c.tags.includes(tag));
    if (hit && !found.some((c) => c.id === hit.id)) found.push(hit);
    else if (!hit) rest.push(tag);
  }
  const countries = found.slice(0, COUNTRY_TAG_LIMIT);
  const overflow = found.slice(COUNTRY_TAG_LIMIT);
  return { countries, rest, overflow };
}

export function countryName(country, lang = 'tr') {
  return country?.name?.[lang] || country?.name?.tr || country?.id || '';
}

export function countryStandardIds(countries = []) {
  return [...new Set(countries.flatMap((c) => c.standards.map((s) => s.id)))];
}

export function countryFreqs(countries = []) {
  return [...new Set(countries.map((c) => c.freq))].join(' / ');
}

export function countryCerts(countries = []) {
  return [...new Set(countries.flatMap((c) => c.certs))].join(' · ');
}

export function countryBlock(countries = []) {
  const blocks = countries.map((c) => {
    const standards = c.standards
      .map((s) => `${s.id}${s.level === 'full' ? ' (tam metin erişimi)' : ' (özet düzeyi)'}`)
      .join('; ');
    return [
      `### ${countryName(c)} · ${c.freq} Hz`,
      `Geçerli standart/şartname çerçevesi: ${standards}.`,
      `Sertifikasyon: ${c.certs.join(' · ')}.`,
      `Ulusal not: ${c.note.tr}`
    ].join('\n');
  });
  return [
    'ÜLKE ŞARTNAME BAĞLAMI',
    `Kullanıcı ülke seçti: ${countries.map((c) => countryName(c)).join(' + ')}.`,
    'Yanıtı bu ülkenin standart ve sertifikasyon çerçevesine göre ver. Ülkeye özgü zorunlu gereklilikleri açıkça belirt.',
    'Farklı bir ülke uygulamasına değineceksen bunu ayrı bir başlıkla ayır.',
    'Sayısal sınır değeri yalnızca erişilebilir metinden alıntılanıyorsa ver; aksi halde değer uydurma, doğrulanması gerektiğini söyle.',
    ...blocks
  ].join('\n');
}
