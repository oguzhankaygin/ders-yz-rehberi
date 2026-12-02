import assert from 'node:assert/strict';
import { test } from 'node:test';
import { performance } from 'node:perf_hooks';
import { buildReflection, yansimaUyarilari } from '../docs/lib/yansima.js';

test('yalnızca dolu yanıtları ayrı paragraflara ekler ve iç boşlukları korur', () => {
  assert.equal(buildReflection(['  Veriyi  kendim topladım\r\n\nve inceledim  ', ' \t', '', 'Yeni bir yöntem öğrendim.']),
    'Öğrenme yansıması\n\nKendi katkım: Veriyi  kendim topladım ve inceledim.\n\nÖğrendiklerim: Yeni bir yöntem öğrendim.');
  assert.equal(buildReflection([' ', '\r\n', '', '', '']), '');
});

test('İngilizce başlık ve giriş ifadesi öğrencinin yanıtını çevirmeden eklenir', () => {
  assert.equal(buildReflection(['Verileri topladım.'], { lang: 'en' }),
    'Learning reflection\n\nMy own contribution: Verileri topladım.');
});

test('YZ kullanılmadıysa ikinci ve üçüncü yanıtları atlar', () => {
  const secenekler = { yzKullanildi: false };
  assert.equal(buildReflection(['', 'Yanıt 2', 'Yanıt 3'], secenekler), '');
  assert.equal(buildReflection(['1', '2', '3', '4', '5'], secenekler),
    'Öğrenme yansıması\n\nKendi katkım: 1.\n\nÖğrendiklerim: 4.\n\nBir sonraki çalışmam: 5.');
});

test('HTML işaretlerini düz metin olarak korur', () => {
  assert.equal(buildReflection(['<script>alert("örnek")</script>']),
    'Öğrenme yansıması\n\nKendi katkım: <script>alert("örnek")</script>.');
});

test('uyarılar yalnızca kısa dolu yanıtlara ve gereken doğrulama adımına eklenir', () => {
  const yanitlar = ['  Kısa  ', 'Az', ' \n ', 'Tam 15 karakter', ''];
  assert.deepEqual(yansimaUyarilari(yanitlar), [
    'Daha somut bir örnek yazabilirsin',
    'Daha somut bir örnek yazabilirsin',
    'Doğrulama adımını yazmak beyanını güçlendirir', '', '',
  ]);
  assert.deepEqual(yansimaUyarilari(yanitlar, { yzKullanildi: false }), [
    'Daha somut bir örnek yazabilirsin', '', '', '', '',
  ]);
  assert.equal(yansimaUyarilari(['', '', 'Kontrol ettim'])[2], 'Daha somut bir örnek yazabilirsin');
});

test('100 KB boyutundaki zor girdiler 200 ms altında işlenir', () => {
  const girdiler = ['x'.repeat(100000), '{'.repeat(100000), '-\n'.repeat(50000),
    ' '.repeat(99996) + 'veri', 'x' + ' '.repeat(99998) + 'y'];
  for (const girdi of girdiler) {
    const baslangic = performance.now();
    const sonuc = buildReflection([girdi]);
    const uyarilar = yansimaUyarilari([girdi]);
    const sure = performance.now() - baslangic;
    assert.ok(sure < 200, `100 KB girdi ${sure.toFixed(1)} ms sürdü`);
    assert.ok(sonuc.startsWith('Öğrenme yansıması'));
    assert.equal(uyarilar.length, 5);
  }
});

test('soru veya ünlemle biten yanıta nokta eklenmez', () => {
  const metin = buildReflection(['Kendim mi yazdım? Evet!', '', '', 'Kaynak kontrolünü…']);
  assert.match(metin, /Evet!\n/u);
  assert.match(metin, /kontrolünü…$/u);
});
