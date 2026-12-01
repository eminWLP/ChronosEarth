# ChronosEarth Sistem Tanımı

## Amaç ve kullanıcı

ChronosEarth, masaüstü bilgisayarda tarayıcıyla çalışan, ücretsiz ve anahtarsız kamu verilerini etkileşimli 3B dünya üzerinde gösteren sivil durumsal farkındalık uygulamasıdır. Haber izleyicileri, araştırmacılar ve gazeteciler olayları kaynaklarına giderek inceleyebilir.

Ücretsiz kaynaklar bütün dünya olaylarını kapsamaz ve gerçek zamanlılık garantisi vermez. Uygulama bu nedenle eksiksizlik iddiasında bulunmaz; kapsamı, kaynak bağlantısını, son başarılı kontrol zamanını ve konum hassasiyetini mümkün olduğunda gösterir.

## Ürün sınırları

- Ana uygulama Vite, React 18 ve TypeScript tabanlı istemci tarafı SPA'dır; zorunlu sunucu, hesap, API anahtarı veya ücretli servis yoktur.
- Veri akışları tarayıcıdan kamu kaynaklarına doğrudan gider. CORS, rate limit, ağ kesintisi ve kaynak değişikliği nedeniyle bazı akışlar kullanılamayabilir.
- Hedef fare/klavye kullanan masaüstü PC'dir. Mobil için özellik veya performans garantisi verilmez.
- GDELT haber başlıkları tek başına olay koordinatı sayılmaz. Yaklaşık koordinatlar kesin nokta gibi sunulmaz. Kaynak puanı, sağlayıcı/yayıncı alanı ve kaynak sayısına dayalı kaba bir göstergedir; olay doğruluk puanı değildir.
- Kaynak veya güncellik dayanağı olmayan canlı askerî kontrol, cephe veya tehdit iddiası üretilmez.
- Yerel veri güncelleme betiği ve GitHub Actions iş akışı ana uygulamanın çalışması için zorunlu değildir. Otomatik uzaktan çalıştırma kullanıma bağlı ücretsiz kota ve platform koşullarına tabidir.

## Uzun süre korunacak ürün ilkeleri

Bu ilkeler `DECISIONS.md` içinde nedenleriyle kaydedilmiştir. Ürün sahibi hedefi değiştirirse güncellenebilir; ajanlar bunları sessizce gevşetmez.

- Ücretsiz temel kullanım; ücretli/anahtarlı veri hizmeti ve zorunlu arka uç yok.
- Masaüstü PC, tarayıcı, fare ve klavye önceliği.
- Sivil ve açık kaynaklı durum bilgisi; kaynak, zaman ve konum belirsizliğini dürüst gösterme.
- Uydurma olay, koordinat, doğrulama veya canlı askerî kontrol iddiası yok.

## Sürekli değişecek ürün alanları

- Veri sağlayıcıları, coğrafi kapsama, olay sınıfları ve güncelleme sıklıkları.
- Küre ve yan paneller, arama/filtre işlevleri, katmanlar ve analiz araçları.
- Performans bütçeleri ve görselleştirme tekniği; ölçüm ve gerçek donanıma göre değişebilir.
- Teknik mimari; Vite/React mevcut tercihtir, ihtiyaç ve gerekçeli karar ile değiştirilebilir.

Ürün sahibi yazılım geliştirme ayrıntılarını bilmek zorunda değildir. İsteği doğal dille belirtir; Codex/Antigravity uygun teknik adımları ve doğrulamayı üstlenir.

## Mevcut kabiliyetler

- Globe.gl/Three.js ile 3B küre, ülke/il sınırları, olay işaretleri, kümeler, filtreler, arama ve zaman penceresi.
- GDELT haberleri, USGS depremleri, EMSC SeismicPortal depremleri (CC BY 4.0, Avrupa–Akdeniz odaklı), NASA EONET doğal olayları, GDACS afet uyarıları ve ABD NWS hava uyarıları.
- Kaynak başına TTL yenilemesi, elle yenileme, IndexedDB önbelleği ve kaynak sağlık durumu.
- Kaynak olayının konumu, yaklaşık uyarı alanı ve başlıkta geçen ülke birbirinden ayrılır; uygun olmayan kayıtlar pimsiz listede kalabilir.
- Kaynak ve coğrafi başlangıç paketlerinden hiçbiri yüklenemezse uygulama sahte olay yerine boş durumu kullanır.

## Tamamlanma ölçütleri

- `npm run test`, `npm run lint`, `npm run type-check` ve `npm run build` yerelde ve CI'da aynı proje yapılandırmasıyla geçer.
- Her canlı akış için başarı, geçerli boş yanıt, bozuk yanıt, ağ/zaman aşımı hatası, TTL ve son bilinen veriyi koruma davranışı test edilir.
- Her gösterilen olayın kaynak bilgisi korunur; konumun niteliği belirsizse kesin konum iması yapılmaz.
- Masaüstünde açılış, arama/filtre, olay seçimi, kaynak hatası ve çevrimdışı başlangıç doğrulanır.
- Performans iddiaları hedef cihaz ölçümüne dayanır; belirli FPS bütün makineler için garanti edilmez.

## Teknoloji ve komutlar

Etkin yığın Vite 8, React 18, TypeScript, Globe.gl/Three.js ve Vitest (Testing Library + happy-dom + fake-indexeddb) test altyapısıdır. Kullanılan Node sürümü `package.json` içindeki engine aralığını karşılamalıdır.

```bash
npm run dev
npm run verify
npm run test
npm run lint
npm run type-check
npm run build
npm run preview
```

## Planlanan işler

ABD dışı resmi hava/afet kaynaklarını eklemeden önce ücretsiz erişim, tarayıcı CORS'u, kullanım koşulları, coğrafi kapsam, hız ve bakım sürekliliği doğrulanmalıdır. Kaynak katalogu, daha geniş testler ve gerçek cihaz performans ölçümü yol haritasındadır; tamamlanmış özellik sayılmaz.
