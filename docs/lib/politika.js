export function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')
    .normalize('NFC').replace(/\s+/g, ' ');
}

const kodYazma = 'Kod yazdırma';
const hataAyiklama = 'Kod hata ayıklama';
const sinav = 'Sınavda kullanım';
const raporTez = 'Rapor / tez bölümü yazdırma';

export const senaryolar = [
  ['Beyin fırtınası', /beyin firtina|fikir (?:asama|uret|gelistir)|brainstorm|ideation/],
  ['Konu anlama / açıklama isteme', /konu(?:yu)? (?:anla|acikla)|aciklama istem|kavram(?:lari)? acikla|concept explanations?|understand(?:ing)? (?:a |the )?(?:topic|concept)/],
  ['Dil ve yazım düzeltme', /dil(?: ve)? yazim|dil (?:duzelt|bilgisi)|yazim (?:duzelt|kontrol)|imla|proofread|grammar|spelling/],
  ['Kaynak bulma', /kaynak (?:bul|ara)|literatur tara|find(?:ing)? (?:sources|references)|literature search/],
  [kodYazma, /kod (?:yaz|uret|olustur)|code generation|generat\w* code|writ\w* code/],
  [hataAyiklama, /hata (?:ayikla|duzelt)|debug/],
  ['Metin yazdırma', /metin (?:yaz|uret|olustur)|text generation|generat\w* text|writ\w* (?:text|essays?)/],
  ['Çeviri', /ceviri|tercume|translat/],
  [sinav, /sinav(?:lar)?(?:da| esnasinda| sirasinda)|\bsinav(?:lar)?:|(?:during|in|on) (?:the |any |all )?(?:exams?|quizzes)\b|\b(?:exams?|quizzes):/],
  [raporTez, /\b(?:rapor|tez)\w*(?: bolum\w*| taslag\w*| metn\w*)? (?:yaz|uret|olustur)|(?:report|thesis|dissertation) (?:writ|generat)|(?:writ|generat)\w* (?:a |the )?(?:(?:section|chapter)\w* (?:of|for) (?:a |the )?)?(?:report|thesis|dissertation)/],
].map(([ad, ifade]) => ({ ad, ifade }));

export const durumAdlari = {
  izinli: 'İzinli', kosullu: 'Koşullu', yasak: 'Yasak', belirsiz: 'Belirsiz',
};

const arac = /yapay zeka|\byz\b|chatgpt|\b(?:ai|genai|llm)s?\b|artificial intelligence|uretken model/;
const kapsam = /odev|proje|sinav|rapor|\bkod\w*|\btez\w*|assignment|project|\bexam|report|\b(?:code|coding)\b|thesis|dissertation|homework|quiz/;
const degerlendirme = /odev|proje|assignment|project|homework|(?:rapor|tez)\w* (?:icin|uzerinde)|(?:rapor|tez)(?:da|de|larda|lerde)|(?:in|for|on) (?:the )?(?:reports?|thes[ei]s|dissertations?)/;
const dolayliKullanim = /^(?:(?:bu|bunlarin|araclarin) kullanimi|(?:their|its|such|this) use)\b/;
const yasakDegil = /yasak degil|yasaklanmamistir|(?:kopya|intihal) sayilmaz|not (?:prohibited|forbidden|banned)/;
const yasakIfadesi = /yasak|izin\w* (?:degil|verilmez|verilmem|verilmeyecek|yok)|kullanilamaz|kullanmayin|kullanilmamali|kullanmamal|(?:kopya|intihal)(?:dir| (?:sayil|olarak degerlendiril|teskil))|prohibit|forbidden|\bbanned\b|(?:not|never) (?:be )?(?:permitted|allowed)|(?:must not|may not|cannot) (?:be )?us|constitutes (?:cheating|plagiarism)/;
const izin = /izin\w* (?:veril|var)|izinlidir|serbest|kullanilabilir|kullanabilirsiniz|\b(?:permitted|allowed|may use|may be used|can be used)\b/;
const kosul = /beyan|kaynak gost|fikir asama|attribution|disclos|acknowledg|provided that|as long as|subject to|kosul|sart|\bonly\b|\byalniz(?:ca)?\b|\bsadece\b|if (?:you|the|properly)/;

function cumleler(metin) {
  // Satırları ve cümleleri ayırırken kanıtı özgün yazımıyla sakla.
  return metin.split(/(?<=[.!?])\s+|\r?\n|\r/).map(cumle => cumle.trim()).filter(Boolean);
}

export function politikaTara(metin) {
  const parcalar = cumleler(metin);
  const kurallar = [];
  let aracBaglami = false;
  for (const alinti of parcalar) {
    const cumle = normalize(alinti);
    const aracVar = arac.test(cumle);
    const cumleKurallari = [];
    for (const kisim of cumle.split(/;|,?\s+(?:(?:ancak|fakat|ama|but|however|whereas)\s+|(?=except\s))/)) {
      const parca = kisim.trim();
      const hedefler = senaryolar.filter(({ ifade }) => ifade.test(parca)).map(({ ad }) => ad);
      if (!aracVar && !(aracBaglami && dolayliKullanim.test(parca))) continue;
      const sinirli = kapsam.test(parca);
      const olumsuz = (yasakIfadesi.test(parca) && !yasakDegil.test(parca))
        || ((hedefler.length > 0 || sinirli) && /^not (?:for|in|on|during)\b/.test(parca));
      const olumlu = izin.test(parca) && !yasakDegil.test(parca);
      const kosullu = kosul.test(parca);
      const beyanZorunlu = kosullu && /zorunlu|gerek|mecbur|must|required/.test(parca);
      let durum = 'belirsiz';
      if (olumsuz) {
        durum = 'yasak';
        if (!hedefler.length) {
          if (/\bkod\w*|\bcode\b|\bcoding\b/.test(parca)) hedefler.push(kodYazma, hataAyiklama);
          if (/\b(?:rapor|tez|report|thesis|dissertation)\w*/.test(parca)) hedefler.push(raporTez);
        }
      } else if (olumlu) {
        const sinavSarti = hedefler.includes(sinav) && hedefler.length > 1;
        durum = kosullu || sinavSarti || degerlendirme.test(parca) ? 'kosullu' : 'izinli';
      } else if (hedefler.length && /^except\b/.test(parca)) {
        const onceki = cumleKurallari.at(-1)?.durum;
        if (onceki === 'yasak') durum = 'kosullu';
        if (onceki === 'izinli' || onceki === 'kosullu') durum = 'yasak';
      }

      cumleKurallari.push({ alinti, hedefler, sinirli, durum, beyanZorunlu });
    }
    kurallar.push(...cumleKurallari);
    aracBaglami = aracVar;
  }

  const genelKurallar = kurallar.filter(kural => !kural.sinirli && !kural.hedefler.length);
  const kapsamliKurallar = kurallar.filter(kural => kural.sinirli && !kural.hedefler.length);
  return senaryolar.map(({ ad }) => {
    const dogrudan = kurallar.filter(kural => kural.hedefler.includes(ad));
    const ozelHukumler = new Set(dogrudan.filter(kural => kural.durum !== 'belirsiz').map(kural => kural.alinti));
    const adaylar = [...dogrudan, ...genelKurallar.filter(kural => !ozelHukumler.has(kural.alinti) || kural.beyanZorunlu)];
    const etkin = adaylar.filter(kural => kural.durum !== 'belirsiz');
    const celiski = etkin.some(kural => kural.durum === 'yasak')
      && etkin.some(kural => kural.durum === 'izinli' || kural.durum === 'kosullu');
    const secilen = etkin.find(kural => kural.durum === 'kosullu') ?? etkin[0] ?? adaylar[0];
    const izinli = secilen?.durum === 'izinli' || secilen?.durum === 'kosullu';
    const kosullar = izinli ? adaylar.filter(kural => kural.beyanZorunlu) : [];
    if (izinli && ad !== sinav) {
      kosullar.push(...kapsamliKurallar.filter(kural => kural.durum === 'yasak' || kural.beyanZorunlu));
    }
    const kapsamliKural = kapsamliKurallar.find(kural => kural.durum !== 'belirsiz' || kural.beyanZorunlu);
    const kanitlar = celiski ? etkin : [secilen ?? kapsamliKural, ...kosullar].filter(Boolean);
    return {
      senaryo: ad,
      durum: celiski ? 'belirsiz' : kosullar.length ? 'kosullu' : secilen?.durum ?? 'belirsiz',
      alinti: [...new Set(kanitlar.map(kural => kural.alinti))],
      aciklama: celiski ? 'Metinde birbiriyle çelişebilen hükümler var.'
        : !secilen && kapsamliKural ? 'Alıntı belirli bir kapsamı düzenliyor. Bu senaryoya uygulanıp uygulanmadığını sorun.'
          : secilen?.durum === 'belirsiz' || !secilen ? 'Bu senaryo için açık bir hüküm bulunamadı.' : '',
    };
  });
}

export function epostaTaslagi(belirsiz, plan = '') {
  const kullanim = plan.trim() || belirsiz.join(', ');
  return [
    'Konu: Derste yapay zekâ kullanımı hakkında',
    '',
    'Merhaba Hocam,',
    '',
    'Dersinizin yapay zekâ politikasına uygun hareket etmek istiyorum.',
    kullanim ? `Özellikle şu kullanımın izinli olup olmadığını öğrenebilir miyim? ${kullanim}` : '',
    'İzin veriliyorsa hangi koşullara uymam ve kullanımı nasıl beyan etmem gerekir?',
    '',
    'Zaman ayırdığınız için teşekkür ederim.',
    'Saygılarımla,',
    '[Ad Soyad]',
  ].filter((satir, i) => satir || i !== 5).join('\n');
}
