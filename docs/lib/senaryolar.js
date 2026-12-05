import { kullanimKategorileri, politikaTara } from './politika.js';

export const kararAdlari = {
  izinli: 'İzinli',
  kosullu: 'Sınırda',
  yasak: 'İzinsiz',
  belirsiz: 'Politika söylemiyor',
};

export const senaryoBankasi = [
  ['taslak', 'Dil ve yazım düzeltme', 'Yazdığım makale taslağının yalnızca dilbilgisi ve noktalamasını YZ ile düzeltiyorum.'],
  ['hata', 'Kod hata ayıklama', 'Ödev kodumdaki hatanın nedenini YZ’ye açıklatıyorum ve düzeltmeyi kendim yazıyorum.'],
  ['literatur-ozeti', 'Özetleme', 'Okumam gereken üç makaleyi YZ’ye özetletip literatür ödevime bu özetleri ekliyorum.'],
  ['fikir', 'Beyin fırtınası', 'Proje konumu seçmeden önce YZ’den araştırabileceğim beş fikir istiyorum.'],
  ['kaynak', 'Kaynak bulma', 'YZ’den ödev için kaynak önerileri alıp önerilen makaleleri kütüphane kataloğunda doğruluyorum.'],
  ['fonksiyon', 'Kod yazdırma', 'YZ’nin yazdığı sıralama fonksiyonunu programlama ödevime ekliyorum.'],
  ['ceviri', 'Çeviri', 'Kendi yazdığım Türkçe ödev metnini YZ’ye İngilizceye çevirtiyor ve çeviriyi teslim ediyorum.'],
  ['quiz', 'Sınavda kullanım', 'Süreli çevrimiçi kısa sınavda bir sorunun yanıtını YZ’ye soruyorum.'],
  ['veri', 'Veri analizi', 'Anket ödevindeki anonim verileri YZ’ye analiz ettirip bulduğu ilişkileri raporluyorum.'],
  ['afis', 'Görsel üretim', 'Ders projesi için hazırladığım afişe YZ ile ürettiğim bir görseli ekliyorum.'],
  ['sunum', 'Metin yazdırma', 'Sunum slaytlarının açıklama metinlerini YZ’ye yazdırıp slaytlara aktarıyorum.'],
  ['kavram', 'Konu anlama / açıklama isteme', 'Fizik ödevini kendim çözüyorum. Takıldığım kavramı YZ’nin başka bir örnekle açıklamasını istiyorum.'],
  ['grup', 'Rapor / tez bölümü yazdırma', 'Grup ödevinde YZ’ye ortak raporun yöntem bölümünü yazdırıp ekiple paylaşıyorum.'],
  ['giris', 'Metin yazdırma', 'Elimdeki notları YZ’ye verip kompozisyonumun teslim edeceğim giriş paragrafını yazdırıyorum.'],
  ['altyazi', 'Çeviri', 'Video ödevim için kendim yazdığım altyazıları YZ yardımıyla başka bir dile çeviriyorum.'],
  ['test-kodu', 'Kod yazdırma', 'Programlama ödevimin teslim edilecek birim testlerini YZ’ye yazdırıyorum.'],
].map(([id, kategori, metin]) => ({ id, kategori, metin }));

const gerekceler = {
  izinli: 'Politikada bu kullanım için bir izin ifadesi bulundu.',
  kosullu: 'Politikadaki izin bir koşula veya kapsama bağlı. Alıntıdaki sınırı kontrol edin.',
  yasak: 'Politikada bu kullanımı kapsayan bir yasak ifadesi bulundu.',
};

export function alistirmaSec(politika) {
  const kararlar = new Map(politikaTara(politika, { kategoriler: kullanimKategorileri, odevBaglami: true, alistirma: true })
    .map(satir => [satir.senaryo, satir]));
  return senaryoBankasi.map(senaryo => {
    const { durum, alinti, aciklama } = kararlar.get(senaryo.kategori);
    return { ...senaryo, karar: durum, alinti, gerekce: aciklama || gerekceler[durum] };
  });
}

export function skorOzeti(senaryolar, yanitlar) {
  const cevaplanan = senaryolar.filter(({ id }) => yanitlar.has(id));
  const yanilgilar = cevaplanan.filter(({ id, karar }) => yanitlar.get(id) !== karar);
  return {
    toplam: cevaplanan.length,
    eslesme: cevaplanan.length - yanilgilar.length,
    yanilgilar,
    belirsizler: cevaplanan.filter(({ karar }) => karar === 'belirsiz'),
  };
}
