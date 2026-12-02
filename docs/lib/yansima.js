const metinler = {
  tr: {
    baslik: 'Öğrenme yansıması',
    girisler: ['Kendi katkım', 'YZ önerisini değerlendirmem', 'Doğrulama adımım', 'Öğrendiklerim', 'Bir sonraki çalışmam'],
  },
  en: {
    baslik: 'Learning reflection',
    girisler: ['My own contribution', 'How I assessed AI suggestions', 'How I verified the output', 'What I learned', 'What I would do differently'],
  },
};
const satirSonlari = '\r\n\u2028\u2029';

function etkinYanitlar(answers, yzKullanildi) {
  return metinler.tr.girisler.map((_, i) =>
    !yzKullanildi && (i === 1 || i === 2) ? '' : (answers[i] ?? '').trim());
}

export function buildReflection(answers, { lang = 'tr', yzKullanildi = true } = {}) {
  const { baslik, girisler } = metinler[lang];
  const paragraflar = etkinYanitlar(answers, yzKullanildi).flatMap((yanit, i) => {
    if (!yanit) return [];
    const metin = yanit.replace(/[\r\n\u2028\u2029]/g, (_, i) =>
      i > 0 && satirSonlari.includes(yanit[i - 1]) ? '' : ' ');
    return [`${girisler[i]}: ${metin}${/[.!?…]$/u.test(metin) ? '' : '.'}`];
  });
  return paragraflar.length ? [baslik, ...paragraflar].join('\n\n') : '';
}

export function yansimaUyarilari(answers, { yzKullanildi = true } = {}) {
  return etkinYanitlar(answers, yzKullanildi).map((yanit, i) => {
    if (i === 2 && yzKullanildi && !yanit) return 'Doğrulama adımını yazmak beyanını güçlendirir';
    if (yanit && yanit.length < 15) return 'Daha somut bir örnek yazabilirsin';
    return '';
  });
}
