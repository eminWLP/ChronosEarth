# ChronosEarth — güncel proje durumu

> Bu belge anlık fotoğraftır; güncellendikçe yenilenir. Gelecek işlerin tamamı `ROADMAP.md`, ürün ilkeleri `DECISIONS.md` içindedir.

## Bugün

- Çalışan ürün masaüstü PC tarayıcısı için hazırlanmış Vite 8 + React 18 + TypeScript SPA'dır.
- 3B küre, ülke/il coğrafyası, olay listesi, arama/filtre, zaman çizelgesi, kümeler, olay yoğunluğu, kaynak durumu ve IndexedDB önbelleği vardır.
- Canlı tarayıcı akışları GDELT haberleri, USGS depremleri, NASA EONET doğal olayları, GDACS afet uyarıları ve ABD NWS hava uyarılarıdır. Hepsi ücretsiz/açık kullanım hedeflidir; erişim ve kapsam garantisi vermez.
- Her kaynağın yenileme aralığı ayrıdır. Başarısız yanıt önceki veriyi korur; başarılı boş yanıt eski kayıtları temizleyebilir. Geçersiz veya eksik kaynak zamanından “şimdi” tarihi türetilmez.
- `dataService.ts` içindeki saf iş mantığı `providerMappers.ts`, `eventQuery.ts` ve `formattersTr.ts` modüllerine ayrıştırılmıştır.
- Eski Next.js döneminden kalan kök `.next/`, `types/`, `tsconfig.tsbuildinfo` ve kullanılmayan şablon SVG dosyaları temizlenmiştir (`_legacy_chronosearth/` arşivi korunmuştur).
- Test altyapısı açık kaynaklı **Vitest + @testing-library/react + happy-dom + fake-indexeddb** üzerine taşınmıştır; tek komutla doğrulama için `npm run verify` (`scripts/verify.mjs`) mevcuttur.
- Veri üretme betiği başlangıç paketini günceller; canlı tarayıcı akışı değildir. GitHub Actions işi isteğe bağlı ve elle tetiklenir.
- Kaynaksız askerî/tehdit iddiaları ve haber başlığından uydurulan olay koordinatları gösterilmez.

## Son doğrulama

**2026-11-26** tarihinde `npm run verify` ile tüm uygulama kontrolleri çalıştırıldı:

- `npm run type-check` — geçti.
- `npm run lint` — geçti.
- `npm run test` — 23 test dosyasında 100 test geçti (`vitest` + `vmThreads` havuzu; `TopBar`, `LeftFilterPanel`, `RightIntelPanel`, `TimelineBar` UI testleri, `App` entegrasyon testi, `refreshLiveData` TTL/hata/boş yanıt/önbellek testleri ve `eventQuery` testleri dahil).
- `npm run build` — geçti ve paket bütçesi denetimi geçti (başlangıç girdisi 274 kB, küre ve WebGPU parçaları ertelenmiş).

Üretim derlemesi küre çizimini ilk açılıştan erteler. Küre paketi yaklaşık **1,39 MB ham** olduğu için Vite büyük parça uyarısı verir; mevcut derleme bütçesi bu ertelenmiş parça için geçer. Gerçek masaüstü cihaz FPS/bellek ölçümü henüz yapılmadı.

## Bilinen kapsam boşlukları

- GDELT küresel haber dizinidir; olay koordinatı sağlamaz ve haber olay doğrulaması değildir.
- NWS yalnızca ABD uyarılarını sağlar. GDACS akışı en çok 100 kayıtla sınırlıdır.
- Yeni bir dünya çapı çatışma/olay kaynağı henüz doğrulanmış ve eklenmiş değildir.
- Tarayıcı CORS, ağ, kota ve sağlayıcı biçim değişiklikleri canlı akışları etkileyebilir.
- Canlı tarayıcı servisleriyle başlangıç paketi üreten betiğin kaynak kapsamı aynı değildir; bu farkın giderilmesi veya açıkça sürdürülmesi gerekir.
- Antigravity/Codex için ortak talimat `AGENTS.md` içinde, ayrıntılı çalışma yöntemi `AI_DEVELOPMENT.md` içindedir. `RULES.md` ve `.cursorrules` yalnızca eski bağlantılar için işaretçidir.

## Sıradaki en değerli işler

1. CC BY 4.0 lisansı ve CORS erişimi doğrulanan EMSC SeismicPortal FDSN-event JSON akışını (`seismicportal.eu`) isteğe bağlı veya ikincil sismik sağlayıcı olarak entegre et ve atıf bilgisini ekle.
2. Masaüstü tarayıcıda (`npm run preview`) açılış, arama/filtre, kaynak hatası ve çevrimdışı görünümü doğrula.
3. Gerçek PC'lerde küre FPS/bellek/ilk yükleme süresini ölç; sonra gerekirse çizim kalitesi ve paket boyutunu iyileştir.
4. Haber/çatışma kapsamı için ek ücretsiz, anahtarsız ve CORS izinli kamu kaynaklarını değerlendir.
