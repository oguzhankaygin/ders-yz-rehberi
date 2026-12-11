import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beyanUret } from '../docs/lib/beyan.js';

const veri = { arac: ' Claude ', amac: 'yazım denetimi.', bolum: 'Giriş', bicim: 'genel' };

test('genel beyan alanları kırpar ve çift nokta eklemez', () => {
  assert.match(beyanUret(veri), /“Giriş” bölümünde Claude aracını.*yazım denetimi\. Nihai/);
});

test('APA biçimi düzenlenebilir metin içi atıf ve kaynakça ekler', () => {
  const sonuc = beyanUret({ ...veri, bicim: 'apa' });
  assert.match(sonuc, /Claude \(\[Geliştirici\], \[Yıl\]\)/);
  assert.match(sonuc, /APA 7/);
  assert.match(sonuc, /\[Araç URL’si\]/);
  assert.doesNotMatch(sonuc, /yer tutucuları doldurun/);
});

test('yalnızca boşluk içeren girdi reddedilir', () => {
  assert.throws(() => beyanUret({ ...veri, bolum: '  ' }), /doldurun/);
});

test('yansıma genel beyanda sona, APA biçiminde kaynakçadan önce eklenir', () => {
  const yansima = ['Verileri kendim topladım.', '', '', 'Yöntemi öğrendim.'];
  const son = 'Öğrenme yansıması\n\nKendi katkım: Verileri kendim topladım.\n\nÖğrendiklerim: Yöntemi öğrendim.';
  assert.equal(beyanUret({ ...veri, yansima }), beyanUret(veri) + '\n\n' + son);
  assert.ok(beyanUret({ ...veri, bicim: 'apa', yansima }).includes(son + '\n\nKaynakça'));
  assert.equal(beyanUret({ ...veri, yansima, yansimaEkle: false }), beyanUret(veri));
  assert.equal(beyanUret({ ...veri, yansima: ['  '] }), beyanUret(veri));
});

test('YZ kullanılmadığında araç bilgisi gerekmez ve yalnızca ilgili yanıtlar eklenir', () => {
  const yansima = ['Veri topladım', 'Düzenledim', 'Kontrol ettim'];
  assert.equal(beyanUret({ yzKullanildi: false, yansima }),
    'Yapay zekâ kullanım beyanı\n\nBu çalışmada yapay zekâ kullanmadım.\n\nÖğrenme yansıması\n\nKendi katkım: Veri topladım.');
});

test('isteğe bağlı istem dökümü beyan çıktısına eklenir ve eski çağrı aynı kalır', () => {
  const eski = 'Yapay zekâ kullanım beyanı\n\nBu çalışmanın “Giriş” bölümünde Claude aracını şu amaçla kullandım: yazım denetimi. Nihai metnin ve çalışmanın sorumluluğu bana aittir.';
  const istemDokumu = '1. [Dil ve yazım düzeltme] Yazım hatalarını düzelt.';
  assert.equal(beyanUret(veri), eski);
  assert.equal(beyanUret({ ...veri, istemDokumu: ' ' }), eski);
  assert.equal(beyanUret({ ...veri, istemDokumu }), eski + '\n\nEk: İstem dökümü\n\n' + istemDokumu);
  assert.ok(beyanUret({ ...veri, bicim: 'apa', istemDokumu }).includes(istemDokumu + '\n\nKaynakça'));
  assert.equal(beyanUret({ yzKullanildi: false, istemDokumu }), beyanUret({ yzKullanildi: false }));
});
