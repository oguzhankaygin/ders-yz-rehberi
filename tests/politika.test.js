import assert from 'node:assert/strict';
import { test } from 'node:test';
import { epostaTaslagi, normalize, politikaTara, senaryolar } from '../docs/lib/politika.js';
import { ornekler } from '../docs/ornekler/izlenceler.js';

const tara = (metin, sira) => politikaTara(metin)[sira];

test('Türkçe harfleri aramada normalleştirir ve kanıtı aynen korur', () => {
  assert.equal(normalize('İZİN IŞIĞI Üretken Yapay Zekâ'), 'izin isigi uretken yapay zeka');
  const cumle = 'ÜRETKEN  YAPAY ZEKÂ kullanımı  YASAKTIR!';
  assert.deepEqual(tara(`\r\n  ${cumle} \r\n`, 0).alinti, [cumle]);
});

test('kurgusal politikalar on senaryoyu sınıflandırır', () => {
  assert.equal(politikaTara(ornekler.yasak).length, 10);
  assert.ok(politikaTara(ornekler.yasak).every(satir => satir.durum === 'yasak'));
  assert.deepEqual(politikaTara(ornekler.kosullu).map(satir => satir.durum), [
    'kosullu', 'belirsiz', 'kosullu', 'belirsiz', 'yasak',
    'belirsiz', 'belirsiz', 'belirsiz', 'yasak', 'belirsiz',
  ]);
});

test('İngilizce izin ile aynı cümledeki sınav istisnasını ayırır', () => {
  const cumle = 'AI tools are permitted for brainstorming with attribution, but not during exams.';
  assert.equal(tara(cumle, 0).durum, 'kosullu');
  assert.equal(tara(cumle, 8).durum, 'yasak');
  assert.deepEqual(tara(cumle, 8).alinti, [cumle]);
  assert.equal(tara(cumle, 7).durum, 'belirsiz');
});

test('derse özel genel izin ile beyan zorunluluğunun kanıtlarını birleştirir', () => {
  const cumleler = ['AI tools are permitted.', 'Their use must be disclosed.'];
  const satir = tara(cumleler.join(' '), 3);
  assert.equal(satir.durum, 'kosullu');
  assert.deepEqual(satir.alinti, cumleler);
});

test('bağlamsız etik kelimeler, araç adı veya tek başına beyan kuralından izin/yasak çıkarmaz', () => {
  for (const metin of ['', 'Kopya ve intihal yasaktır.', 'ChatGPT bir araçtır.',
    'Yapay zekâ kullanımı beyan edilmek zorundadır.', 'AI tools are not prohibited.',
    'ChatGPT bu derste tanıtılacaktır. Sınavda hesap makinesi yasaktır.']) {
    assert.ok(politikaTara(metin).every(satir => satir.durum === 'belirsiz'), metin);
  }
});

test('ödev ve proje hükümlerini tüm ders senaryolarına genellemez', () => {
  const cumle = 'Ödevlerde ve projelerde yapay zekâ kullanımı yasaktır.';
  assert.equal(tara(cumle, 8).durum, 'belirsiz');
  assert.deepEqual(tara(cumle, 8).alinti, [cumle]);
  assert.equal(tara('AI tools are allowed for translation in assignments.', 7).durum, 'kosullu');
});

test('ödeve özgü yasak genel izni sınırlar', () => {
  const cumle = 'AI is permitted, but not for assignments.';
  assert.equal(tara(cumle, 0).durum, 'kosullu');
  assert.equal(tara(cumle, 8).durum, 'izinli');
  assert.deepEqual(tara(cumle, 0).alinti, [cumle]);
});

test('sınava hazırlığı sınav anındaki kullanımdan ayırır', () => {
  assert.equal(tara('AI tools are allowed to study for exams.', 8).durum, 'belirsiz');
  assert.equal(tara('AI tools are permitted for translation during exams.', 8).durum, 'kosullu');
});

test('kod ve tez kapsamındaki yasak ilgili senaryolara yansır', () => {
  assert.equal(tara('Kodda yapay zekâ kullanımı yasaktır.', 4).durum, 'yasak');
  assert.equal(tara('Kodda yapay zekâ kullanımı yasaktır.', 5).durum, 'yasak');
  assert.equal(tara('Tezlerde yapay zekâ kullanımı yasaktır.', 9).durum, 'yasak');
  assert.equal(tara('Tezlerde yapay zekâ kullanımı yasaktır.', 7).durum, 'belirsiz');
});

test('Türkçe ve İngilizce ifadeler belirli kullanım senaryolarını tanır', () => {
  const metinler = [
    'Beyin fırtınası için yapay zekâ kullanılabilir.',
    'Kavramları açıklamak için yapay zekâ kullanılabilir.',
    'AI tools may be used for proofreading.',
    'AI tools are allowed to find sources.',
    'AI tools are allowed for code generation.',
    'Hata ayıklamak için yapay zekâ kullanılabilir.',
    'Yapay zekâ ile metin yazdırmak serbesttir.',
    'AI translation is allowed.',
    'Sınavda yapay zekâ kullanımına izin verilir.',
    'AI tools may be used to generate a section of the thesis.',
  ];
  for (const [i, metin] of metinler.entries()) {
    const satir = tara(metin, i);
    assert.equal(satir.senaryo, senaryolar[i].ad);
    assert.equal(satir.durum, 'izinli', metin);
  }
});

test('yaygın Türkçe sınav, kod, hata, kavram ve kaynak ifadelerini tanır', () => {
  for (const kapsam of ['Sınav ve quizlerde', 'Quizlerde', 'Sınavlarda ve ödevlerde',
    'Ara sınav sırasında', 'Final sırasında', 'Ara sınav/final sırasında']) {
    const metin = `${kapsam} yapay zekâ kullanımı yasaktır.`;
    assert.equal(tara(metin, 8).durum, 'yasak', metin);
    assert.equal(tara(metin, 1).durum, 'belirsiz', metin);
  }
  for (const eylem of ['Yapay zekânın yazdığı kod', 'Yapay zekânın ürettiği kodu eklemek',
    'YZ’ye kod yazdırmak', 'Yapay zekâ ile hazırlanan kodu ödeve eklemek']) {
    const metin = `${eylem} yasaktır.`;
    assert.equal(tara(metin, 4).durum, 'yasak', metin);
    assert.equal(tara(metin, 5).durum, 'belirsiz', metin);
  }
  assert.equal(tara('Hatalarını açıklatmak için YZ kullanabilirsiniz.', 5).durum, 'izinli');
  assert.equal(tara('Konuyu anlamak için YZ kullanabilirsiniz.', 1).durum, 'izinli');
  assert.equal(tara('Kaynak önerileri için YZ kullanılabilir.', 3).durum, 'izinli');
});

test('çatışan kuralları kanıtlarıyla belirsiz işaretler', () => {
  const cumleler = ['Yapay zekâ kullanımı yasaktır.', 'Çeviri için yapay zekâ kullanılabilir.'];
  const satir = tara(cumleler.join('\n'), 7);
  assert.equal(satir.durum, 'belirsiz');
  assert.deepEqual(new Set(satir.alinti), new Set(cumleler));
});

test('aynı cümlede açıkça belirtilen istisnayı ilgili senaryoya uygular', () => {
  const cumle = 'AI tools are not permitted, except for proofreading.';
  assert.equal(tara(cumle, 2).durum, 'kosullu');
  assert.equal(tara(cumle, 7).durum, 'yasak');
  assert.equal(tara('Yapay zekâ kullanımı serbesttir ancak çeviri yasaktır.', 7).durum, 'yasak');
});

test('e-posta taslağı planı veya belirsiz senaryoları içerir', () => {
  assert.match(epostaTaslagi(['Çeviri'], ' Kod hatasını açıklatmak '), /Kod hatasını açıklatmak/);
  assert.match(epostaTaslagi(['Çeviri', 'Kaynak bulma']), /Çeviri, Kaynak bulma/);
});
