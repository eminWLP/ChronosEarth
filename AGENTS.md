# ChronosEarth — ortak ajan yönergesi

Bu dosya projeye yardım eden **Codex, Antigravity ve diğer kodlama ajanlarının ortak giriş noktasıdır**. Yeni oturumda önce bunu, sonra aşağıdaki kaynak belgeleri oku. Konuşma geçmişi proje gerçeği değildir; dosyalar ve çalışan kod esas alınır.

## Proje sahibine çalışma biçimi

Proje sahibi yazılım geliştirme ayrıntılarını bilmek zorunda değildir. İsteği günlük dille anlatabilir; ajan gerekli dosyaları bulur, değişikliği uygular, doğrular, ilgili belgeleri günceller ve sonucu sade Türkçeyle açıklar. Proje sahibinden terminal komutu çalıştırması, dosya düzenlemesi veya teknik seçim yapması istenmez.

Teknik tercihlerde mevcut mimariyi ve `DECISIONS.md` belgesini izle. Küçük ve geri alınabilir tercihlerde makul varsayımla ilerle. Yalnızca ürünün anlamını, veri güvenini, ücretsiz çalışma koşulunu veya başka önemli bir kararı gerçekten değiştiren ve belgelerden çıkarılamayan bir seçim varsa kullanıcıya kısa bir soru sor; bundan bağımsız işleri sürdür.

## İlk okunacak belgeler

1. `DECISIONS.md` — sabit ürün ilkeleri ve yürürlükteki kararlar.
2. `SPEC.md` — ürünün amacı, kapsamı ve kabul ölçütleri.
3. `PROJECT_STATE.md` — bugün çalışanlar, doğrulama sonucu ve sıradaki iş.
4. Değişiklik alanına göre `ARCHITECTURE.md`, `ROADMAP.md` ve ilgili yerel kaynak/testler.

Belgelerin görevleri farklıdır: **kararlar** uzun ömürlü ilkeleri, **şartname** ürün davranışını, **mimari** bugün çalışan yapıyı, **proje durumu** mevcut ilerlemeyi, **yol haritası** ise değişebilen geleceği anlatır. Aynı bilgiyi her belgeye kopyalama. Çelişki görürsen kodu ve yapılandırmayı inceleyip doğru belgeyi düzelt; tahmin etme.

## Değişmez ilkeler ve değişebilen alanlar

- Kullanıcının açıkça değiştirmediği sürece uygulama ücretsiz, anahtarsız, masaüstü PC odaklı ve tarayıcıda çalışır.
- Kaynak, tarih veya konum bilgisi uydurma. Ücretsiz akışların kapsama ve erişim sınırlarını görünür tut; yaklaşık konumu kesinmiş gibi sunma.
- Teknik yığın veya ürün ilkesi `DECISIONS.md` içinde gerekçeli olarak değiştirilmedikçe mevcut Vite/React/TypeScript uygulamasını koru.
- Veri kaynakları, olay kategorileri, arayüz, performans iyileştirmeleri ve yol haritası **sürekli geliştirilecek alanlardır**; bugünkü özellik listesini tamamlanmış nihai ürün sanma.
- “Sabit” kararlar da kullanıcı isteğiyle veya gerekçeli yeni kararla değiştirilebilir. Yeni kararı eskisini sessizce silmeden `DECISIONS.md` içine kaydet.

## Depoda doğrulanmış teknik gerçekler

- Kök uygulama Vite 8, React 18 ve TypeScript tabanlı istemci SPA'sıdır; Next.js sunucusu/API route'u yoktur.
- `src/App.tsx` uygulama durumunu ve paneller arası seçimleri yönetir.
- `src/components/` arayüzü ve Globe.gl/Three.js küresini içerir.
- `src/services/` veri alma, dönüştürme, önbellek ve arama/filtreleme işlerini içerir.
- `src/types/` veri sözleşmelerini; `src/data/` ve `public/data/` coğrafi/başlangıç verilerini içerir.
- `tests/*.test.{ts,tsx}`, **Vitest** (`happy-dom`, `@testing-library/react`, `fake-indexeddb`) kullanır (`DECISIONS.md` A-03). Tüm kontrolleri tek adımda çalıştırmak için `npm run verify` kullanılabilir.
- `_legacy_chronosearth/` eski Next.js taslağıdır; etkin Vite uygulamasıyla karıştırma.
- Veri güncelleme betiği ve elle tetiklenen GitHub Actions işi uygulamanın canlı çalışması için gerekli değildir.

## Uygulama akışı

1. İsteği ve etkilenecek bölümü belirle; mevcut kodu, testleri ve yakın tarihli proje durumunu oku.
2. Büyük işi küçük, tamamlanabilir parçalara ayır. Önce en riskli veya kullanıcıya en çok değer veren dilimi bitir.
3. Davranış değişiyorsa önce ilgili testi ekle/değiştir, sonra uygulamayı düzenle. UI değişikliklerinde mümkünse gerçek masaüstü tarayıcıda doğrula.
4. Değişikliği incele; veri kaynağı, tipler, erişilebilirlik, performans, hata davranışı ve mevcut özelliklere etkisini kontrol et.
5. İlgili belgeleri güncelle. Mimari/değer akışı değiştiyse `ARCHITECTURE.md`, ürün kuralı değiştiyse `SPEC.md` ve `DECISIONS.md`, ilerleme değiştiyse `PROJECT_STATE.md`, gelecek işlerin sırası değiştiyse `ROADMAP.md` güncellenir.
6. Geliştirme dilimi sonunda kalite komutlarını çalıştır; çalıştırılamayan kontrolü ve sebebini açıkça bildir.

## Veri kaynağı ekleme koşulları

Yeni bir akışı eklemeden önce resmî dokümanından ücretsiz/anahtarsız erişimi, kullanım koşullarını, coğrafi kapsamı, güncelleme anlamını, koordinat ve zaman alanlarını, sınırları ve tarayıcı CORS erişimini doğrula. Sonra kaynak dönüştürücüsünü, TTL/hata/boş yanıt davranışını, kaynak bağlantısını ve güncellik/konum etiketini test et. Bir koşul doğrulanamıyorsa kaynağı “aday” olarak yol haritasında tut; canlı kaynakmış gibi gösterme. Kaynaklara zorunlu sunucu veya ücretli servis ekleme.

## Doğrulama komutları

Node sürümü `package.json` içindeki `engines` aralığını karşılamalıdır. Etkin komutlar:

```powershell
npm run test
npm run type-check
npm run lint
npm run build
```

CI da aynı komutları kullanır. Test/build komutu başarısızsa sebebini bulup düzelt; testi silerek, atlayarak veya kalite ölçütünü gevşeterek yeşil gösterme. Gerçek cihaz FPS'si ölçülmeden sabit performans garantisi verme. Üretim derlemesinin büyük ertelenmiş küre paketi uyarısını, `PROJECT_STATE.md` içinde bilinen sınır olarak tut.

## Teslim biçimi

Son yanıtta neyin değiştiğini, hangi kontrollerin geçtiğini ve kullanıcı açısından önemli kalan sınırlamayı kısa ve sade Türkçeyle açıkla. Yapılmayan işi tamamlandı gösterme. Kullanıcı istemedikçe commit, yayınlama veya dışarıya mesaj gönderme.

## AI Ajan Çalışma Protokolü ve Modülerlik İlkeleri

- **Modülerlik ve ~300 satır hedefi:** Yeni kod mevcut monolitik dosyalara yığılmaz; tek sorumluluklu, ~300 satır hedefinde modüllere ayrılır (`App.tsx`, `GlobeCanvas.tsx`, `dataService.ts`, `providerMappers.ts` gibi büyük dosyalarda yalnızca ilgili bölüm okunup düzenlenir).
- **Minimum okuma ve tekrar yasağı:** Her görevde yalnızca ilgili belgeler okunur (`RULES.md` ve `_legacy_chronosearth/` okunmaz). Ürün ilkesi `DECISIONS.md`, davranış `SPEC.md`, teknik yapı `ARCHITECTURE.md`, güncel durum `PROJECT_STATE.md`, gelecek işler `ROADMAP.md` içindedir; belgeler arası çelişki olursa öncelik sırası `DECISIONS.md` → `SPEC.md` → `ARCHITECTURE.md` → `PROJECT_STATE.md` → `ROADMAP.md` şeklindedir.
- **Test kapsamı dürüstlüğü:** Test sayısı hiçbir zaman tüm akışların garantisi değildir; gerçek tarayıcı doğrulaması ve gerçek donanım FPS/bellek ölçümü yapılmadıysa `PROJECT_STATE.md` içinde açıkça "ölçülmedi" / "doğrulanmadı" olarak tutulur.
- **Oturum devri (Handoff):** Oturum yarım kalırsa veya dilim tamamlanırsa `PROJECT_STATE.md` içindeki **Bugün**, **Son doğrulama**, **Devir Notu** (tam dosya/konum, biten iş, yarım iş, son komut çıktısı, minimum okuma listesi, bir sonraki somut adım) ve **Sıradaki en değerli işler** bölümleri güncellenir.
