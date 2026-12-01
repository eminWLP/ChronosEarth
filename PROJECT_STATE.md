# ChronosEarth — güncel proje durumu

> Bu belge anlık fotoğraftır; güncellendikçe yenilenir. Gelecek işlerin tamamı `ROADMAP.md`, ürün ilkeleri `DECISIONS.md` içindedir.

## Bugün

- Çalışan ürün masaüstü PC tarayıcısı için hazırlanmış Vite 8 + React 18 + TypeScript SPA'dır (`README.md` içindeki merge çakışması temizlenmiştir).
- `src/App.tsx` içindeki veri orkestrasyonu ve seçim durumları `src/hooks/useWorldIntelData.ts` ve `src/hooks/useGlobeSelection.ts` modüllerine ayrıştırılmıştır.
- `src/components/RightIntelPanel.tsx` bileşeni `src/components/intel/` altındaki tek sorumluluklu bileşenlere (`CategoryBadge.tsx`, `EventDetailView.tsx`, `GeoEntityDetailView.tsx`, `CountryProfileTab.tsx`, `CountryListsTabs.tsx`) bölünmüştür.
- `src/components/GlobeCanvas.tsx` içindeki HTML rozet/tooltip üretimi `src/services/globeMarkerHtml.ts`, yıldız/gece/atmosfer Three.js katmanları `src/services/globeAtmosphere.ts` modüllerine ayrılmıştır (`GlobeCanvas.tsx` ~656 satıra indirilmiştir).
- Canlı tarayıcı akışları **GDELT haberleri**, **Wikimedia Güncel Olaylar**, **USGS depremleri**, **EMSC SeismicPortal depremleri (CC BY 4.0)**, **NASA EONET doğal olayları**, **GDACS afet uyarıları** ve **ABD NWS hava uyarıları**dır.
- `src/services/dataService.ts` içindeki HTTP istemcisi `src/services/httpClient.ts`, IndexedDB önbelleği `src/services/idbCache.ts`, il/bölge GeoJSON yükleyicisi `src/services/provinceGeoService.ts` ve URL sanitizasyonu `src/services/urlSanitizer.ts` modüllerine ayrıştırılmıştır (`dataService.ts` ~405 satıra indirilmiştir).
- Güvenlik, WebGL/React yaşam döngüsü, antimeridyen/konum dürüstlüğü, IndexedDB dayanıklılığı, dar masaüstü yerleşimi, erişilebilirlik (ARIA `tablist`, `aria-pressed`, `aria-label`, kontrast) ve `scripts/fetch-data.mjs` GDELT ID çakışması kusurları giderilmiştir.
- `src/components/GlobeCanvas.tsx`, `src/components/TopBar.tsx` ve `src/components/LeftFilterPanel.tsx` bileşenleri ~300 satır hedefine uygun alt modüllere (`globePolygonStyles.ts`, `GlobeTelemetryPill.tsx`, `useGlobeClusterWorker.ts`, `SearchCombobox.tsx`, `SourceHealthPopover.tsx`, `CollapsedIconRail.tsx`) bölünmüştür.
- **Git / GitHub durumu:** Çalışma dizini `https://github.com/eminWLP/ChronosEarth.git` (`origin/main`) deposuna bağlıdır ve doğrudan GitHub üzerinden geliştirme yapılmaktadır.

## Son doğrulama

**2026-12-01** tarihinde (**Önleyici Dayanıklılık & Katı Tip/Lint Altyapısı** sonrası):

1. **`npm run verify` — geçti:**
   - `npm run type-check` — geçti (`tsc --noEmit` + `tsc -p tsconfig.test.json --noEmit`).
   - `npm run lint` — geçti (`@typescript-eslint/no-explicit-any: error` dahil sıfır hata).
   - `npm run test` — **35 test dosyasında 145 test geçti** (`tests/resilience-and-guardrails.test.tsx` eklendi; test sayısı tüm akışların garantisi değildir).
   - `npm run build` — geçti (üretim paketi ve boyut bütçesi geçti; `initial entry 347 kB`).
2. **Gerçek tarayıcı doğrulaması durumu (`http://localhost:4173/`):**
   - `1920×1080` soğuk açılış, 0 yerel varlık hatası, 8/8 canlı kaynak sağlığı, `Türkiye` seçiminde normal Dünya dokusu (beyaz küre hatası giderildi), `Natural Earth 10m` 99 tartışmalı alan katmanı, `Olay Akışı` + `İzlenenler`, `Taktik` görünüm, zaman çizelgesi, `Esc` ile yardım penceresi kapanışı ve `1280×720` yerleşimi canlı tarayıcıda doğrulandı.
   - Canlı testte yakalanan 5 yeni kusur (`GlobeCanvas` `z-0 isolate` ile küre rozetlerinin sağ panel üstüne binmesi, `provinceGeoService.ts` Türkiye ADM1 yükleme sırası, `districtGeoService.ts` ADM2 zaman aşımı, tartışmalı alan yüksekliği `0.022`, `SearchCombobox` seçim sonrası arama temizliği ve `1280×720` `pb-3` boşluğu) düzeltildi; bu düzeltmelerin ardından `npm run verify` geçti ancak son düzeltmeler sonrası ikinci canlı tarayıcı turu henüz yapılmadı.
   - Tarayıcı korumalı alanında `setOffline(true)` ve `page.evaluate()` desteklenmediği için çevrimdışı `fromCache` ve gerçek FPS / `performance.memory` ölçümü **yapılamadı**.

## Devir Notu (Handoff)

- **Tam dosya ve konum:** `src/services/urlSanitizer.ts`, `src/services/httpClient.ts`, `src/services/idbCache.ts`, `src/services/provinceGeoService.ts`, `src/services/dataService.ts`, `src/services/providerMappers.ts`, `src/services/initialDataResolver.ts`, `src/services/eventQuery.ts`, `src/services/globeAtmosphere.ts`, `src/components/GlobeCanvas.tsx`, `src/hooks/useWorldIntelData.ts`, `src/hooks/useGlobeSelection.ts`, `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/LeftFilterPanel.tsx`, `src/components/RightIntelPanel.tsx`, `src/components/GlobalFeedPanel.tsx`, `src/components/TimelineBar.tsx`, `src/components/intel/*.tsx`, `scripts/fetch-data.mjs`, `.github/workflows/update-data.yml`, `tests/security-and-fixes.test.ts`.
- **Biten iş:** İnsan gibi uçtan uca canlı tarayıcı testi tamamlandı (`Türkiye` beyaz küre hatasının giderildiği, 8/8 kaynak, 99 tartışmalı alan, `Esc` kısayolu ve `1280×720` düzeni doğrulandı) ve saptanan 5 yeni kusur (`GlobeCanvas` `z-0 isolate`, `provinceGeoService.ts` ADM1 sırası, `districtGeoService.ts` 20 sn zaman aşımı, tartışmalı alan `altitude: 0.022`, `SearchCombobox` seçim sonrası temizlik, `App.tsx` `pb-3`) düzeltildi; `npm run verify` (35/35 dosya, 145/145 test) geçti.
- **Yarım iş:** Son 5 düzeltmenin canlı tarayıcıda yeniden doğrulanması, çevrimdışı `fromCache` ve gerçek FPS/bellek ölçümü, araştırmacı izleme listesi dışa aktarma şablonları ile `GlobeCanvas.tsx` (~608 satır) modülerleştirmesi kaldı.
- **Son çalışan komut ve çıktısı:** `npm run verify` → tüm 4 doğrulama adımı geçti (35 test dosyası, 145 test, `initial entry 347 kB`).
- **Sonraki ajanın okuyacağı minimum dosyalar:** `PROJECT_STATE.md`, `ROADMAP.md`, `src/components/GlobeCanvas.tsx`.
- **Bir sonraki somut adım:** Türkiye seçimi ve `1280×720` alt çubuk düzeltmelerini gerçek tarayıcıda yeniden doğrula; ardından çevrimdışı `fromCache` + FPS/bellek ölçümünü veya araştırmacı izleme listesi dışa aktarma şablonlarını tamamla.

## Sıradaki en değerli işler

1. Düzeltme sonrası `npm run preview` üzerinde Türkiye seçimi (`provinceGeoService.ts` CW sarımı) ve `1280×720` alt çubuk görünümünü gerçek tarayıcıda yeniden doğrula; çevrimdışı `fromCache` ve FPS/bellek ölçümünü tamamla.
2. `src/components/GlobeCanvas.tsx` (528 satır) ve `src/App.tsx` (475 satır) dosyalarını ~300 satırlık tek sorumluluklu modüllere böl.
3. Araştırmacı izleme listesi dışa aktarma şablonlarını (Markdown/CSV/JSON) geliştir.
