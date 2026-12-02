# Ders Bazlı Yapay Zekâ Kullanım Rehberi

Aynı üniversitedeki dersler yapay zekâ kullanımı için farklı kurallar koyabilir. Bu rehber, öğrencinin izlencedeki hükümleri bulmasına, planladığı kullanım için öğretim elemanına soru hazırlamasına ve yaptığı kullanımı beyan etmesine yardımcı olur.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/ders-yz-rehberi/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsiniz; bir kez açıldıktan sonra internetsiz de çalışır.

## Nasıl çalışır?

1. **Çevrimdışı tarama.** Türkçe veya İngilizce bir ders politikası yapıştırın ya da kurgusal izlencelerden birini yükleyin. Araç on senaryoyu anahtar ifadelerle değerlendirir, ilgili cümleleri vurgular ve belirsiz kullanımlar için düzenlenebilir bir e-posta taslağı hazırlar. Sayfa yüklendikten sonra tarama bağlantı gerektirmez.
2. **Claude’da aç.** İsteğe bağlı kullanım planınızla birlikte Türkçe bir istem hazırlanır ve panoya kopyalanır. Yeni sekmedeki Claude’a kendi hesabınızla giriş yapıp istemi yapıştırın. Otomatik kopyalama engellenirse sayfada seçilebilir alanı kullanın.
3. **Claude’un yanıtını doğrula.** JSON yanıtını sayfaya yapıştırın. Rehber yanıtın şemasını kontrol eder ve politika metninde birebir bulunmayan alıntılara dayalı satırları belirsiz olarak işaretler.

Kullanım beyanı için araç, amaç, bölüm ve biçim seçin. Genel beyanı doğrudan düzenleyebilirsiniz. APA 7 biçimi metin içi atıf ve genel araç kaynakçası için düzenlenebilir yer tutucular ekler. [APA Style üretken yapay zekâ kaynakça rehberi](https://apastyle.apa.org/blog/cite-generative-ai-references)

İsteğe bağlı **Öğrenme yansıması** ile kendi katkınızı, YZ çıktısını nasıl değerlendirdiğinizi ve ne öğrendiğinizi kendi cümlelerinizle beyana ekleyebilirsiniz. Bu alan çevrimdışı çalışır. Hazırladığınız beyanı kopyalayabilir, metin dosyası olarak indirebilir veya yazdırabilirsiniz.

## Gizlilik

Sayfa girdi ve sonuçları tarayıcı içinde işler, kalıcı olarak saklamaz ve sunucuya göndermez. **Temizle** düğmesi sayfadaki girdileri ve sonuçları siler. Claude sekmesini açan bağlantıya veri eklenmez. Öğrencinin Claude’a yapıştırıp gönderdiği metin, Claude hizmeti tarafından işlenir.

## Sınırlamalar

Anahtar ifade taraması istisnaları, çelişkileri veya metnin atıf yaptığı başka kuralları eksik yorumlayabilir. Claude doğrulaması, alıntının metinde birebir geçip geçmediğini denetler. Alıntının yorumu destekleyip desteklemediğini öğrencinin kontrol etmesi gerekir. Rehber hukuki veya akademik karar vermez. Son söz öğretim elemanındadır.

## Katkı

Arayüz `docs/`, saf ES modülleri `docs/lib/`, kurgusal izlenceler `docs/ornekler/` ve testler `tests/` dizinindedir. GitHub Pages için yayın kaynağını ana dalın `/docs` klasörü olarak seçin. Uygulamanın kurulum, derleme veya API anahtarı gereksinimi yoktur.

Node.js ile kontrolleri çalıştırın.

```sh
node --test tests/
for dosya in docs/*.js docs/lib/*.js docs/ornekler/*.js; do
  node --check "$dosya" || exit
done
```

Kural değişikliklerine Türkçe ve İngilizce örnek girdilerle test ekleyin. Katkılar MIT lisansı kapsamındadır.
