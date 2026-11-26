import { durumAdlari, epostaTaslagi, politikaTara } from './lib/politika.js';
import { promptUret, yanitDogrula } from './lib/claude.js';
import { beyanUret } from './lib/beyan.js';
import { ornekler } from './ornekler/izlenceler.js';

const el = id => document.getElementById(id);
const politika = el('politika');
const plan = el('plan');
const taramaSonuc = el('tarama-sonuc');
const yanitSonuc = el('yanit-sonuc');
let taramaSatirlari = [];
let claudeSatirlari = [];
let sonEpostaTaslagi = '';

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
  // Aynı senaryo için alıntısı doğrulanmış Claude sonucu çevrimdışı taramanın yerini alır.
  const durumlar = new Map(taramaSatirlari.map(satir => [satir.senaryo, satir.durum]));
  for (const satir of claudeSatirlari) durumlar.set(satir.senaryo, satir.durum);
  const adlar = [...durumlar].filter(([, durum]) => durum === 'belirsiz').map(([senaryo]) => senaryo);
  el('eposta-alani').hidden = !adlar.length;
  const taslak = adlar.length ? epostaTaslagi(adlar, plan.value) : '';
  if (taslak !== sonEpostaTaslagi) el('eposta').value = taslak;
  sonEpostaTaslagi = taslak;
}

function sonuclariTemizle() {
  taramaSatirlari = [];
  claudeSatirlari = [];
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
  politika.setCustomValidity('');
  sonuclariTemizle();
});
plan.addEventListener('input', () => {
  el('prompt-alani').hidden = true;
  el('prompt').value = '';
  el('prompt-durum').textContent = '';
  el('yanit').value = '';
  yanitSonuc.replaceChildren();
  el('yanit-durum').textContent = '';
  claudeSatirlari = [];
  epostaGuncelle();
});
el('ornek-yukle').addEventListener('click', () => {
  politika.value = ornekler[el('ornek').value];
  politika.setCustomValidity('');
  el('yanit').value = '';
  sonuclariTemizle();
  tara();
});
el('temizle').addEventListener('click', () => {
  for (const id of ['tarama-form', 'yanit-form', 'beyan-form']) el(id).reset();
  politika.setCustomValidity('');
  sonuclariTemizle();
  el('beyan-alani').hidden = true;
  el('beyan-metin').value = '';
  el('beyan-durum').textContent = '';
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
  el('prompt').value = promptUret(politika.value, plan.value);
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
el('yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  yanitSonuc.replaceChildren();
  claudeSatirlari = [];
  try {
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
  } catch (hata) {
    el('yanit-durum').textContent = hata.message;
  }
  epostaGuncelle();
});
el('beyan-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const veri = Object.fromEntries(['arac', 'amac', 'bolum', 'bicim'].map(id => [id, el(id).value]));
    el('beyan-metin').value = beyanUret(veri);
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

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
