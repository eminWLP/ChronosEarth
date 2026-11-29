# ChronosEarth mühendislik ilkeleri

Bu ilkeler ürünü geliştiren Codex, Antigravity ve diğer ajanlar için geçerlidir. Ürün hedefinin nedenlerini `DECISIONS.md`, kodlama ve doğrulama sürecini `AGENTS.md` ile `AI_DEVELOPMENT.md` açıklar. Bu belge, dış hesap veya NotebookLM entegrasyonu varsaymaz.

## 1. Zorunlu maliyet çıkarma

- Temel uygulama ücretli veri servisi, zorunlu API anahtarı/abonelik veya barındırılan arka uç gerektirmez.
- Her ücretsiz kamu kaynağının lisans/atıf, kota, erişim, CORS ve kapsam koşulları doğrulanır; ücretsiz servisler kesintisiz veya sınırsız kabul edilmez.
- İsteğe bağlı dağıtım veya otomasyon ücretsiz kotaya bağlıysa, uygulamanın yerel/temel kullanımını buna bağımlı kılma.

## 2. Masaüstü bilgisayarı gözet

- Hedef fare/klavye kullanan masaüstü tarayıcısıdır.
- Sekme görünmezken küre çizimini ve otomatik dönüşü duraklat; Three.js kaynaklarını kullanım bitince temizle.
- FPS, bellek ve ısı için garanti yazma; performansı hedef cihaz ve ölçümle tanımla.
- Web Worker'ı ölçüm veya olay hacmi ana iş parçacığını etkilediğinde kullan; küçük işlere gereksiz altyapı ekleme.

## 3. Olay bilgisinin doğruluğunu koru

- Harici veri doğrulanmamış girdidir; yanıt biçimini, koordinat aralığını ve zaman damgasını sınırda denetle.
- Kaynak, olay zamanı, uyarı/şiddet düzeyi ve konum hassasiyeti farklı anlamlardır; birini diğeri gibi gösterme.
- Yaklaşık noktayı yaklaşık, başlıktan çıkarılan yeri teyitsiz olarak etiketle. Konum veya zaman yoksa sahte değer üretme.
- Kaynak başarısızsa son geçerli veriyi koru ve bayat/erişilemez durumunu belirt; boş yanıtı da hata durumundan ayır.
- Kaynaksız cephe, kontrol alanı, tehdit veya kişi takibi iddiası ekleme.

## 4. İstekleri ve çevrimdışı davranışı yönet

- Kaynak bazlı TTL ve mevcut IndexedDB önbelleğini kullan; TTL içinde aynı kaynağı gereksiz yere çağırma.
- İstekleri zaman aşımı ve eşzamanlı yenileme korumasıyla yönet; tekrar denemeyi sağlayıcı limitlerini gözeterek sınırla.
- Çevrimdışı açılışta son geçerli paket/önbellek veya dürüst boş durum kullan; örnek veriyi canlıymış gibi karıştırma.

## 5. Basit ve anlaşılır yapı kur

- Etkin uygulama Vite/React/TypeScript SPA'sıdır. Değiştirmek için ölçülmüş ihtiyaç ve karar kaydı gerekir.
- TypeScript `strict` açık kalır. Yeni kodda `any` ekleme; var olan kullanımı değişiklik alanında mümkün olduğunda güvenli tiplere indir.
- Kaynak eklemek veya sistem davranışını değiştirmek mimari/arayüz belgelerini de günceller.
- Gereksiz bağımlılık, yinelenen veri hattı, sahte başarı veya çalışmayan doküman örneği ekleme.

## 6. Doğrula ve durum bırak

Çalışan komutlar `npm run test`, `npm run type-check`, `npm run lint` ve `npm run build` şeklindedir. Her anlamlı kod diliminde uygun kontrolleri çalıştır; son teslimden önce dördünü de çalıştır. Tarayıcı testi mümkün değilse bunu görsel doğrulama yapılmış gibi anlatma.

Sonuçta doğrulanmış gerçekleri `PROJECT_STATE.md` içine, uzun ömürlü ürün kararlarını `DECISIONS.md` içine yaz. Değişebilir gelecek işlerini `ROADMAP.md` içinde tut. Proje sahibi teknik ayrıntı bilmek zorunda değildir; ajanlar uygulama ve doğrulamayı üstlenir.
