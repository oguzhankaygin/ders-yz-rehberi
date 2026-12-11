import assert from 'node:assert/strict';
import test from 'node:test';
import { beyanTaslagi, istemSiniflandir, sohbetAyir } from '../docs/lib/sohbet.js';
import { politikaTara } from '../docs/lib/politika.js';
import { beyanUret } from '../docs/lib/beyan.js';

const bicimler = [
  ['You said:', 'ChatGPT said:', 'ChatGPT'],
  ['You said', 'ChatGPT said', 'ChatGPT'],
  ['Sen:', 'ChatGPT:', 'ChatGPT'],
  ['Kullanıcı:', 'Asistan:', ''],
  ['KULLANICI:', 'ASİSTAN:', ''],
  ['Human:', 'Assistant:', ''],
  ['User:', 'Claude:', 'Claude'],
  ['Ben:', 'YZ:', ''],
  ['You said:', 'Show drafts', 'Gemini'],
  ['User:', 'Gemini', 'Gemini'],
  ['You said', 'Gemini said', 'Gemini'],
];

for (const [kullanici, asistan, arac] of bicimler) {
  test(`sohbet biçimi ${kullanici} / ${asistan}`, () => {
    const sonuc = sohbetAyir([
      'Sohbet başlığı', kullanici, 'Kaynak bul.', 'Hakemli olsun.', asistan, 'Gizli yanıt',
      '', 'İkinci yanıt paragrafı', kullanici, 'Summarize this.', asistan, 'Başka bir yanıt',
    ].join('\r\n'));
    assert.deepEqual(sonuc.istemler, [
      { metin: 'Kaynak bul.\nHakemli olsun.', tur: 'kaynak' },
      { metin: 'Summarize this.', tur: 'ozet' },
    ]);
    assert.equal(sonuc.aracTahmini, arac);
    assert.equal(sonuc.notOlarakIslendi, false);
  });
}

test('Gemini etiketi ilk etiketsiz istemi yanıtın önünden alır', () => {
  const sonuc = sohbetAyir('Bu veriyi analiz et.\n\nShow drafts\nGemini\nYanıt');
  assert.deepEqual(sonuc.istemler, [{ metin: 'Bu veriyi analiz et.', tur: 'veri' }]);
  assert.equal(sonuc.aracTahmini, 'Gemini');
});

test('biçim tanınmazsa paragraflar nottur, yalnız yanıt içeren tanınmış sohbet boş döner', () => {
  const sonuc = sohbetAyir('Önce fikir önerisi aldım.\nSınıfta tartıştık.\n  \n Metni özetledim.');
  assert.deepEqual(sonuc.istemler.map(({ metin }) => metin), [
    'Önce fikir önerisi aldım.\nSınıfta tartıştık.', 'Metni özetledim.',
  ]);
  assert.equal(sonuc.notOlarakIslendi, true);
  assert.equal(sonuc.aracTahmini, '');
  assert.deepEqual(sohbetAyir('Claude: Bu kısım yanıttır.').istemler, []);
  assert.deepEqual(sohbetAyir('  \n  ').istemler, []);
});

test('istem türleri Türkçe ve İngilizce istekleri tanır', () => {
  const ornekler = [
    ['fikir', 'Araştırma fikirleri önerir misin?', 'Brainstorm possible topics.'],
    ['kaynak', 'Konuyla ilgili kaynakları bulabilir misin?', 'Find peer-reviewed sources.'],
    ['aciklama', 'Bu kavramı AÇIKLAR MISIN?', 'Help me understand regression.'],
    ['ozet', 'Bu çalışmayı özetler misin?', 'Summarize these notes.'],
    ['dil', 'Paragrafın yazım hatalarını düzelt.', 'Proofread this paragraph.'],
    ['ceviri', 'Bu paragrafı İngilizceye çevirir misin?', 'Translate this to English.'],
    ['kod', 'Bir Python fonksiyonu yazar mısın?', 'Write a Python function.'],
    ['hata', 'Python kodum çalışmıyor.', 'Debug this function.'],
    ['icerik', 'Yöntem bölümünü yazabilir misin?', 'Draft an introduction for my report.'],
    ['veri', 'Verileri analiz et.', 'Analyze the dataset.'],
    ['diger', 'Teşekkür ederim.', 'Thanks for your help.'],
  ];
  for (const [tur, ...istemler] of ornekler) {
    for (const istem of istemler) assert.equal(istemSiniflandir(istem), tur, istem);
  }
});

test('yazma hakkında soru, özetleme veya düzeltme içerik üretimi sayılmaz', () => {
  for (const istem of [
    'Bu paragrafı yazarken neyi yanlış yaptım?',
    'Bir giriş bölümü nasıl yazılır?',
    'How should I write a paragraph?',
    'Explain how to draft a report.',
  ]) assert.equal(istemSiniflandir(istem), 'aciklama', istem);
  assert.equal(istemSiniflandir('Write a summary of my report.'), 'ozet');
  assert.equal(istemSiniflandir('Proofread the paragraph I wrote.'), 'dil');
});

test('amaç sıklığı yansıtır ve ekten çıkarılan istem sayımda kalır', () => {
  const { istemler } = sohbetAyir('Fikir öner.\n\nFikir üret.\n\nYazım hatalarını düzelt.');
  istemler[0].haric = true;
  const sonuc = beyanTaslagi(istemler, { arac: 'Claude', not: 'Son seçimi kendim yaptım.' });
  assert.deepEqual(sonuc, {
    arac: 'Claude', amac: 'beyin fırtınası ve dil düzeltme',
    icerikUretimiVar: false, istemSayisi: 3, uyari: null,
    ek: '1. [Beyin fırtınası] Fikir üret.\n2. [Dil ve yazım düzeltme] Yazım hatalarını düzelt.\n\nÖğrenci notu: Son seçimi kendim yaptım.',
  });
});

test('politika bağlantısı yasak ve izin gerektiren üretimi uyarır, ilgisiz hükmü atlar', () => {
  const { istemler } = sohbetAyir('User: Giriş paragrafı yaz.\nClaude: Yanıt');
  for (const [politika, durum] of [
    ['Yapay zekâ ile metin yazdırma yasaktır.', 'yasak'],
    ['Yapay zekâ ile metin yazdırmak için öğretim elemanından izin gerekir.', 'kosullu'],
    ['AI text generation requires prior approval.', 'kosullu'],
    ['Yapay zekâ ile metin yazdırma serbesttir.', undefined],
    ['Yapay zekâ ile kod yazdırma yasaktır.', undefined],
    ['Yapay zekâ ile tez yazdırma yasaktır.', undefined],
  ]) {
    const taslak = beyanTaslagi(istemler, { taramaSatirlari: politikaTara(politika) });
    assert.equal(taslak.icerikUretimiVar, true);
    assert.equal(taslak.uyari?.durum, durum, politika);
  }
  const rapor = beyanTaslagi(sohbetAyir('Tezin giriş bölümünü yaz.').istemler, {
    taramaSatirlari: politikaTara('Yapay zekâ ile tez yazdırma yasaktır.'),
  });
  assert.equal(rapor.uyari?.senaryo, 'Rapor / tez bölümü yazdırma');
});

test('gerçekçi sohbetten forma ve eke yalnız seçilen öğrenci istemleri geçer', () => {
  const { istemler, aracTahmini } = sohbetAyir([
    'You said: Kent bahçeleri için araştırma fikirleri öner.',
    'ChatGPT said: Komşuluk ilişkileri ve sulama yöntemlerini inceleyebilirsin.',
    'You said: Bu paragrafı yazarken neyi yanlış yaptım?',
    'ChatGPT said: Örneklerini temaya bağla.',
    'You said: Yazım hatalarını düzelt. İletişim: kurgusal@example.test',
    'ChatGPT said: Metni paylaşabilir misin?',
  ].join('\n'));
  istemler[2].haric = true;
  const taslak = beyanTaslagi(istemler, { arac: aracTahmini });
  const beyan = beyanUret({ ...taslak, bolum: 'Giriş', istemDokumu: taslak.ek });
  assert.match(beyan, /“Giriş” bölümünde ChatGPT/);
  assert.match(beyan, /Ek: İstem dökümü\n\n1\. \[Beyin fırtınası\] Kent bahçeleri/);
  assert.match(beyan, /2\. \[Açıklama ve öğrenme\] Bu paragrafı yazarken/);
  assert.doesNotMatch(beyan, /Komşuluk|temaya bağla|example\.test|İçerik üretimi/);
});

test('200 istem sınırı ile 300 Unicode karakterlik kısaltma uygulanır', () => {
  const metin = '😀'.repeat(301);
  const satir = `Ben: ${metin}\nYZ: Yanıt\n`;
  const sonuc = sohbetAyir(satir.repeat(201));
  assert.equal(sonuc.istemler.length, 200);
  assert.equal(sonuc.sinirAsildi, true);
  assert.equal(sonuc.istemler[0].metin, '😀'.repeat(299) + '…');
  assert.equal(sohbetAyir(satir.repeat(200)).sinirAsildi, false);
});

test('100.000 karakterlik kötü niyetli girdiler 200 ms altında işlenir', () => {
  const girdiler = [
    'a'.repeat(100000), '{'.repeat(100000), '-\n'.repeat(50000),
    (' '.repeat(999) + 'a').repeat(100), ('kaynak' + 'x'.repeat(993) + ' ').repeat(100),
  ];
  for (const girdi of girdiler) {
    sohbetAyir(girdi);
    istemSiniflandir(girdi);
    const baslangic = performance.now();
    sohbetAyir(girdi);
    istemSiniflandir(girdi);
    const sure = performance.now() - baslangic;
    assert.ok(sure < 200, `${Math.round(sure)} ms`);
  }
});

test('şef regresyonları: hata adı, kısaltma, dönüştürme ve akademikleştirme', () => {
  const beklenen = {
    'Python kodumda IndexError alıyorum neden?': 'hata',
    'Tez özetimi kısalt': 'ozet',
    'Fikirlerimi bir rapor taslağına dönüştür': 'icerik',
    'Ödevimi yap': 'icerik',
    'Şu metni daha akademik hale getir': 'dil',
    'What is the margin of error here?': 'aciklama',
    'Bir deneme yaptım, sonucu nasıl yorumlarım?': 'diger',
  };
  for (const [istem, tur] of Object.entries(beklenen)) assert.equal(istemSiniflandir(istem), tur, istem);
});
