# ChronosEarth — yaşayan yol haritası

Bu yol haritasının bitiş tarihi yoktur: ürün geliştikçe öncelikler değişir. Uygulanmış özellikler burada tekrar listelenmez; bugünkü gerçekler `PROJECT_STATE.md`, teknik yapı `ARCHITECTURE.md` içindedir. Ajanlar her yeni istekte kullanıcı değerini, veri güvenini, ücretsiz çalışma koşulunu ve mevcut darboğazı yeniden değerlendirip sıradaki işi günceller.

## Şimdiki öncelik — mimari modülerlik ve gerçek cihaz doğrulaması

1. Gerçek masaüstü tarayıcıda açılış, arama/filtre, kaynak hatası, çevrimdışı önbellek yaşı/yeniden deneme ve bu makinede FPS/bellek ölçümüyle performans bütçesi oluştur.
2. Gerçek cihazda canlı tarayıcı kontrolü (`npm run preview`) ve farklı donanımlarda FPS/bellek ölçümü tamamla.
3. Araştırmacı izleme listesi için dışa aktarma şablonlarını ve Wikimedia Güncel Olaylar aday kaynağını değerlendir.

## Sonraki aşama — dünya kapsamını büyüt

- Ücretsiz, anahtarsız, açıkça kullanılabilir resmi veri kaynaklarını bölge/hazard/kaynak türüne göre araştır.
- Kaynağı eklemeden önce resmî şema, lisans/atıf, veri sınırı, güncelleme anlamı, CORS ve masaüstü tarayıcı erişimini kontrol et.
- Haber kapsamını koordinatlı olay katmanı gibi sunma; çatışma ve siyaset başlıklarında kaynak ve konum belirsizliğini koru.

### Araştırılan kaynak adayları (canlı akışa eklenmemiş)

| Aday Kaynak | Doğrulanan Durum (2026-12-01) | CORS (`ACAO`) | Koordinat & Kapsam | Karar |
| --- | --- | --- | --- | --- |
| **ReliefWeb API v2** | HTTP 400 (`appname` zorunlu ve onay gerektiriyor) | — | Afet & insani yardım | **`P-01` ile elendi** (anahtarsız tarayıcı erişimi yok) |
| **UCDP GED API** | HTTP 401 (erişim anahtarı/token gerektiriyor) | — | Çatışma olayları | **`P-01` ile elendi** (anahtar gerektiriyor) |
| **ACLED** | Zorunlu kayıt ve OAuth/API anahtarı gerektiriyor | — | Çatışma & protesto | **`P-01` ile elendi** (anahtar gerektiriyor) |
| **NOAA SWPC Alerts** | HTTP 200 (ücretsiz/anahtarsız) | `*` | Uzay hava durumu; coğrafi enlem/boylam yok | **Harita pini için uygun değil** (pimsiz aday) |
| **Wikimedia REST (Featured/Current)** | HTTP 200 (ücretsiz/anahtarsız) | `*` | Gündem/ansiklopedik özet; olay koordinatı tutarlı değil | **Aday** (ayrı filtre/şema incelemesi gerekir) |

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
