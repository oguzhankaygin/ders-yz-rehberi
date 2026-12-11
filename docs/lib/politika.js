export function normalize(text) {
  return text.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')
    .normalize('NFC').replace(/\s+/g, ' ');
}

const kodYazma = 'Kod yazdırma';
const hataAyiklama = 'Kod hata ayıklama';
const sinav = 'Sınavda kullanım';
const raporTez = 'Rapor / tez bölümü yazdırma';

export const senaryolar = [
  ['Beyin fırtınası', /beyin firtina|fikir (?:asama|uret|gelistir)|brainstorm|ideation/],
  ['Konu anlama / açıklama isteme', /konu(?:yu)? (?:anla|acikla)|aciklama istem|kavram(?:lari)? (?:anla|acikla)|concept explanations?|understand(?:ing)? (?:a |the )?(?:topic|concept)/],
  ['Dil ve yazım düzeltme', /dil(?: ve)? yazim|dil (?:duzelt|bilgisi)|yazim (?:duzelt|kontrol)|imla|proofread|grammar|spelling/],
  ['Kaynak bulma', /kaynak (?:bul|ara|onerisi|onerileri)|literatur tara|find(?:ing)? (?:sources|references)|literature search/],
  [kodYazma, /kod (?:yaz|uret|olustur)|(?:yapay zekanin|yz['’]?nin) (?:yazdigi|urettigi) kodu?\b|\bkodu odeve ekle|code generation|generat\w{0,40} code|writ\w{0,40} code/],
  [hataAyiklama, /hata (?:ayikla|duzelt)|debug|\bhata\w{0,40} (?:mesaj\w{0,40} )?aciklat/],
  ['Metin yazdırma', /metin (?:yaz|uret|olustur)|text generation|generat\w{0,40} text|writ\w{0,40} (?:text|essays?)/],
  ['Çeviri', /ceviri|tercume|translat/],
  [sinav, /\bsinav(?:lar)?(?:da| esnasinda| sirasinda)\b|\bsinav(?:lar)?:|\bquiz(?:['’]?(?:de|lerde)\b| sirasinda|:)|\bfinal(?:lerde|de| sirasinda| esnasinda)\b|(?:during|in|on) (?:the |any |all )?(?:exams?|quiz(?:zes)?)\b|\b(?:exams?|quiz(?:zes)?):/],
  [raporTez, /\b(?:rapor|tez)\w{0,40}(?: bolum\w{0,40}| taslag\w{0,40}| metn\w{0,40})? (?:yaz|uret|olustur)|(?:report|thesis|dissertation) (?:writ|generat)|(?:writ|generat)\w{0,40} (?:a |the )?(?:(?:section|chapter)\w{0,40} (?:of|for) (?:a |the )?)?(?:report|thesis|dissertation)/],
].map(([ad, ifade]) => ({ ad, ifade }));

export const durumAdlari = {
  izinli: 'İzinli', kosullu: 'Koşullu', yasak: 'Yasak', belirsiz: 'Belirsiz',
};

const alistirmaKategorileri = [
  ['Veri analizi', /veri analiz|istatistiksel analiz|data analys|analy[sz]\w{0,40} data/],
  ['Görsel üretim', /gorsel (?:uret|olustur)|image generation|generat\w{0,40} images?/],
  ['Özetleme', /ozetle|ozet(?:ini)? (?:yaz|uret|olustur)|summari[sz]|summary generation/],
].map(([ad, ifade]) => ({ ad, ifade }));
export const kullanimKategorileri = [...senaryolar, ...alistirmaKategorileri];

const arac = /yapay zeka|\byz\b|chatgpt|\b(?:ai|genai|llm)s?\b|artificial intelligence|uretken model/;
const kapsam = /odev|proje|sinav|rapor|\bkod\w{0,40}|\btez\w{0,40}|assignment|project|\bexam|report|\b(?:code|coding)\b|thesis|dissertation|homework|quiz|\bfinal(?:lerde|de| sirasinda| esnasinda)\b/;
const degerlendirme = /odev|proje|assignment|project|homework|(?:rapor|tez)\w{0,40} (?:icin|uzerinde)|(?:rapor|tez)(?:da|de|larda|lerde)|(?:in|for|on) (?:the )?(?:reports?|thes[ei]s|dissertations?)/;
const genelOdev = /^(?:(?:tum |butun |her )?odev(?:lerde|lerdeki|de) (?:her turlu )?(?:uretken )?(?:yapay zeka|yz) (?:kullanimi |(?:araclarini |araclari )?(?:kullanabilirsiniz|kullanilabilir|kullanamazsiniz|kullanilamaz)\b)|(?:ai|genai|artificial intelligence)(?: tools?)?(?: use)? (?:is |are )?(?:not )?(?:permitted|allowed|forbidden|prohibited|banned) (?:in|on|for) (?:(?:all|any) )?(?:assignments|homework)\b)/;
const dolayliKullanim = /^(?:(?:bu|bunlarin|araclarin) kullanimi|(?:their|its|such|this) use|kaynak (?:onerisi|onerileri) icin kullanilabilir)\b/;
const yasakDegil = /yasak degil|yasaklanmamistir|(?:kopya|intihal) sayilmaz|not (?:prohibited|forbidden|banned)/;
const yasakIfadesi = /yasak|izin\w{0,40} (?:degil|verilmez|verilmem|verilmeyecek|yok)|kullanilamaz|kullanmayin|kullanilmamali|kullanmamal|(?:kopya|intihal)(?:dir| (?:sayil|olarak degerlendiril|teskil))|prohibit|forbidden|\bbanned\b|(?:not|never) (?:be )?(?:permitted|allowed)|(?:must not|may not|cannot) (?:be )?(?:us|submit\w{0,8})|constitutes (?:cheating|plagiarism)/;
const izin = /izin\w{0,40} (?:veril|var)|izinlidir|serbest|kullanilabilir|kullanabilirsiniz|\b(?:permitted|allowed|may use|may be used|can be used)\b/;
const izinGerekir = /\b(?:izin|onay) (?:almak |alinmasi )?(?:gerek\w{0,20}|zorunlu\w{0,20})\b|\b(?:requires? (?:prior )?(?:approval|permission)|(?:approval|permission) is required)\b/;
const kosul = /beyan|kaynak gost|fikir asama|attribution|disclos|acknowledg|provided that|as long as|subject to|kosul|sart|\bonly\b|\byalniz(?:ca)?\b|\bsadece\b|if (?:you|the|properly)/;
const zorunluluk = /zorunlu|gerek|mecbur|\w{1,40}malisiniz\b|\w{1,40}melisiniz\b|\bedilmelidir\b|\bmust\b|\brequired\b/;
const kaynakDogrulama = /\bkaynak\w{0,40}[^;.!?]{0,100}\bdogrula\w{0,40}\b/;

function cumleler(metin) {
  // Satırları ve cümleleri ayırırken kanıtı özgün yazımıyla sakla.
  return metin.split(/(?<=[.!?])\s+|\r?\n|\r/).map(cumle => cumle.trim()).filter(Boolean);
}

export function politikaTara(metin, { kategoriler = senaryolar, odevBaglami = false, alistirma = false } = {}) {
  const parcalar = cumleler(metin);
  const kurallar = [];
  let aracBaglami = false;
  for (const alinti of parcalar) {
    // Harfsiz satır ("-", "•", "1.") kural üretemez; pahalı normalleştirmeye sokma, bağlamı yine sıfırla.
    if (!/\p{L}/u.test(alinti)) {
      aracBaglami = false;
      continue;
    }
    const cumle = normalize(alinti);
    const aracVar = arac.test(cumle);
    const cumleKurallari = [];
    for (const kisim of cumle.split(/;|,? (?:(?:ancak|fakat|ama|but|however|whereas) |(?=except ))/)) {
      const parca = kisim.trim();
      const hedefler = kullanimKategorileri.filter(({ ifade }) => ifade.test(parca)).map(({ ad }) => ad);
      const araclaIlgili = aracVar || (aracBaglami && dolayliKullanim.test(parca));
      const sinirli = kapsam.test(parca);
      const olumsuz = (yasakIfadesi.test(parca) && !yasakDegil.test(parca))
        || ((hedefler.length > 0 || sinirli) && /^not (?:for|in|on|during)\b/.test(parca));
      const olumlu = (izin.test(parca) || (hedefler.length > 0 && /\byapilabilir\b/.test(parca)))
        && !yasakDegil.test(parca);
      const kosullu = kosul.test(parca);
      const kosulZorunlu = !olumsuz && (kosullu || kaynakDogrulama.test(parca)) && zorunluluk.test(parca);
      if (kosulZorunlu && !olumlu && !sinirli && !hedefler.length) {
        // Ayrı yazılan bir koşul, aynı cümledeki önceki iznin kapsamını devralır.
        const onceki = cumleKurallari.at(-1);
        if (onceki?.durum === 'izinli' || onceki?.durum === 'kosullu') {
          onceki.durum = 'kosullu';
          continue;
        }
      }
      if (!araclaIlgili) continue;
      let durum = 'belirsiz';
      if (olumsuz) {
        durum = 'yasak';
        if (!hedefler.length) {
          if (/\bkod\w{0,40}|\bcode\b|\bcoding\b/.test(parca)) hedefler.push(kodYazma, hataAyiklama);
          if (/\b(?:rapor|tez|report|thesis|dissertation)\w{0,40}/.test(parca)) hedefler.push(raporTez);
        }
      } else if (hedefler.length && izinGerekir.test(parca)) {
        durum = 'kosullu';
      } else if (olumlu) {
        const sinavSarti = hedefler.includes(sinav) && hedefler.length > 1;
        durum = kosullu || kosulZorunlu || sinavSarti || degerlendirme.test(parca) ? 'kosullu' : 'izinli';
      } else if (hedefler.length && /^except\b/.test(parca)) {
        const onceki = cumleKurallari.at(-1)?.durum;
        if (onceki === 'yasak') durum = 'kosullu';
        if (onceki === 'izinli' || onceki === 'kosullu') durum = 'yasak';
      }

      const odevGeneli = !hedefler.length && odevBaglami && genelOdev.test(parca);
      cumleKurallari.push({ alinti, hedefler, sinirli, durum, kosulZorunlu, odevGeneli });
    }
    kurallar.push(...cumleKurallari);
    aracBaglami = aracVar;
  }

  const genelKurallar = kurallar.filter(kural => !kural.sinirli && !kural.hedefler.length);
  const kapsamliKurallar = kurallar.filter(kural => kural.sinirli && !kural.hedefler.length);
  return kategoriler.map(({ ad }) => {
    const dogrudan = kurallar.filter(kural => kural.hedefler.includes(ad) || (ad !== sinav && kural.odevGeneli));
    const ozelHukumler = new Set(dogrudan.filter(kural => !kural.odevGeneli && kural.durum !== 'belirsiz').map(kural => kural.alinti));
    const senaryoKurallari = dogrudan.filter(kural =>
      !kural.odevGeneli || !ozelHukumler.has(kural.alinti) || kural.kosulZorunlu);
    const genelAdaylar = genelKurallar.filter(kural => !ozelHukumler.has(kural.alinti) || kural.kosulZorunlu);
    const genelIzin = alistirma && genelAdaylar.find(kural => kural.durum === 'izinli' || kural.durum === 'kosullu');
    const genelYasak = genelAdaylar.some(kural => kural.durum === 'yasak');
    const adaylar = [...senaryoKurallari, ...genelAdaylar.filter(kural =>
      !alistirma || genelYasak || (kural.durum !== 'izinli' && kural.durum !== 'kosullu'))];
    const etkin = adaylar.filter(kural => kural.durum !== 'belirsiz');
    const celiski = etkin.some(kural => kural.durum === 'yasak')
      && etkin.some(kural => kural.durum === 'izinli' || kural.durum === 'kosullu');
    const secilen = etkin.find(kural => kural.durum === 'kosullu') ?? etkin[0];
    const izinli = secilen?.durum === 'izinli' || secilen?.durum === 'kosullu';
    const kosullar = izinli ? adaylar.filter(kural => kural.kosulZorunlu) : [];
    if (izinli && ad !== sinav) {
      kosullar.push(...kapsamliKurallar.filter(kural => (!secilen.hedefler.length || kural.odevGeneli)
        && kural.alinti === secilen.alinti
        && (kural.durum === 'yasak' || kural.kosulZorunlu)));
    }
    const kapsamliKural = kapsamliKurallar.find(kural => kural.durum !== 'belirsiz' || kural.kosulZorunlu);
    const ekKanit = adaylar.find(kural => kural.kosulZorunlu || kural.hedefler.includes(ad));
    const kanitlar = celiski ? etkin : [secilen || genelIzin || kapsamliKural || ekKanit, ...kosullar].filter(Boolean);
    return {
      senaryo: ad,
      durum: celiski ? 'belirsiz' : kosullar.length ? 'kosullu' : secilen?.durum ?? 'belirsiz',
      alinti: [...new Set(kanitlar.map(kural => kural.alinti))],
      aciklama: celiski ? 'Metinde birbiriyle çelişebilen hükümler var.'
        : !secilen && genelIzin ? 'Bu senaryoya özel hüküm yok. Alıntı genel bir izin cümlesi.'
          : !secilen && kapsamliKural ? 'Alıntı belirli bir kapsamı düzenliyor. Bu senaryoya uygulanıp uygulanmadığını sorun.'
            : !secilen ? 'Bu senaryo için açık bir hüküm bulunamadı.' : '',
    };
  });
}

export function epostayaSorulariEkle(taslak, senaryolar) {
  if (!senaryolar.length) return taslak;
  const sorular = ['Şu durumlarda yapay zekâ kullanımına izin veriliyor mu?',
    ...senaryolar.map(senaryo => `- ${senaryo}`)].join('\n');
  const kapanis = '\n\nZaman ayırdığınız için teşekkür ederim.';
  const konum = taslak.lastIndexOf(kapanis);
  return konum === -1 ? `${taslak}\n\n${sorular}`
    : `${taslak.slice(0, konum)}\n\n${sorular}${taslak.slice(konum)}`;
}

export function epostaTaslagi(belirsiz, plan = '', senaryolar = []) {
  const kullanim = plan.trim() || belirsiz.join(', ');
  const taslak = [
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
  return epostayaSorulariEkle(taslak, senaryolar);
}
