import { durumAdlari, epostayaSorulariEkle, epostaTaslagi, politikaTara } from './lib/politika.js';
import { alistirmaPromptUret, alistirmaYanitiDogrula, promptUret, yanitDogrula } from './lib/claude.js';
import { alistirmaSec, kararAdlari, skorOzeti } from './lib/senaryolar.js';
import { beyanUret } from './lib/beyan.js';
import { beyanTaslagi, istemTurleri, sohbetAyir } from './lib/sohbet.js';
import { yansimaUyarilari } from './lib/yansima.js';
import {
  dogrulamaDurumlari, dogrulamaIstemi, dogrulamaOzeti, dogrulamaYanitiAyristir, iddialaraAyir, kullanimKarari,
} from './lib/dogrulama.js';
import { ornekler } from './ornekler/izlenceler.js';

const el = id => document.getElementById(id);
const politika = el('politika');
const plan = el('plan');
const taramaSonuc = el('tarama-sonuc');
const yanitSonuc = el('yanit-sonuc');
let taramaSatirlari = [];
let claudeSatirlari = [];
let sonEpostaTaslagi = '';
let dosyaOkuma = 0;
let alistirma = [];
const alistirmaCevaplari = new Map();
let epostaSorulari = [];
const alistirmaForm = el('alistirma-form');
const alistirmaSonuc = el('alistirma-sonuc');

function ekle(ebeveyn, etiket, metin) {
  const oge = document.createElement(etiket);
  if (metin !== undefined) oge.textContent = metin;
  ebeveyn.append(oge);
  return oge;
}

function tabloGoster(ebeveyn, baslik, satirlar) {
  const kapsayici = ekle(ebeveyn, 'div');
  kapsayici.className = 'tablo-kapsayici';
  kapsayici.tabIndex = 0;
  kapsayici.setAttribute('role', 'region');
  kapsayici.setAttribute('aria-label', baslik);
  const tablo = ekle(kapsayici, 'table');
  ekle(tablo, 'caption', baslik);
  const baslikSatiri = ekle(ekle(tablo, 'thead'), 'tr');
  for (const ad of ['Senaryo', 'Durum', 'Politikadan alıntı ve açıklama']) {
    ekle(baslikSatiri, 'th', ad).scope = 'col';
  }
  const govde = ekle(tablo, 'tbody');
  for (const { senaryo, durum, alinti, aciklama } of satirlar) {
    const satir = ekle(govde, 'tr');
    ekle(satir, 'th', senaryo).scope = 'row';
    ekle(ekle(satir, 'td'), 'span', durumAdlari[durum]).className = `durum ${durum}`;
    const kanit = ekle(satir, 'td');
    for (const cumle of alinti) ekle(ekle(kanit, 'blockquote'), 'mark', cumle);
    if (aciklama) ekle(kanit, 'p', aciklama);
  }
}

function epostaGuncelle() {
  // Claude sonucu doğrulanamadıysa o kullanım da e-posta taslağına alınır.
  const durumlar = new Map(taramaSatirlari.map(satir => [satir.senaryo, satir.durum]));
  for (const satir of claudeSatirlari) durumlar.set(satir.senaryo, satir.durum);
  const adlar = [...durumlar].filter(([, durum]) => durum === 'belirsiz').map(([senaryo]) => senaryo);
  const taslak = adlar.length || epostaSorulari.length
    ? epostaTaslagi(adlar, plan.value, epostaSorulari) : '';
  el('eposta-alani').hidden = !taslak;
  if (taslak !== sonEpostaTaslagi) el('eposta').value = taslak;
  sonEpostaTaslagi = taslak;
}

function alistirmayiSifirla() {
  alistirma = [];
  alistirmaCevaplari.clear();
  alistirmaForm.hidden = true;
  alistirmaForm.reset();
  alistirmaSonuc.replaceChildren();
  el('alistirma-ileri').hidden = true;
  el('alistirma-eposta').hidden = true;
  el('alistirma-baslat').hidden = false;
}

function alistirmaSorusuGoster() {
  const sira = alistirmaCevaplari.size;
  const { metin } = alistirma[sira];
  alistirmaForm.reset();
  el('alistirma-soru').textContent = `${sira + 1} / ${alistirma.length} · ${metin}`;
  el('alistirma-secimler').disabled = false;
  el('alistirma-cevap').hidden = false;
  el('alistirma-ileri').hidden = true;
  alistirmaSonuc.replaceChildren();
  alistirmaForm.hidden = false;
  alistirmaForm.elements.karar[0].focus();
}

function alistirmaOzetiniGoster() {
  const { eslesme, toplam, yanilgilar, belirsizler } = skorOzeti(alistirma, alistirmaCevaplari);
  alistirmaForm.hidden = true;
  alistirmaSonuc.replaceChildren();
  const baslik = ekle(alistirmaSonuc, 'h3', `${toplam} cevaptan ${eslesme} eşleşme`);
  baslik.tabIndex = -1;
  if (yanilgilar.length) {
    ekle(alistirmaSonuc, 'h4', 'Tekrar bakabileceğiniz senaryolar');
    const liste = ekle(alistirmaSonuc, 'ul');
    for (const { id, metin, karar } of yanilgilar) {
      ekle(liste, 'li', `${metin} Seçiminiz: ${kararAdlari[alistirmaCevaplari.get(id)]}. Tarama: ${kararAdlari[karar]}.`);
    }
  }
  if (belirsizler.length) {
    ekle(alistirmaSonuc, 'p', `${belirsizler.length} senaryoda açık bir karar çıkmadı.`);
    el('alistirma-eposta').hidden = false;
  }
  el('alistirma-ileri').hidden = true;
  el('alistirma-baslat').hidden = false;
  baslik.focus();
}

el('alistirma-baslat').addEventListener('click', () => {
  if (!politikaGecerli()) return;
  alistirmayiSifirla();
  alistirma = alistirmaSec(politika.value);
  el('alistirma-baslat').hidden = true;
  alistirmaSorusuGoster();
});

alistirmaForm.addEventListener('submit', olay => {
  olay.preventDefault();
  if (el('alistirma-secimler').disabled) return;
  const secim = alistirmaForm.elements.karar.value;
  const { id, karar, alinti, gerekce } = alistirma[alistirmaCevaplari.size];
  alistirmaCevaplari.set(id, secim);
  el('alistirma-secimler').disabled = true;
  el('alistirma-cevap').hidden = true;
  const mesaj = secim === karar ? 'Cevabınız taramayla eşleşti.' : 'Cevabınız taramadan farklı.';
  ekle(alistirmaSonuc, 'p', mesaj);
  ekle(ekle(alistirmaSonuc, 'p'), 'strong', kararAdlari[karar]).className = `durum ${karar}`;
  for (const cumle of alinti) ekle(ekle(alistirmaSonuc, 'blockquote'), 'mark', cumle);
  ekle(alistirmaSonuc, 'p', gerekce);
  const ileri = el('alistirma-ileri');
  ileri.textContent = alistirmaCevaplari.size === alistirma.length ? 'Özeti göster' : 'Sonraki senaryo';
  ileri.hidden = false;
  ileri.focus();
});

el('alistirma-ileri').addEventListener('click', () => {
  if (alistirmaCevaplari.size === alistirma.length) alistirmaOzetiniGoster();
  else alistirmaSorusuGoster();
});

el('alistirma-eposta').addEventListener('click', () => {
  const onceki = el('eposta').value;
  const eskiTaslak = sonEpostaTaslagi;
  const { belirsizler } = skorOzeti(alistirma, alistirmaCevaplari);
  const yeni = belirsizler.map(({ metin }) => metin).filter(metin => !epostaSorulari.includes(metin));
  epostaSorulari.push(...yeni);
  epostaGuncelle();
  if (onceki && onceki !== eskiTaslak) el('eposta').value = epostayaSorulariEkle(onceki, yeni);
  el('tarama-durum').textContent = yeni.length
    ? `${yeni.length} belirsiz senaryo e-posta taslağına eklendi.` : 'Bu senaryolar taslakta zaten var.';
  el('eposta').focus();
});

function sonuclariTemizle() {
  taramaSatirlari = [];
  sohbetUyarisiGuncelle();
  claudeSatirlari = [];
  epostaSorulari = [];
  alistirmayiSifirla();
  el('yanit').value = '';
  taramaSonuc.replaceChildren();
  yanitSonuc.replaceChildren();
  el('prompt-alani').hidden = true;
  el('prompt').value = '';
  for (const id of ['tarama-durum', 'yanit-durum', 'prompt-durum']) el(id).textContent = '';
  epostaGuncelle();
}

function politikaGecerli() {
  politika.setCustomValidity(politika.value.trim() ? '' : 'Bir politika metni girin.');
  return politika.reportValidity();
}

function tara() {
  if (!politikaGecerli()) return;
  taramaSatirlari = politikaTara(politika.value);
  sohbetUyarisiGuncelle();
  taramaSonuc.replaceChildren();
  tabloGoster(taramaSonuc, 'Çevrimdışı tarama sonucu', taramaSatirlari);
  el('tarama-durum').textContent = '10 senaryo tarandı.';
  epostaGuncelle();
}

el('tarama-form').addEventListener('submit', olay => {
  olay.preventDefault();
  tara();
});
politika.addEventListener('input', () => {
  dosyaOkuma++;
  el('politika-dosya').value = '';
  politika.setCustomValidity('');
  sonuclariTemizle();
});
function claudeGirdisiniSifirla() {
  el('prompt-alani').hidden = true;
  el('prompt').value = '';
  el('prompt-durum').textContent = '';
  el('yanit').value = '';
  yanitSonuc.replaceChildren();
  el('yanit-durum').textContent = '';
  claudeSatirlari = [];
  epostaGuncelle();
}
plan.addEventListener('input', () => {
  if (el('claude-mod').value === 'politika') claudeGirdisiniSifirla();
  else epostaGuncelle();
});
el('claude-mod').addEventListener('change', () => {
  el('claude-senaryo-alani').hidden = el('claude-mod').value !== 'senaryo';
  claudeGirdisiniSifirla();
});
el('claude-senaryo').addEventListener('input', () => {
  el('claude-senaryo').setCustomValidity('');
  claudeGirdisiniSifirla();
});
el('politika-dosya').addEventListener('change', async () => {
  const sira = ++dosyaOkuma;
  const dosya = el('politika-dosya').files[0];
  if (!dosya) return;
  try {
    if (dosya.size > 400000) throw new Error('Dosya çok büyük.');
    const metin = new TextDecoder('utf-8', { fatal: true }).decode(await dosya.arrayBuffer());
    if (sira !== dosyaOkuma) return;
    if (!metin.trim() || metin.includes('\0') || metin.length > politika.maxLength) {
      throw new Error('Geçersiz metin.');
    }
    politika.value = metin;
    politika.setCustomValidity('');
    sonuclariTemizle();
    tara();
  } catch {
    if (sira !== dosyaOkuma) return;
    el('politika-dosya').value = '';
    el('tarama-durum').textContent = 'En fazla 100.000 karakterlik, UTF-8 kodlu bir metin dosyası seçin.';
  }
});

el('ornek-yukle').addEventListener('click', () => {
  dosyaOkuma++;
  el('politika-dosya').value = '';
  politika.value = ornekler[el('ornek').value];
  politika.setCustomValidity('');
  sonuclariTemizle();
  tara();
});
el('temizle').addEventListener('click', () => {
  dosyaOkuma++;
  el('claude-mod').value = 'politika';
  el('claude-senaryo').value = '';
  el('claude-senaryo').setCustomValidity('');
  el('claude-senaryo-alani').hidden = true;
  for (const id of ['tarama-form', 'yanit-form', 'beyan-form']) el(id).reset();
  sohbetSonucunuTemizle();
  el('sohbet').open = false;
  politika.setCustomValidity('');
  sonuclariTemizle();
  el('beyan-alani').hidden = true;
  el('beyan-metin').value = '';
  el('beyan-durum').textContent = '';
  beyanFormunuGuncelle();
  dogrulamayiTemizle();
  el('tarama-durum').textContent = 'Girdiler ve sonuçlar temizlendi.';
  politika.focus();
});

async function kopyala(alan, durum, basari, beklenen = alan.value) {
  try {
    await navigator.clipboard.writeText(beklenen);
    if (alan.value === beklenen) durum.textContent = basari;
  } catch {
    if (alan.value !== beklenen) return;
    alan.focus();
    alan.select();
    durum.textContent = 'Otomatik kopyalama başarısız oldu. Seçili metni kopyalayın.';
  }
}

el('claude-ac').addEventListener('click', () => {
  if (!politikaGecerli()) return;
  const mod = el('claude-mod').value;
  const senaryo = el('claude-senaryo');
  if (mod === 'senaryo') {
    senaryo.setCustomValidity(senaryo.value.trim() ? '' : 'Ödev senaryonuzu yazın.');
    if (!senaryo.reportValidity()) return;
  }
  el('prompt').value = mod === 'politika' ? promptUret(politika.value, plan.value)
    : alistirmaPromptUret(politika.value, senaryo.value, mod);
  el('prompt-alani').hidden = false;
  void kopyala(el('prompt'), el('prompt-durum'), 'İstem kopyalandı. Claude sekmesine yapıştırabilirsiniz.');
  window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
});
el('yanit').addEventListener('input', () => {
  yanitSonuc.replaceChildren();
  el('yanit-durum').textContent = '';
  claudeSatirlari = [];
  epostaGuncelle();
});
function claudeAlistirmasiniGoster(mod) {
  const { satirlar, atilan } = alistirmaYanitiDogrula(el('yanit').value, politika.value, mod);
  const liste = ekle(yanitSonuc, 'ul');
  for (const satir of satirlar) {
    const oge = ekle(liste, 'li');
    if (satir.senaryo) ekle(oge, 'p', satir.senaryo);
    ekle(oge, 'strong', kararAdlari[satir.karar] ?? 'Doğrulanamadı').className = `durum ${satir.karar}`;
    for (const alinti of satir.dayanak_alintilar) ekle(ekle(oge, 'blockquote'), 'mark', alinti);
    ekle(oge, 'p', satir.gerekce);
    if (satir.sorulacak_soru) ekle(oge, 'p', `Öğretim elemanına soru: ${satir.sorulacak_soru}`);
  }
  const beklenen = mod === 'uret' ? 5 : 1;
  const hatali = satirlar.filter(satir => satir.karar === 'dogrulanamadi').length;
  el('yanit-durum').textContent = `${beklenen} sonuçtan ${satirlar.length} gösterildi. ${atilan} öğe atıldı. ${hatali} karar doğrulanamadı.`;
}

el('yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  yanitSonuc.replaceChildren();
  claudeSatirlari = [];
  try {
    const mod = el('claude-mod').value;
    if (mod !== 'politika') {
      claudeAlistirmasiniGoster(mod);
      epostaGuncelle();
      return;
    }
    const sonuc = yanitDogrula(el('yanit').value, politika.value);
    claudeSatirlari = sonuc.senaryolar;
    ekle(yanitSonuc, 'h3', 'Claude’un özeti');
    ekle(yanitSonuc, 'p', sonuc.ozet);
    tabloGoster(yanitSonuc, 'Claude incelemesi', sonuc.senaryolar);
    if (sonuc.beyan_onerisi) {
      ekle(yanitSonuc, 'h3', 'Beyan önerisi');
      ekle(yanitSonuc, 'p', sonuc.beyan_onerisi);
    }
    if (sonuc.sorulacaklar.length) {
      ekle(yanitSonuc, 'h3', 'Öğretim elemanına sorulacaklar');
      const liste = ekle(yanitSonuc, 'ul');
      for (const soru of sonuc.sorulacaklar) ekle(liste, 'li', soru);
    }
    const hatali = sonuc.senaryolar.filter(satir => satir.dogrulanamadi).length;
    el('yanit-durum').textContent = hatali
      ? `${hatali} senaryoda alıntı doğrulanamadı. Bu senaryolar belirsiz olarak işaretlendi.`
      : 'Yanıt biçimi ve verilen alıntıların metinde geçip geçmediği denetlendi.';
    el('yanit-durum').textContent += ` ${sonuc.atilan} öğe atıldı.`;
  } catch (hata) {
    el('yanit-durum').textContent = hata.message;
  }
  epostaGuncelle();
});
const beyanAlanlari = ['arac', 'amac', 'bolum', 'bicim'].map(el);
const yansimaAlanlari = [1, 2, 3, 4, 5].map(i => el(`yansima-${i}`));
const yzKullanildiMi = () => !el('yz-kullanmadim').checked;
let sohbetIstemleri = [];
let sohbetAraci = '';

function sohbetTaslagi() {
  return beyanTaslagi(sohbetIstemleri, {
    arac: sohbetAraci, taramaSatirlari, not: el('sohbet-not').value,
  });
}

function sohbetUyarisiGuncelle() {
  const { icerikUretimiVar, uyari } = sohbetTaslagi();
  const alan = el('sohbet-uyari');
  alan.hidden = !icerikUretimiVar;
  alan.textContent = uyari
    ? `İçerik üretimi var. Politika taramasında “${uyari.senaryo}” sonucu ${durumAdlari[uyari.durum].toLocaleLowerCase('tr')}. İlgili ders kuralını kontrol edin.`
    : icerikUretimiVar ? 'İçerik üretimi var. Bu kullanım için dersin beyan ve izin koşullarını kontrol edin.' : '';
}

function sohbetBeyaniniGuncelle() {
  if (!el('beyan-alani').hidden) {
    el('beyan-alani').hidden = true;
    el('beyan-metin').value = '';
    el('beyan-durum').textContent = 'Güncel beyanı almak için yeniden “Beyan oluştur” düğmesine basın.';
  }
}

function sohbetEkiniGuncelle() {
  const ekVar = sohbetIstemleri.some(({ haric }) => !haric);
  el('sohbet-ek-alani').hidden = !ekVar;
  if (!ekVar) el('sohbet-ekle').checked = false;
  el('sohbet-not-alani').hidden = !el('sohbet-ekle').checked;
}

function sohbetSonucunuTemizle() {
  if (el('sohbet-ekle').checked) sohbetBeyaniniGuncelle();
  sohbetIstemleri = [];
  sohbetAraci = '';
  el('sohbet-sonuc').hidden = true;
  el('sohbet-satirlar').replaceChildren();
  el('sohbet-durum').textContent = '';
  el('sohbet-not').value = '';
  sohbetEkiniGuncelle();
  sohbetUyarisiGuncelle();
}

el('sohbet-metin').addEventListener('input', sohbetSonucunuTemizle);
el('sohbet-ornek').addEventListener('click', () => {
  sohbetSonucunuTemizle();
  el('sohbet-metin').value = [
    'You said: Kent bahçeleri konulu ödevim için üç araştırma fikri öner.',
    'ChatGPT said: Gıda erişimi, komşuluk ilişkileri ve sulama yöntemlerini inceleyebilirsin.',
    'You said: Kent bahçeleriyle ilgili yazdığım paragrafın yazım hatalarını düzelt.',
    'ChatGPT said: Paragrafını paylaşabilir misin?',
    'You said: Kent bahçelerinin gıda erişimine etkisi hakkında bir paragraf yaz.',
    'ChatGPT said: Kent bahçeleri mahalle ölçeğinde taze gıdaya erişimi destekleyebilir.',
  ].join('\n\n');
  el('sohbet-durum').textContent = 'Kurgusal örnek yüklendi.';
});

el('sohbet-ayir').addEventListener('click', () => {
  sohbetSonucunuTemizle();
  const { istemler, aracTahmini, notOlarakIslendi, sinirAsildi } = sohbetAyir(el('sohbet-metin').value);
  sohbetIstemleri = istemler;
  sohbetAraci = aracTahmini;
  const durum = [`${istemler.length} istem bulundu.`];
  if (notOlarakIslendi && istemler.length) {
    durum.push('Sohbet biçimi tanınmadı. Her paragraf öğrenci notu olarak işlendi. Varsa asistan yanıtlarını ekten çıkarın.');
  }
  if (aracTahmini) durum.push(`Tahmin edilen araç: ${aracTahmini}.`);
  if (sinirAsildi) durum.push('İlk 200 istem gösteriliyor.');
  el('sohbet-durum').textContent = durum.join(' ');
  if (!istemler.length) return;

  for (const [i, istem] of istemler.entries()) {
    const satir = ekle(el('sohbet-satirlar'), 'tr');
    satir.setAttribute('role', 'row');
    const istemHucresi = ekle(satir, 'th', `${i + 1}. ${istem.metin}`);
    istemHucresi.scope = 'row';
    istemHucresi.setAttribute('role', 'rowheader');
    const turHucresi = ekle(satir, 'td');
    turHucresi.setAttribute('role', 'cell');
    const secim = ekle(turHucresi, 'select');
    secim.setAttribute('aria-label', `${i + 1}. istemin kullanım türü`);
    for (const [tur, ad] of Object.entries(istemTurleri)) ekle(secim, 'option', ad).value = tur;
    secim.value = istem.tur;
    secim.addEventListener('change', () => {
      istem.tur = secim.value;
      if (el('sohbet-ekle').checked) sohbetBeyaniniGuncelle();
      sohbetUyarisiGuncelle();
    });
    const ekHucresi = ekle(satir, 'td');
    ekHucresi.setAttribute('role', 'cell');
    const etiket = ekle(ekHucresi, 'label');
    etiket.className = 'onay';
    const onay = ekle(etiket, 'input');
    onay.type = 'checkbox';
    onay.setAttribute('aria-label', `${i + 1}. istemi ekten çıkar`);
    ekle(etiket, 'span', 'Ekten çıkar');
    onay.addEventListener('change', () => {
      istem.haric = onay.checked;
      if (el('sohbet-ekle').checked) sohbetBeyaniniGuncelle();
      sohbetEkiniGuncelle();
    });
  }
  el('sohbet-sonuc').hidden = false;
  sohbetEkiniGuncelle();
  sohbetUyarisiGuncelle();
});

el('sohbet-aktar').addEventListener('click', () => {
  const { arac, amac } = sohbetTaslagi();
  if (arac) el('arac').value = arac;
  el('amac').value = amac;
  el('yz-kullanmadim').checked = false;
  beyanFormunuGuncelle();
  sohbetBeyaniniGuncelle();
  el('beyan-durum').textContent = arac || el('arac').value.trim()
    ? 'Kullanım amacı aktarıldı. Araç adını kontrol edin ve çalışmanın bölümünü belirtin.'
    : 'Kullanım amacı aktarıldı. Araç adını ve çalışmanın bölümünü belirtin.';
  el('bolum').focus();
});
el('sohbet-ekle').addEventListener('change', () => {
  sohbetEkiniGuncelle();
  sohbetBeyaniniGuncelle();
});
el('sohbet-not').addEventListener('input', sohbetBeyaniniGuncelle);

function beyanFormunuGuncelle() {
  const yzKullanildi = yzKullanildiMi();
  el('beyan-kullanim').hidden = !yzKullanildi;
  for (const alan of beyanAlanlari) alan.disabled = !yzKullanildi;
  const yanitlar = yansimaAlanlari.map(alan => alan.value);
  const uyarilar = yansimaUyarilari(yanitlar, { yzKullanildi });
  let doluYanitVar = false;
  for (const [i, alan] of yansimaAlanlari.entries()) {
    alan.disabled = !yzKullanildi && (i === 1 || i === 2);
    el(`yansima-soru-${i + 1}`).hidden = alan.disabled;
    el(`yansima-sayac-${i + 1}`).textContent = `${alan.value.length} / ${alan.maxLength} karakter`;
    const uyari = el(`yansima-uyari-${i + 1}`);
    uyari.textContent = uyarilar[i];
    uyari.hidden = !uyarilar[i];
    if (!alan.disabled && alan.value.trim()) doluYanitVar = true;
  }
  el('yansima-onay').hidden = !doluYanitVar;
}

el('yz-kullanmadim').addEventListener('change', () => {
  beyanFormunuGuncelle();
  if (el('sohbet-ekle').checked) sohbetBeyaniniGuncelle();
});
el('yansima').addEventListener('input', beyanFormunuGuncelle);
window.addEventListener('pageshow', beyanFormunuGuncelle);
beyanFormunuGuncelle();

el('beyan-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const veri = Object.fromEntries(beyanAlanlari.map(alan => [alan.id, alan.value]));
    el('beyan-metin').value = beyanUret({
      ...veri,
      yzKullanildi: yzKullanildiMi(),
      yansima: yansimaAlanlari.map(alan => alan.value),
      yansimaEkle: el('yansima-ekle').checked,
      istemDokumu: el('sohbet-ekle').checked ? sohbetTaslagi().ek : '',
    });
    el('beyan-apa-yardim').hidden = !yzKullanildiMi() || veri.bicim !== 'apa';
    el('beyan-alani').hidden = false;
    el('beyan-durum').textContent = 'Beyan hazır.';
  } catch (hata) {
    el('beyan-alani').hidden = true;
    el('beyan-metin').value = '';
    el('beyan-durum').textContent = hata.message;
  }
});
el('beyan-kopyala').addEventListener('click', () => {
  void kopyala(el('beyan-metin'), el('beyan-durum'), 'Beyan kopyalandı.');
});
el('beyan-indir').addEventListener('click', () => {
  const dosya = new Blob([el('beyan-metin').value], { type: 'text/plain;charset=utf-8' });
  const adres = URL.createObjectURL(dosya);
  const baglanti = document.createElement('a');
  baglanti.href = adres;
  baglanti.download = 'yapay-zeka-kullanim-beyani.txt';
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
});
window.addEventListener('beforeprint', () => {
  el('beyan-baski').textContent = el('beyan-alani').hidden ? '' : el('beyan-metin').value;
});
el('beyan-yazdir').addEventListener('click', () => window.print());

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

const dogrulamaAnahtari = 'ders-yz-rehberi-dogrulama-v1';
const dogrulamaMetni = el('dogrulama-metin');
const dogrulamaDurumu = el('dogrulama-durum');
const dogrulamaYansimalari = ['aciklama', 'kontrol', 'politika'];
const riskAdlari = {
  sayi: 'Sayı', tarih: 'Tarih', kaynak: 'Kaynak', 'ozel-ad': 'Özel ad',
  kesinlik: 'Kesinlik', mevzuat: 'Mevzuat', kod: 'Kod',
};
const oncelikAdlari = { yuksek: 'Yüksek', orta: 'Orta', dusuk: 'Düşük' };
let iddialar = [];
let iddiaDurumlari = {};
let ipuclari = {};
let ayrildi = false;

function dogrulamaYansimalariniOku() {
  return Object.fromEntries(dogrulamaYansimalari.map(ad => [ad, el(`dogrulama-${ad}`).value]));
}

function dogrulamayiKaydet() {
  try {
    if (!dogrulamaMetni.value) localStorage.removeItem(dogrulamaAnahtari);
    else localStorage.setItem(dogrulamaAnahtari, JSON.stringify({
      metin: dogrulamaMetni.value, ayrildi, durumlar: iddiaDurumlari, ipuclari,
      yansima: dogrulamaYansimalariniOku(),
    }));
    el('dogrulama-kayit-durum').textContent = '';
  } catch {
    el('dogrulama-kayit-durum').textContent = 'Tarayıcı doğrulama çalışmasını saklayamadı.';
  }
}

function dogrulamaKarariniGoster() {
  const { karar, gerekce } = iddialar.atilan
    ? { karar: 'Henüz kullanma', gerekce: 'Kalan iddiaları metni daha küçük parçalara ayırarak kontrol et.' }
    : kullanimKarari(iddiaDurumlari, dogrulamaYansimalariniOku());
  const kutu = el('dogrulama-karar');
  const metin = `${karar}. ${gerekce}`;
  if (kutu.textContent !== metin) kutu.textContent = metin;
}

function dogrulamaSecimleriniEkle(ebeveyn, id, ad, etiket, tur) {
  ekle(ebeveyn, 'label', `${id}. iddia · ${etiket}`).htmlFor = `dogrulama-${ad}-${id}`;
  const alan = ekle(ebeveyn, tur);
  alan.id = `dogrulama-${ad}-${id}`;
  return alan;
}

function dogrulamaIpuclariniGoster() {
  for (const { id } of iddialar) {
    const alan = el(`dogrulama-ipucu-${id}`);
    alan.textContent = ipuclari[id] ? `Nasıl doğrularım? ${ipuclari[id]}` : '';
    alan.hidden = !ipuclari[id];
  }
}

function dogrulamaSonucunuGoster() {
  const liste = el('dogrulama-iddialar');
  liste.replaceChildren();
  el('dogrulama-sonuc').hidden = !iddialar.length;
  if (!ayrildi) return;
  dogrulamaDurumu.textContent = iddialar.length ? `${iddialar.length} iddia gösteriliyor.`
    : 'İddia bulunamadı. Tam bir iddia içeren bir yanıt deneyin.';
  if (iddialar.atilan) dogrulamaDurumu.textContent += ` Sınır nedeniyle ${iddialar.atilan} iddia gösterilmiyor.`;
  for (const { id, metin, riskler, oncelik } of iddialar) {
    const kayit = iddiaDurumlari[id];
    const oge = ekle(liste, 'li');
    const iddia = ekle(oge, 'p', metin);
    iddia.id = `dogrulama-iddia-${id}`;
    const rozetler = ekle(oge, 'div');
    rozetler.className = 'dogrulama-rozetler';
    ekle(rozetler, 'strong', `Öncelik: ${oncelikAdlari[oncelik]}`).className =
      `durum ${oncelik === 'yuksek' ? 'yasak' : oncelik === 'orta' ? 'kosullu' : 'belirsiz'}`;
    for (const risk of riskler) ekle(rozetler, 'span', riskAdlari[risk]).className = 'durum belirsiz';
    ekle(oge, 'p').id = `dogrulama-ipucu-${id}`;
    const alanlar = ekle(oge, 'div');
    alanlar.className = 'alanlar';
    const durum = dogrulamaSecimleriniEkle(ekle(alanlar, 'div'), id, 'secim', 'Durum', 'select');
    durum.setAttribute('aria-describedby', iddia.id);
    for (const [deger, ad] of Object.entries(dogrulamaDurumlari)) ekle(durum, 'option', ad).value = deger;
    durum.value = kayit.durum;
    const kaynak = dogrulamaSecimleriniEkle(ekle(alanlar, 'div'), id, 'kaynak', 'Kaynak notu', 'input');
    kaynak.setAttribute('aria-describedby', iddia.id);
    kaynak.maxLength = 400;
    kaynak.value = kayit.kaynak;
    durum.addEventListener('change', () => {
      kayit.durum = durum.value;
      dogrulamaDegisti();
    });
    kaynak.addEventListener('input', () => {
      kayit.kaynak = kaynak.value;
      dogrulamaDegisti();
    });
  }
  dogrulamaIpuclariniGoster();
  dogrulamaKarariniGoster();
}

function dogrulamaDegisti() {
  el('dogrulama-markdown-alani').hidden = true;
  el('dogrulama-markdown').value = '';
  el('dogrulama-kopya-durum').textContent = '';
  dogrulamaKarariniGoster();
  dogrulamayiKaydet();
}

function iddialariHazirla(eskiDurumlar = {}, eskiIpuclari = {}) {
  iddialar = iddialaraAyir(dogrulamaMetni.value);
  iddiaDurumlari = {};
  ipuclari = {};
  for (const { id, oncelik } of iddialar) {
    const kayit = eskiDurumlar?.[id];
    iddiaDurumlari[id] = {
      oncelik,
      durum: Object.hasOwn(dogrulamaDurumlari, kayit?.durum) ? kayit.durum : 'bekliyor',
      kaynak: typeof kayit?.kaynak === 'string' ? kayit.kaynak.slice(0, 400) : '',
    };
    if (typeof eskiIpuclari?.[id] === 'string') ipuclari[id] = eskiIpuclari[id].slice(0, 400);
  }
  ayrildi = true;
  dogrulamaSonucunuGoster();
}

function dogrulamaSonucunuTemizle() {
  ayrildi = false;
  iddialar = [];
  iddiaDurumlari = {};
  ipuclari = {};
  for (const ad of dogrulamaYansimalari) el(`dogrulama-${ad}`).value = '';
  for (const ad of ['istem', 'json', 'markdown']) el(`dogrulama-${ad}`).value = '';
  for (const ad of ['istem-alani', 'markdown-alani']) el(`dogrulama-${ad}`).hidden = true;
  el('dogrulama-claude').open = false;
  el('dogrulama-ipucu-durum').textContent = '';
  el('dogrulama-kopya-durum').textContent = '';
  dogrulamaDurumu.textContent = '';
  dogrulamaSonucunuGoster();
}

function dogrulamayiTemizle() {
  dogrulamaMetni.value = '';
  dogrulamaSonucunuTemizle();
  dogrulamayiKaydet();
}

try {
  const kayit = JSON.parse(localStorage.getItem(dogrulamaAnahtari));
  if (typeof kayit?.metin === 'string') {
    dogrulamaMetni.value = kayit.metin.slice(0, 20000);
    if (kayit.ayrildi === true) {
      for (const ad of dogrulamaYansimalari) {
        const deger = kayit.yansima?.[ad];
        if (typeof deger === 'string') el(`dogrulama-${ad}`).value = deger.slice(0, 400);
      }
      iddialariHazirla(kayit.durumlar, kayit.ipuclari);
    }
  }
} catch {
  el('dogrulama-kayit-durum').textContent = 'Kayıtlı doğrulama çalışması açılamadı.';
}

dogrulamaMetni.addEventListener('input', () => {
  const onceAyrildi = ayrildi;
  dogrulamaSonucunuTemizle();
  if (onceAyrildi) dogrulamaDurumu.textContent = 'Yanıt değişti. Yeni metni yeniden iddialara ayırın.';
  dogrulamayiKaydet();
});
el('dogrulama-form').addEventListener('submit', olay => {
  olay.preventDefault();
  if (!ayrildi) iddialariHazirla();
  dogrulamayiKaydet();
  if (iddialar.length) el('dogrulama-iddia-baslik').focus();
});
el('dogrulama-ornek').addEventListener('click', () => {
  dogrulamaSonucunuTemizle();
  dogrulamaMetni.value = 'Türkiye’de cumhuriyet 1923 yılında ilan edildi.\n'
    + 'Anadolu Basınç Enstitüsü (2021) raporuna göre deniz seviyesinde kuru havanın %90’ı oksijendir.\n'
    + 'Atmosfer basıncı ölçüm noktasının yüksekliğine göre değişir.';
  iddialariHazirla();
  dogrulamayiKaydet();
  el('dogrulama-iddia-baslik').focus();
});
el('dogrulama-temizle').addEventListener('click', () => {
  dogrulamayiTemizle();
  dogrulamaDurumu.textContent = 'Doğrulama çalışması temizlendi.';
  dogrulamaMetni.focus();
});
el('dogrulama-yansima').addEventListener('input', dogrulamaDegisti);

el('dogrulama-claude-ac').addEventListener('click', () => {
  const istem = el('dogrulama-istem');
  istem.value = dogrulamaIstemi(dogrulamaMetni.value);
  el('dogrulama-istem-alani').hidden = false;
  void kopyala(istem, el('dogrulama-ipucu-durum'), 'İstem kopyalandı. Claude sekmesine yapıştırabilirsiniz.');
  window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
});
el('dogrulama-ipucu-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const durum = el('dogrulama-ipucu-durum');
  try {
    const sonuc = dogrulamaYanitiAyristir(el('dogrulama-json').value, iddialar);
    Object.assign(ipuclari, sonuc.ipuclari);
    dogrulamaIpuclariniGoster();
    dogrulamayiKaydet();
    durum.textContent = `${Object.keys(sonuc.ipuclari).length} ipucu eklendi. ${sonuc.atilan} öğe atıldı.`;
  } catch (hata) {
    durum.textContent = hata.message;
  }
});

el('dogrulama-aktar').addEventListener('click', () => {
  const alan = el('yansima-3');
  if (alan.disabled) {
    dogrulamaDurumu.textContent = 'Aktarmak için kullanım beyanındaki “YZ kullanmadım” seçimini kaldırın.';
    el('yz-kullanmadim').focus();
    el('beyan-durum').textContent = dogrulamaDurumu.textContent;
    return;
  }
  const { ozet, kisaltildi } = dogrulamaOzeti(iddialar, iddiaDurumlari, alan.maxLength);
  alan.value = ozet;
  beyanFormunuGuncelle();
  el('beyan-durum').textContent = kisaltildi
    ? `Özet aktarıldı. ${alan.maxLength} karakter sınırı nedeniyle bazı kaynak notları kısaltıldı veya çıkarıldı.`
    : 'Doğrulama özeti aktarıldı.';
  alan.focus();
});
el('dogrulama-kopyala').addEventListener('click', () => {
  const markdownMetni = metin => metin.replace(/\s+/gu, ' ').replace(/[\\`*_\[\]<>]/gu, '\\$&');
  const { ozet } = dogrulamaOzeti(iddialar, iddiaDurumlari);
  const satirlar = iddialar.map(({ id, metin }) => {
    const { durum, kaynak } = iddiaDurumlari[id];
    return `${id}. ${markdownMetni(metin)}\n   - Durum: ${dogrulamaDurumlari[durum]}`
      + (kaynak.trim() ? `\n   - Kaynak: ${markdownMetni(kaynak)}` : '');
  });
  const alan = el('dogrulama-markdown');
  alan.value = ['## YZ yanıtı doğrulaması', markdownMetni(ozet), satirlar.join('\n')].join('\n\n');
  el('dogrulama-markdown-alani').hidden = false;
  void kopyala(alan, el('dogrulama-kopya-durum'), 'Markdown kopyalandı.');
});
