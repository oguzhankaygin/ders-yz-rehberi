export function beyanUret({ arac, amac, bolum, bicim }) {
  const [ad, kullanim, yer] = [arac, amac, bolum].map(deger => deger.trim());
  if (![ad, kullanim, yer].every(Boolean)) throw new Error('Araç, amaç ve bölüm alanlarını doldurun.');
  const kaynak = bicim === 'apa' ? ' ([Geliştirici], [Yıl])' : '';
  const amacMetni = /[.!?]$/.test(kullanim) ? kullanim : `${kullanim}.`;
  const govde = `Bu çalışmanın “${yer}” bölümünde ${ad}${kaynak} aracını şu amaçla kullandım: ${amacMetni} Nihai metnin ve çalışmanın sorumluluğu bana aittir.`;
  return bicim === 'apa'
    ? `Yapay zekâ kullanım açıklaması\n\n${govde}\n\nKaynakça (APA 7, yer tutucuları doldurun ve araç adını italik yazın)\n[Geliştirici]. ([Yıl]). ${ad} [Araç türü]. [Araç URL’si]`
    : `Yapay zekâ kullanım beyanı\n\n${govde}`;
}
