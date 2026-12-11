import { buildReflection } from './yansima.js';

export function beyanUret({
  arac, amac, bolum, bicim, yzKullanildi = true, yansima = [], yansimaEkle = true, istemDokumu = '',
}) {
  const yansimaMetni = yansimaEkle ? buildReflection(yansima, { yzKullanildi }) : '';
  const yansimaEki = yansimaMetni ? `\n\n${yansimaMetni}` : '';
  if (!yzKullanildi) {
    return `Yapay zekâ kullanım beyanı\n\nBu çalışmada yapay zekâ kullanmadım.${yansimaEki}`;
  }
  const [ad, kullanim, yer] = [arac, amac, bolum].map(deger => deger.trim());
  if (![ad, kullanim, yer].every(Boolean)) throw new Error('Araç, amaç ve bölüm alanlarını doldurun.');
  const ek = yansimaEki + (istemDokumu.trim() ? `\n\nEk: İstem dökümü\n\n${istemDokumu.trim()}` : '');
  const kaynak = bicim === 'apa' ? ' ([Geliştirici], [Yıl])' : '';
  const amacMetni = /[.!?]$/.test(kullanim) ? kullanim : `${kullanim}.`;
  const govde = `Bu çalışmanın “${yer}” bölümünde ${ad}${kaynak} aracını şu amaçla kullandım: ${amacMetni} Nihai metnin ve çalışmanın sorumluluğu bana aittir.`;
  return bicim === 'apa'
    ? `Yapay zekâ kullanım açıklaması\n\n${govde}${ek}\n\nKaynakça (APA 7)\n[Geliştirici]. ([Yıl]). ${ad} [Araç türü]. [Araç URL’si]`
    : `Yapay zekâ kullanım beyanı\n\n${govde}${ek}`;
}
