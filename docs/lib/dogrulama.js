export { dogrulamaIstemi, dogrulamaYanitiAyristir } from './claude.js';

export const iddiaSiniri = 60;
export const dogrulamaDurumlari = {
  bekliyor: 'Bekliyor',
  dogrulandi: 'Doğrulandı',
  yanlis: 'Yanlış · kullanmayacağım',
  dogrulanamadi: 'Doğrulanamadı · çıkaracağım',
  'gerek-yok': 'Doğrulama gerekmiyor',
};

const kisaltmalar = new Set(['vb.', 'vs.', 'örn.', 'dr.', 'prof.', 'doç.', 's.', 'yy.', 'ö.ö.', 'm.ö.', 'm.s.', 'vd.', 'bkz.']);
const madde = /^(?:[-*•]|\d{1,9}[.)])\s+/u;
const kaynakAdresi = /https?:\/\/[^\s<>]+|www\.[^\s<>]+|(?:doi:\s*)?10\.\d{4,9}\/[^\s<>]+/giu;
const atif = /\((?:\p{Lu}[\p{L}'’.-]{0,39}(?:[ \t]+(?:\p{Lu}[\p{L}'’.-]{0,39}|ve|vd\.)){0,5},[ \t]*)?(?:18|19|20|21)\d{2}[a-z]?\)/gu;
const yazarSonu = /(?:\p{Lu}[\p{L}'’-]{0,39}|\bvd\.)\s*$/u;

function* cumleler(satir) {
  let bas = 0;
  for (const eslesme of satir.matchAll(/[.!?]["'”’»)*_\]]{0,8}(?=\s|$)/gu)) {
    const son = eslesme.index + eslesme[0].length;
    if (eslesme[0] === '.') {
      const parca = satir.slice(Math.max(bas, son - 10), son);
      const sonSozcuk = parca.match(/[\p{L}.]+$/u)?.[0].toLocaleLowerCase('tr');
      if (kisaltmalar.has(sonSozcuk)) continue;
      if (/\d\.$/u.test(parca) && /^\s{1,8}yy\./iu.test(satir.slice(son, son + 12))) continue;
    }
    // "5. maddesi", "3. sınıf" gibi sıra sayıları ve küçük harfle süren metin cümleyi bitirmez.
    if (/^\s+\p{Ll}/u.test(satir.slice(son, son + 4))) continue;
    yield satir.slice(bas, son);
    bas = son;
  }
  if (bas < satir.length) yield satir.slice(bas);
}

function riskleriBul(metin) {
  let kaynak = false;
  const adreslerCikarildi = metin.replace(kaynakAdresi, () => {
    kaynak = true;
    return ' ';
  });
  const veri = adreslerCikarildi.replace(atif, (alinti, konum) => {
    if (/^\(\p{Lu}/u.test(alinti) || yazarSonu.test(adreslerCikarildi.slice(Math.max(0, konum - 60), konum))) {
      kaynak = true;
      return ' ';
    }
    return alinti;
  });
  const sozler = veri.toLocaleLowerCase('tr');
  const riskler = [];
  if (/\d|[%₺€$]/u.test(veri) || /(?<!\p{L})yüzde\s+(?:sıfır|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz)(?!\p{L})/u.test(sozler)) riskler.push('sayi');
  if (/\b(?:18|19|20|21)\d{2}\b|\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/u.test(veri)
    || /(?<![\d.,])\d{3,4}(?:['’]\p{L}+|\s+(?:yıl\p{L}*|senesi\p{L}*))(?!\p{L})/u.test(veri)
    || /(?<!\p{L})(?:M\.\s?Ö\.|M\.\s?S\.|MÖ|MS)(?!\p{L})|(?<!\p{L})\d+\.\s*(?:yüzyıl|yy\.)/u.test(veri)) riskler.push('tarih');
  if (kaynak || /(?:araştırma(?:sın)?a|uzmanlara|çalışma(?:sın)?a|rapor(?:un)?a|verilere)\s+göre/u.test(sozler)
    || /\p{Lu}\p{L}+['’]\p{L}*\s+göre(?!\p{L})/u.test(veri)) riskler.push('kaynak');
  const kelimeler = veri.matchAll(/\p{L}+/gu);
  kelimeler.next();
  for (const [kelime] of kelimeler) {
    if (/^\p{Lu}(?:\p{Ll}|\p{Lu})/u.test(kelime) && !/^(?:Dr|Prof|Doç|YZ|AI|APA|DOI|URL|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)$/u.test(kelime)) {
      riskler.push('ozel-ad');
      break;
    }
  }
  if (/(?<!\p{L})(?:kesinlikle|her zaman|asla|tüm|hiçbir|kanıtlanmıştır|bilimsel olarak)(?!\p{L})|%\s*100(?![\d.,])|(?<!\d)100\s*%/u.test(sozler)) riskler.push('kesinlik');
  if (/(?<!\p{L})(?:kanun|yönetmelik|madde|yasa)(?:[ıiuüaenlrdtmsk]{0,12})(?!\p{L})/u.test(sozler)) riskler.push('mevzuat');
  return riskler;
}

export function iddialaraAyir(metin) {
  const iddialar = [];
  let atilan = 0;
  let kodBlogunda = false;
  let kodEklendi = false;
  let kodSirasi;

  function ekle(metin, riskler) {
    if (iddialar.length === iddiaSiniri) {
      atilan++;
      return;
    }
    const yuksek = riskler.includes('kaynak') || riskler.includes('mevzuat') || riskler.includes('kesinlik')
      || (riskler.includes('sayi') && riskler.includes('tarih'));
    iddialar.push({ id: iddialar.length + 1, metin, riskler, oncelik: yuksek ? 'yuksek' : riskler.length ? 'orta' : 'dusuk' });
  }

  const satirlar = metin.split(/\r\n?|\n/u);
  for (const [i, satir] of satirlar.entries()) {
    const duz = satir.trim();
    if (/^```/u.test(duz)) {
      kodBlogunda = kodBlogunda ? !/^`{3,}$/u.test(duz) : true;
      if (!kodEklendi) {
        kodSirasi = iddialar.length;
        ekle('kod: çalıştırıp dene', ['kod']);
      }
      kodEklendi = true;
      continue;
    }
    if (kodBlogunda || !/\p{L}/u.test(duz) || /^#{1,6}(?:\s|$)/u.test(duz)) continue;
    const maddeIsareti = madde.exec(duz);
    if ((!maddeIsareti && !/[.!?]$/u.test(duz) && /^[ \t]{0,3}(?:={2,}|-{2,})[ \t]*$/u.test(satirlar[i + 1] ?? ''))
      || /^\d{4}\s*[-–]\s*\d{4}\s+(?:güz|bahar|yaz)\s+dönemi$/u.test(duz.toLocaleLowerCase('tr'))) continue;
    const icerik = maddeIsareti ? duz.slice(maddeIsareti[0].length) : duz;
    for (const parca of cumleler(icerik)) {
      const cumle = parca.trim();
      if (!cumle || /\?[!?]*["'”’»)*_\]]*$/u.test(cumle.slice(-16))) continue;
      const sozler = cumle.toLocaleLowerCase('tr');
      if (/^(?:merhaba|selam|umarım\s+(?:bu\s+)?yardımcı\s+ol\p{L}{0,12}|başka\s+(?:bir\s+)?soru\p{L}{0,12}|iyi\s+(?:günler|çalışmalar)|rica\s+ederim|teşekkür\s+ederim)(?!\p{L})/u.test(sozler)) continue;
      let adet = 0;
      for (const [kelime] of cumle.matchAll(/\S+/gu)) {
        if (/[\p{L}\p{N}]/u.test(kelime) && ++adet === 4) break;
      }
      if (adet < 4 || !/\p{L}/u.test(cumle)) continue;
      if (iddialar.length === iddiaSiniri) atilan++;
      else ekle(cumle, riskleriBul(cumle));
    }
  }
  if (kodSirasi === iddiaSiniri) {
    iddialar.pop();
    ekle('kod: çalıştırıp dene', ['kod']);
  }
  return Object.defineProperty(iddialar, 'atilan', { value: atilan });
}

const tekSatir = metin => metin.replace(/\s+/gu, ' ').trim();

export function dogrulamaOzeti(iddialar, durumlar, sinir = Infinity) {
  const sayilar = Object.fromEntries(Object.keys(dogrulamaDurumlari).map(durum => [durum, 0]));
  const kaynaklar = new Set();
  for (const { id } of iddialar) {
    const kayit = durumlar[id];
    const durum = Object.hasOwn(sayilar, kayit?.durum) ? kayit.durum : 'bekliyor';
    sayilar[durum]++;
    if (durum === 'dogrulandi' && typeof kayit.kaynak === 'string') {
      const kaynak = tekSatir(kayit.kaynak);
      if (kaynak) kaynaklar.add(kaynak.length > 80 ? `${kaynak.slice(0, 79).trimEnd()}…` : kaynak);
    }
  }
  const { dogrulandi, yanlis, dogrulanamadi, bekliyor } = sayilar;
  const bas = `YZ yanıtında incelediğim ${iddialar.length} iddiadan ${dogrulandi} tanesini doğruladım`;
  const son = [
    yanlis && `${yanlis} iddia yanlış çıktı ve kullanmadım.`,
    dogrulanamadi && `${dogrulanamadi} iddiayı doğrulayamadım ve metinden çıkardım.`,
    sayilar['gerek-yok'] && `${sayilar['gerek-yok']} iddia için doğrulama gerekmedi.`,
    bekliyor && `${bekliyor} iddianın kontrolü bekliyor.`,
  ].filter(Boolean).join(' ');
  const notlar = [];
  const kaynakBasligi = ' (kaynaklar: ';
  const bosluk = sinir - bas.length - son.length - kaynakBasligi.length - (son ? 3 : 2);
  let uzunluk = 0;
  for (const kaynak of kaynaklar) {
    uzunluk += kaynak.length + (notlar.length ? 2 : 0);
    if (uzunluk > bosluk) break;
    notlar.push(kaynak);
  }
  const ozet = `${bas}${notlar.length ? `${kaynakBasligi}${notlar.join(', ')})` : ''}.${son ? ` ${son}` : ''}`;
  return { sayilar, ozet, kisaltildi: notlar.length < kaynaklar.size };
}

export function kullanimKarari(durumlar, { aciklama, kontrol, politika } = {}) {
  const satirlar = Object.values(durumlar);
  let gerekce = '';
  if (!satirlar.length) gerekce = 'Önce yanıtı iddialara ayır.';
  else if (satirlar.some(({ durum }) => durum === 'yanlis')) gerekce = 'Yanlış iddiaları çıkarıp düzeltilmiş yanıtı yeniden incele.';
  else if (satirlar.some(({ durum, oncelik }) => durum === 'bekliyor' && oncelik === 'yuksek')) gerekce = 'Yüksek öncelikli iddiaların kontrolü bekliyor.';
  else if (satirlar.some(({ durum }) => durum === 'bekliyor')) gerekce = 'Bekleyen iddiaların durumunu belirle.';
  else if (politika !== 'evet') gerekce = 'Ders politikasının bu kullanıma izin verdiğini kontrol et.';
  else if (aciklama !== 'evet' || !kontrol?.trim()) gerekce = 'Yanıtı kendi sözlerinle açıkla ve neyi kontrol ettiğini yaz.';
  return gerekce
    ? { karar: 'Henüz kullanma', gerekce }
    : {
      karar: 'Kullanabilirsin (kaynak göster)',
      gerekce: satirlar.some(({ durum }) => durum === 'dogrulanamadi')
        ? 'Doğrulanamayan iddiaları metinden çıkar ve kullandığın kaynakları göster.'
        : 'Kullandığın kaynakları göster ve YZ kullanımını beyan et.',
    };
}
