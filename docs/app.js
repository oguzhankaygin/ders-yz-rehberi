import { durumAdlari, epostayaSorulariEkle, epostaTaslagi, politikaTara } from './lib/politika.js';
import { alistirmaPromptUret, alistirmaYanitiDogrula, promptUret, yanitDogrula } from './lib/claude.js';
import { alistirmaSec, kararAdlari, skorOzeti } from './lib/senaryolar.js';
import { beyanUret } from './lib/beyan.js';
import { yansimaUyarilari } from './lib/yansima.js';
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
  politika.setCustomValidity('');
  sonuclariTemizle();
  el('beyan-alani').hidden = true;
  el('beyan-metin').value = '';
  el('beyan-durum').textContent = '';
  beyanFormunuGuncelle();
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

el('yz-kullanmadim').addEventListener('change', beyanFormunuGuncelle);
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
