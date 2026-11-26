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
});

test('yalnızca boşluk içeren girdi reddedilir', () => {
  assert.throws(() => beyanUret({ ...veri, bolum: '  ' }), /doldurun/);
});
