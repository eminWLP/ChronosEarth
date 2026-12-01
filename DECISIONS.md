# ChronosEarth — ürün ilkeleri ve karar kaydı

Bu belge ürünün uzun süre korunması beklenen ilkelerini ve mimari tercihlerin nedenlerini saklar. **Sabit**, “sonsuz ve değiştirilemez” anlamına gelmez: ürün sahibi amacı değiştirirse veya yeni kanıt güçlü bir değişiklik gerektirirse yeni karar eklenir ve eski kararın durumu belirtilir.

Bu karar kayıtları ilk kez **2026-11-23** tarihinde düzenlendi.

## Uzun ömürlü ürün ilkeleri

### P-01 — Ücretsiz ve anahtarsız çalışma

**Durum:** Yürürlükte  
**Karar:** Temel uygulama ücretli veri API'si, zorunlu API anahtarı, abonelik veya barındırılan arka uç gerektirmeyecek. Ücretsiz kamu kaynaklarının kota, erişilebilirlik ve kapsama sınırları kullanıcıdan gizlenmeyecek. Ücretsiz dağıtım hizmetleri temel uygulamayı çalıştırmak için zorunlu tutulmayacak.

**Neden:** Proje sıfır zorunlu maliyetle kullanılabilmeli. Ücretsiz hizmet “limitsiz ve her zaman açık” demek değildir.

### P-02 — Masaüstü tarayıcı önceliği

**Durum:** Yürürlükte  
**Karar:** Ana kullanım masaüstü PC, fare ve klavye içindir. Mobil uygulama veya mobil performans garantisi kapsamda değildir. Dar pencerede arayüzün güvenli biçimde bozulmaması yine de tercih edilir.

**Neden:** 3B küre ve çok panelli analiz düzeni masaüstünde önceliklidir.

### P-03 — Kaynak ve belirsizliği açık göster

**Durum:** Yürürlükte  
**Karar:** Olayın kaynağı, olay zamanı ve konum hassasiyeti birbirinden ayrılır. Yaklaşık uyarı noktası kesin olay yeri değildir. Haber başlığındaki ülke olay yeri sayılmaz. Kaynak puanı olayın doğruluğu değildir. Veri yokken sahte canlı olay üretilmez.

**Neden:** Harita karar vermeyi etkileyebilir; arayüz doğrulanmamış çıkarımları gerçek gibi sunmamalıdır.

### P-04 — Sivil ve kamusal kapsam

**Durum:** Yürürlükte  
**Karar:** Sistem herkese açık kaynaklardaki sivil durumsal farkındalık içindir. Kaynaksız askerî kontrol, cephe, tehdit veya kişi takibi iddiası üretilmez.

**Neden:** Harita üzerindeki referans ile güncel ve doğrulanmış operasyonel bilgi birbirine karıştırılmamalıdır.

## Şimdilik geçerli mimari kararlar

### A-01 — Vite istemci SPA'sını koru

**Durum:** Yürürlükte, yeniden değerlendirilebilir  
**Karar:** Vite + React 18 + TypeScript uygulamasını koru. Canlı akışlar tarayıcıdan doğrudan kamu kaynaklarına gider; mevcut statik veri üretim betiği yardımcı ve isteğe bağlıdır. Yeni bir sunucu veya kurulum gerektiren yerel servis ekleme.

**Neden:** Mevcut uygulama bu mimaride çalışıyor ve bu tercih ücretsiz/kurulumsuz ürün hedefiyle uyumlu. Yeni mimari yalnızca ölçülmüş ihtiyaç ve belgelenmiş karar ile gündeme alınır.

### A-02 — Node yerleşik test çalıştırıcısı

**Durum:** Superseded (2026-11-26) — Yerine **A-03** geçti.  
**Karar:** `tests/*.test.mjs` ve `node:test` düzenini kullan. Vitest veya başka test çatısı ekleme; ihtiyaç ortaya çıkarsa önce maliyet, bakım ve göç gerekçesini karar kaydına yaz.

**Neden:** Mevcut testler ek bir test bağımlılığı olmadan çalışıyor.

### A-03 — Vitest, Testing Library ve fake-indexeddb test altyapısı

**Durum:** Yürürlükte (2026-11-26)  
**Karar:** `tests/*.test.{ts,tsx}` için açık kaynaklı **Vitest**, **@testing-library/react**, **happy-dom** ve **fake-indexeddb** kullan; tüm kalite kapılarını tek komutla çalıştırmak için `npm run verify` (`scripts/verify.mjs`) betiğini kullan.

**Neden:** Proje sahibinin açık yönlendirmesiyle özel `ts.transpile` / `new Function` metin kesme yamaları yerine doğrudan TypeScript, IndexedDB önbelleği, zamanlayıcı/ağ sahteleme ve React arayüz testlerini destekleyen ücretsiz, olgun açık kaynak araçlara geçildi.

### A-04 — İkincil sismik sağlayıcı EMSC TTL ve tekilleştirme eşikleri

**Durum:** Yürürlükte (2026-12-01)  
**Karar:** EMSC SeismicPortal FDSN-event JSON akışı (`minmagnitude=2.5`, `limit=60`, `CC BY 4.0`) tarayıcıda **90 sn (`90_000 ms`)** TTL ile sorgulanır. Aynı sismik olay hem USGS hem EMSC tarafından bildirildiğinde (`|Δt| ≤ 180 sn`, merkez üssü uzaklığı `≤ 50 km` ve `|Δmag| ≤ 0.5`), çift harita pini oluşmaması için birincil kaynak olan **USGS kaydı korunur**, eşleşen EMSC kaydı elenir (`deduplicateSeismicEvents`).

**Neden:**
- **90 sn TTL (60 sn yerine):** USGS (`60 sn`) küresel birincil sismik akış olarak kalır. EMSC ise özellikle Avrupa–Akdeniz mikro/bölgesel depremlerini tamamlar; `90 sn` TTL iki sismik uç noktaya her dakika eşzamanlı istek bindirmeden taze veri sağlar ve ücretsiz kamu sunucusuna (`seismicportal.eu`) gereksiz trafik yüklemez.
- **Tekilleştirme eşikleri (`180 sn`, `50 km`, `0.5 mag`):** Aynı depremin farklı sismik istasyon ağları (USGS NEIC vs EMSC-CSEM) tarafından yayımlanan ilk otomatik/gözden geçirilmiş çözümlerinde köken zamanı birkaç dakika (`≤ 180 sn`), merkez üssü konumu istasyon dağılımına bağlı olarak onlarca kilometre (`≤ 50 km`) ve büyüklük ölçeği (`Mw/ML/mb`, `≤ 0.5`) sapabilir. Bu üç koşul birlikte sağlandığında olayların aynı deprem olduğu kabul edilir ve USGS birincil tutulur.

## Karar değiştirme yöntemi

1. Yeni istek veya kanıtın hangi kararı etkilediğini belirt.
2. Mevcut kararın neden yetmediğini ve ücretsiz/masaüstü/veri güveni ilkelerine etkisini değerlendir.
3. Bu belgeye yeni, tarihli bir karar ekle; önceki kararı `Superseded` olarak işaretle ve yenisine bağlantı ver.
4. `SPEC.md`, `ARCHITECTURE.md`, `ROADMAP.md` ve kodu yeni kararla tutarlı hale getir.

Ürün sahibinin açık isteği ürün ilkelerinin önüne geçebilir. Yalnızca teknik tercih değişiyorsa teknik gerekçeyi belgeleyip uygulamayı sürdür; proje sahibine kodlama ayrıntısı yükleme.
