# Ders Bazlı Yapay Zekâ Kullanım Rehberi

Aynı üniversitedeki dersler yapay zekâ kullanımı için farklı kurallar koyabilir. Bu rehber, öğrencinin izlencedeki hükümleri bulmasına, planladığı kullanım için öğretim elemanına soru hazırlamasına ve yaptığı kullanımı beyan etmesine yardımcı olur.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/ders-yz-rehberi/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsiniz; bir kez açıldıktan sonra internetsiz de çalışır.

## Nasıl çalışır?

1. **Çevrimdışı tarama.** Türkçe veya İngilizce bir ders politikası yapıştırın ya da kurgusal izlencelerden birini yükleyin. Araç on senaryoyu anahtar ifadelerle değerlendirir, ilgili cümleleri vurgular ve belirsiz kullanımlar için düzenlenebilir bir e-posta taslağı hazırlar. Sayfa yüklendikten sonra tarama bağlantı gerektirmez.
2. **Claude’da aç.** İsteğe bağlı kullanım planınızla birlikte Türkçe bir istem hazırlanır ve panoya kopyalanır. Yeni sekmedeki Claude’a kendi hesabınızla giriş yapıp istemi yapıştırın. Otomatik kopyalama engellenirse sayfada seçilebilir alanı kullanın.
3. **Claude’un yanıtını doğrula.** JSON yanıtını sayfaya yapıştırın. Rehber yanıtın şemasını kontrol eder, alıntıları politika metninde arar ve atılan öğe sayısını gösterir.

Kullanım beyanı için araç, amaç, bölüm ve biçim seçin. Genel beyanı doğrudan düzenleyebilirsiniz. APA 7 biçimi metin içi atıf ve genel araç kaynakçası için düzenlenebilir yer tutucular ekler. [APA Style üretken yapay zekâ kaynakça rehberi](https://apastyle.apa.org/blog/cite-generative-ai-references)

İsteğe bağlı **Öğrenme yansıması** ile kendi katkınızı, YZ çıktısını nasıl değerlendirdiğinizi ve ne öğrendiğinizi kendi cümlelerinizle beyana ekleyebilirsiniz. Bu alan çevrimdışı çalışır. Hazırladığınız beyanı kopyalayabilir, metin dosyası olarak indirebilir veya yazdırabilirsiniz.

## Sohbet geçmişinden beyan

1. Beyan bölümündeki **Sohbet geçmişinden doldur** alanına Claude, ChatGPT veya Gemini sohbetinden kopyaladığınız metni yapıştırın. Kendi kısa kullanım notlarınızı da ayrı paragraflar halinde girebilir veya **Örnek sohbet** ile deneyebilirsiniz.
2. **İstemleri ayır** ile bulunan öğrenci istemlerini inceleyin ve gerekirse türlerini düzeltin. İçerik üretimi ayrıca işaretlenir. Bir ders politikası taranmışsa araç, ilgili yasak veya koşullu sonucu gösterir.
3. **Forma aktar** ile amacı ve tahmin edilebildiyse araç adını doldurun. Formda araç adını kontrol edin ve çalışmanın bölümünü belirtin.
4. Döküm paylaşacaksanız kişisel bilgi içeren satırlarda **Ekten çıkar** seçeneğini işaretleyin. **Beyana istem dökümünü ekle** seçeneğini açın, isterseniz kısa bir not yazın ve **Beyan oluştur** düğmesine basın.

Metin çevrimdışı işlenir. Araç bilinen rol işaretlerini kullanarak asistan yanıtlarını ayırır. Sohbet biçimi tanınmadığında her paragraf öğrenci notu sayılır. Bu durumda yapıştırılan metni ve dökümü kontrol edin. Ayrıştırma ve tür tahmini anahtar ifadelere dayanır. Girdi en fazla 100.000 karakter, liste en fazla 200 istem ve dökümde her istem en fazla 300 karakter olabilir.

## Kendini sına

1. Ders politikasını yapıştırın veya bir metin dosyası ya da kurgusal izlence yükleyin.
2. **Kendini sına** bölümünde alıştırmaya başlayın. Sırayla gösterilen 16 ödev durumunda **İzinli**, **Sınırda**, **İzinsiz** veya **Politika söylemiyor** seçeneklerinden birini işaretleyin.
3. **Cevabı kontrol et** ile kararınızı çevrimdışı taramayla karşılaştırın. Araç, dayanak olarak bulduğu cümleleri vurgular ve karar için kısa bir gerekçe gösterir.
4. Özette eşleşme sayısını ve gözden geçirebileceğiniz senaryoları görün. Açık hüküm bulunamayan ya da çelişkili kalan senaryoları tek tıkla düzenlenebilir e-posta taslağına ekleyin.

İlerleme sayfa açık olduğu sürece tutulur. Politikayı değiştirdiğinizde, sayfayı yenilediğinizde veya **Temizle** düğmesine bastığınızda ilerleme sıfırlanır.

İsterseniz **Claude ile inceleme** bölümünde **Kendi senaryomu değerlendir** veya **Bu politikaya özgü 5 senaryo üret** seçeneğini kullanın. **Claude’da aç** ile hazırlanan istemi Claude’a yapıştırın. Gelen JSON yanıtını aynı inceleme türü seçiliyken rehberde doğrulayın. Dayanağı metinde bulunamayan kararlar **Doğrulanamadı** olarak gösterilir.

## YZ yanıtını doğrula

1. En fazla 20.000 karakterlik bir YZ yanıtı yapıştırın veya **Kurgusal örneği yükle** ile uydurma bir kaynak ve yanlış bir yüzde içeren örneği deneyin.
2. **İddialara ayır** ile sayı, tarih, kaynak ve diğer riskleri görün. Her iddianın durumunu seçin ve kullandığınız kaynağı not edin.
3. Yansıma sorularını yanıtlayın. **Özeti beyana aktar**, özetinizi beyandaki doğrulama alanına yazar. **Markdown kopyala** ile özeti ve iddia listenizi alabilirsiniz.
4. İsterseniz **Claude’dan doğrulama ipucu al** ile birincil kaynak türleri için öneri alın. Claude’un JSON yanıtını yapıştırdığınızda metinle eşleşen ipuçları iddiaların yanında görünür.

Ayırma ve risk işaretleme çevrimdışı çalışır. Bir seferde en fazla 60 iddia gösterilir. Araç anahtar ifadelere ve noktalama işaretlerine dayanır. Bazı iddiaları atlayabilir veya gereksiz risk işaretleri gösterebilir. Kaynağın varlığını ve iddiayı destekleyip desteklemediğini öğrenci kontrol eder.

## Gerekli bilgiler

Çevrimdışı tarama ve alıştırma için dersin yapay zekâ politikası yeterlidir. Politika en fazla 100.000 karakter olabilir. Kendi senaryonuzu Claude ile değerlendirmek için planladığınız kullanımı yazın. Claude ile inceleme için internet bağlantısı ve Claude hesabı gerekir.

## Gizlilik

Sayfa girdi ve sonuçları tarayıcı içinde işler ve sunucuya göndermez. YZ doğrulama çalışması bu tarayıcıda saklanır. Doğrulama bölümündeki **Temizle** düğmesi bu çalışmayı ve kaydını siler. Claude sekmesini açan bağlantıya veri eklenmez. Öğrencinin Claude’a yapıştırıp gönderdiği metin, Claude hizmeti tarafından işlenir.

## Sınırlamalar

Anahtar ifade taraması istisnaları, çelişkileri veya metnin atıf yaptığı başka kuralları eksik yorumlayabilir. Claude doğrulaması, boşlukları ve tırnak ile tire biçimlerini eşitleyerek alıntıyı metinde arar. Üç noktayla kısaltılan alıntılarda parçalar sırayla bulunmalıdır. Doğrulayıcı en fazla 100.000 karakterlik yanıtları ve 16 düzeye kadar iç içe JSON yapısını işler. Alıntının yorumu destekleyip desteklemediğini öğrencinin kontrol etmesi gerekir. Rehber hukuki veya akademik karar vermez. Son söz öğretim elemanındadır.

## Katkı

Arayüz `docs/`, saf ES modülleri `docs/lib/`, kurgusal izlenceler `docs/ornekler/` ve testler `tests/` dizinindedir. GitHub Pages için yayın kaynağını ana dalın `/docs` klasörü olarak seçin. Uygulamanın kurulum, derleme veya API anahtarı gereksinimi yoktur.

Node.js ile kontrolleri çalıştırın.

```sh
npm test
for dosya in docs/*.js docs/lib/*.js docs/ornekler/*.js; do
  node --check "$dosya" || exit
done
```

Kural değişikliklerine Türkçe ve İngilizce örnek girdilerle test ekleyin. Katkılar MIT lisansı kapsamındadır.
