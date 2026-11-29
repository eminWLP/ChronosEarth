# ChronosEarth — yaşayan yol haritası

Bu yol haritasının bitiş tarihi yoktur: ürün geliştikçe öncelikler değişir. Uygulanmış özellikler burada tekrar listelenmez; bugünkü gerçekler `PROJECT_STATE.md`, teknik yapı `ARCHITECTURE.md` içindedir. Ajanlar her yeni istekte kullanıcı değerini, veri güvenini, ücretsiz çalışma koşulunu ve mevcut darboğazı yeniden değerlendirip sıradaki işi günceller.

## Şimdiki öncelik — veri güvenilirliği

1. Her canlı sağlayıcıda TTL, hata, bozuk yanıt, başarılı boş yanıt, önbellekteki son veri ve koordinat/zaman sınırları için yalıtılmış testleri genişlet.
2. Tarayıcı canlı akışları ile başlangıç verisi üretme betiğinin kapsam farkını azalt veya kaynak bazında bilinçli fark olarak belgele.
3. Kaynak sağlık göstergesinde “son başarılı kontrol”, “olay zamanı”, “kapsam”, “yaklaşık konum” ve sağlayıcı hatasını birbirine karıştırmadan anlat.

## Sonraki aşama — dünya kapsamını büyüt

- Ücretsiz, anahtarsız, açıkça kullanılabilir resmi veri kaynaklarını bölge/hazard/kaynak türüne göre araştır.
- Kaynağı eklemeden önce resmî şema, lisans/atıf, veri sınırı, güncelleme anlamı, CORS ve masaüstü tarayıcı erişimini kontrol et.
- [EMSC SeismicPortal FDSN-event JSON servisi](https://www.seismicportal.eu/fdsnws/event/1/query?format=json): CC BY 4.0 lisansı, ücretsiz/anahtarsız erişim ve `Access-Control-Allow-Origin: *` CORS başlığı doğrulandı; Avrupa-Akdeniz deprem kapsamını güçlendirmek için bir sonraki veri kaynağı entegrasyonuna hazırdır (atıf: `EMSC-CSEM SeismicPortal`).
- Haber kapsamını koordinatlı olay katmanı gibi sunma; çatışma ve siyaset başlıklarında kaynak ve konum belirsizliğini koru.

## Sürekli iyileştirme

- Masaüstü panel düzeni, olay ayrıntısı, filtreleme ve klavye erişimini gerçek kullanım akışlarıyla geliştir.
- Farklı donanımlı masaüstü bilgisayarlarda FPS, bellek, küre başlatma süresi ve paket indirme boyutunu ölç; optimizasyonları ölçüme göre seç.
- Kaynak kesintisi, çevrimdışı açılış, bozuk veri ve çok sayıda olay durumlarında kullanıcıya açık, çalışmaya devam eden ekranlar sağla.
- Ücretsiz dağıtım ve otomasyon seçeneklerini periyodik olarak yeniden doğrula; ücret veya kota gerektiren bir hizmeti varsayılan çalışma şartı yapma.

## Her sürüm dilimi için tamamlanma ölçütleri

- Kullanıcı isteği şartname ve sabit ilkelerle tutarlı.
- İlgili testler, tip kontrolü, lint ve üretim derlemesi geçiyor.
- Değişen gerçekler doğru belgeye işlendi; sonraki iş `PROJECT_STATE.md` içinde açık.
- Ölçülmemiş performans, kapsam veya güven iddiası eklenmedi.

Bu ölçütler tek bir “proje bitti” noktası oluşturmaz. Her tamamlanan dilimden sonra yeni en değerli iş seçilir.
