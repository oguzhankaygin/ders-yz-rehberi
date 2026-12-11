import { normalize, senaryolar } from './politika.js';

export const istemTurleri = {
  fikir: 'Beyin fırtınası',
  kaynak: 'Kaynak ve bilgi arama',
  aciklama: 'Açıklama ve öğrenme',
  ozet: 'Özetleme',
  dil: 'Dil ve yazım düzeltme',
  ceviri: 'Çeviri',
  kod: 'Kod yazma',
  hata: 'Kod hata ayıklama',
  icerik: 'İçerik üretimi',
  veri: 'Veri analizi',
  diger: 'Diğer',
};

const sinir = 200;
const kisalt = metin => {
  const karakterler = Array.from(metin.slice(0, 602));
  return karakterler.length > 300 ? karakterler.slice(0, 299).join('') + '…' : metin;
};

const kullanici = /^(?:(you said|sen|kullanici|human|user|ben):|you said$)/u;
const asistan = /^(?:(chatgpt(?: said)?|asistan|assistant|claude|yz|gemini(?: said)?):|(chatgpt said|gemini said)$)/u;
const araclar = { chatgpt: 'ChatGPT', claude: 'Claude', gemini: 'Gemini' };

export function sohbetAyir(metin) {
  const satirlar = metin.split(/\r\n|[\n\r\u2028\u2029]/u);
  const istemler = [];
  const araclarBulundu = new Set();
  let tanindi = false;
  let kullaniciSirasi = false;
  let parcalar = [];
  let sinirAsildi = false;

  function ekle(parcalar) {
    const metin = parcalar.join('\n').trim();
    if (!metin) return;
    if (istemler.length === sinir) {
      sinirAsildi = true;
      return;
    }
    istemler.push({ metin: kisalt(metin), tur: istemSiniflandir(metin) });
  }

  for (const satir of satirlar) {
    const satirMetni = satir.trim();
    // Rol etiketleri kısadır. Uzun mesaj gövdelerini etiket ararken dönüştürme.
    const baslik = satirMetni.length > 16 ? satirMetni.slice(0, 16) + '…' : satirMetni;
    const etiket = baslik.toLocaleLowerCase('tr').replaceAll('ı', 'i');
    const ogrenci = kullanici.exec(etiket);
    const yanit = asistan.exec(etiket);
    const gemini = /^(?:show drafts|gemini)$/.test(etiket);
    if (ogrenci || yanit || gemini) {
      if (kullaniciSirasi || (!tanindi && gemini)) ekle(parcalar);
      tanindi = true;
      kullaniciSirasi = Boolean(ogrenci);
      parcalar = [];
      const arac = gemini ? 'Gemini' : araclar[(yanit?.[1] ?? yanit?.[2])?.split(' ')[0]];
      if (arac) araclarBulundu.add(arac);
      if (ogrenci) parcalar.push(satirMetni.slice(ogrenci[0].length).trimStart());
    } else if (kullaniciSirasi || !tanindi) {
      parcalar.push(satir);
    }
  }
  if (kullaniciSirasi) ekle(parcalar);
  if (!tanindi) {
    let paragraf = [];
    for (const satir of parcalar) {
      if (satir.trim()) paragraf.push(satir);
      else if (paragraf.length) {
        ekle(paragraf);
        paragraf = [];
      }
    }
    ekle(paragraf);
  }

  return { istemler, aracTahmini: [...araclarBulundu].join(', '), notOlarakIslendi: !tanindi, sinirAsildi };
}

const turKurallari = [
  ['dil', /\b(?:proofread\w{0,40}|grammar|spelling|paraphras\w{0,40}|rephrase\w{0,40}|(?:daha )?(?:akademik|resmi|akici|anlasilir) (?:hale getir\w{0,40}|yap\w{0,40})|yeniden ifade\w{0,40}|imla\w{0,40}|yazim\w{0,40} (?:hata\w{0,40}|denet\w{0,40}|kontrol\w{0,40}|duzelt\w{0,40})|dil(?: ve yazim)? (?:bilgisi|duzelt\w{0,40})|(?:cumle\w{0,40}|metn\w{0,40}|paragraf\w{0,40}) duzelt\w{0,40})\b/],
  ['hata', /\b(?:debug\w{0,40}|troubleshoot\w{0,40}|stack trace|traceback|\w{1,30}(?:error|exception)\b|(?:kod\w{0,40}|python|javascript) (?:hata\w{0,40}|calismiyor)|hata\w{0,40} (?:ayikla\w{0,40}|duzelt\w{0,40}|neden\w{0,40}|mesaj\w{0,40}|bul\w{0,40})|fix (?:the |this )?(?:bug|error|code)\w{0,40})\b/],
  ['ceviri', /\b(?:cevir\w{0,40}|tercume\w{0,40}|translat\w{0,40})\b/],
  ['ozet', /\b(?:ozetle\w{0,40}|(?:ozet|metn|metin|paragraf)\w{0,40} kisalt\w{0,40}|ozet\w{0,40} (?:cikar\w{0,40}|yaz\w{0,40})|summari[sz]\w{0,40}|(?:give|write|provide) (?:me )?(?:a |the )?(?:brief )?summary)\b/],
  ['fikir', /\b(?:brainstorm\w{0,40}|ideation|beyin firtina\w{0,40}|fikir\w{0,40} (?:uret\w{0,40}|oner\w{0,40}|bul\w{0,40}|gelistir\w{0,40})|(?:suggest|generate|give me) (?:\d{1,3} |some )?ideas)\b/],
  ['kaynak', /\b(?:(?:kaynak|makale|bilgi|referans)\w{0,40} (?:ara\w{0,40}|bul\w{0,40}|oner\w{0,40}|ver\w{0,40}|listele\w{0,40})|literatur tara\w{0,40}|literature search|look up|(?:find|suggest|search for) (?:academic |reliable |relevant |peer-reviewed )?(?:sources|references|papers|information))\b/],
  ['veri', /\b(?:veri\w{0,40} (?:analiz\w{0,40}|incele\w{0,40}|yorumla\w{0,40})|istatistiksel analiz|data analysis|analy[sz]\w{0,40} (?:this |the |my )?(?:data|dataset))\b/],
  ['aciklama', /\b(?:acikla\w{0,40}|anlat\w{0,40}|neden|nasil (?:yaz\w{0,40}|yap\w{0,40}|calis\w{0,40}|duzelt\w{0,40})|neyi yanlis|nerede hata|explain\w{0,40}|what (?:did i do wrong|is|are)|(?:how|why) (?:do|does|did|can|should|to)|help me understand)\b/],
  ['kod', /\b(?:(?:kod|fonksiyon|program|betik|sorgu)\w{0,40} (?:yaz(?:ar|in|abilir\w{0,40})?|uret\w{0,40}|olustur\w{0,40})|(?:write|generate|implement|create) (?:\w{1,24} ){0,4}(?:code|function|script|program|query))\b/],
  ['icerik', /\b(?:(?:paragraf|bolum|metin|metn|rapor|tez|makale|kompozisyon|deneme|giris|sonuc|taslak|taslag|odev|eposta|e-posta|hikaye)\w{0,40} (?:yaz(?:ar|in|iniz|abilir\w{0,40}|mani|manizi)?|uret\w{0,40}|olustur\w{0,40}|hazirla\w{0,40}|yap(?:ar|in|iniz|abilir\w{0,40})?)|(?:rapor|tez|makale|metin|paragraf|deneme|kompozisyon|odev)\w{0,10} (?:taslag|haline|formatin)\w{0,40} (?:donustur|cevir|getir)\w{0,40}|(?:write|draft|compose|generate|create) (?:\w{1,24} ){0,5}(?:paragraph|section|chapter|essay|text|report|thesis|introduction|conclusion|story|email|article))\b/],
];

export function istemSiniflandir(istem) {
  const metin = normalize(istem);
  return turKurallari.find(([, ifade]) => ifade.test(metin))?.[0] ?? 'diger';
}

const metinSenaryosu = senaryolar.find(({ ad }) => ad === 'Metin yazdırma');
const raporSenaryosu = senaryolar.find(({ ad }) => ad === 'Rapor / tez bölümü yazdırma');
const rapor = /\b(?:rapor|tez|report|thesis|dissertation)\w{0,40}\b/;

export function beyanTaslagi(istemler, { arac = '', taramaSatirlari = [], not = '' } = {}) {
  const sayilar = new Map();
  const ilgiliSenaryolar = new Set();
  const satirlar = [];
  for (const { metin, tur = istemSiniflandir(metin), haric = false } of istemler) {
    sayilar.set(tur, (sayilar.get(tur) ?? 0) + 1);
    if (tur === 'icerik') {
      ilgiliSenaryolar.add(metinSenaryosu.ad);
      if (rapor.test(normalize(metin))) ilgiliSenaryolar.add(raporSenaryosu.ad);
    }
    if (!haric) satirlar.push(`${satirlar.length + 1}. [${istemTurleri[tur]}] ${kisalt(metin)}`);
  }
  const amaclar = [...sayilar].filter(([tur]) => tur !== 'diger')
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tur]) => tur === 'dil' ? 'dil düzeltme' : istemTurleri[tur].toLocaleLowerCase('tr'));
  const amac = amaclar.length > 1 ? `${amaclar.slice(0, -1).join(', ')} ve ${amaclar.at(-1)}`
    : amaclar[0] ?? (istemler.length ? 'diğer kullanım' : '');
  const uyari = taramaSatirlari.filter(({ senaryo, durum }) =>
    ilgiliSenaryolar.has(senaryo) && (durum === 'yasak' || durum === 'kosullu'))
    .sort((a, b) => Number(b.durum === 'yasak') - Number(a.durum === 'yasak'))[0] ?? null;
  if (satirlar.length && not.trim()) satirlar.push(`\nÖğrenci notu: ${kisalt(not.trim())}`);
  return { arac, amac, icerikUretimiVar: sayilar.has('icerik'), istemSayisi: istemler.length, ek: satirlar.join('\n'), uyari };
}
