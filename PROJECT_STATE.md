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

**2026-12-01** tarihinde (`npm run preview` canlı tarayıcı denetimi ve 3 kusur onarımı sonrası):

1. **`npm run verify` — geçti:**
   - `npm run type-check` — geçti (`tsc --noEmit` + `tsc -p tsconfig.test.json --noEmit`).
   - `npm run lint` — geçti.
   - `npm run test` — **33 test dosyasında 138 test geçti** (`tests/province-winding.test.ts` eklendi; test sayısı tüm akışların garantisi değildir).
   - `npm run build` — geçti (üretim paketi ve boyut bütçesi geçti; `initial entry 333 kB`).
2. **Gerçek tarayıcı doğrulaması durumu (`http://localhost:4173/`):**
   - `1920×1080` soğuk açılış, 0 konsol/sayfa hatası, tüm yerel varlıklar HTTP 200, 8/8 canlı kaynak sağlığı ve `Wikimedia Güncel Olaylar` `P-03` pimsiz davranışı doğrulandı.
   - Denetimde bulunan 3 kusur (`provinceGeoService.ts` ters CW/CCW poligon sarımı, arama girişi odaklıyken `Esc` ile yardım modalının kapanmaması, `1280×720` alt zaman çubuğu ile telemetri kapsülü çakışması) düzeltildi; ancak düzeltme sonrası canlı yeniden doğrulama `browser` alt ajanında `429` kota hatası nedeniyle tamamlanamadı.
   - Tarayıcı korumalı alanında `setOffline(true)` ve `page.evaluate()` desteklenmediği için çevrimdışı `fromCache` ve gerçek FPS / `performance.memory` ölçümü **yapılamadı**.

## Devir Notu (Handoff)

- **Tam dosya ve konum:** `src/services/urlSanitizer.ts`, `src/services/httpClient.ts`, `src/services/idbCache.ts`, `src/services/provinceGeoService.ts`, `src/services/dataService.ts`, `src/services/providerMappers.ts`, `src/services/initialDataResolver.ts`, `src/services/eventQuery.ts`, `src/services/globeAtmosphere.ts`, `src/components/GlobeCanvas.tsx`, `src/hooks/useWorldIntelData.ts`, `src/hooks/useGlobeSelection.ts`, `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/LeftFilterPanel.tsx`, `src/components/RightIntelPanel.tsx`, `src/components/GlobalFeedPanel.tsx`, `src/components/TimelineBar.tsx`, `src/components/intel/*.tsx`, `scripts/fetch-data.mjs`, `.github/workflows/update-data.yml`, `tests/security-and-fixes.test.ts`.
- **Biten iş:** `npm run preview` üzerinde canlı masaüstü tarayıcı denetimi yapıldı (0 konsol hatası, 8/8 kaynak ve Wikimedia `P-03` doğrulandı) ve saptanan 3 kusur (`provinceGeoService.ts` küresel CW poligon sarımı + `prov-geo-v6-` önbelleği, `App.tsx` `Esc` önceliği, `GlobeTelemetryPill.tsx` `1280×720` yerleşimi) `tests/province-winding.test.ts` ile birlikte düzeltildi; `npm run verify` (33/33 dosya, 138/138 test) geçti.
- **Yarım iş:** Düzeltme sonrası canlı tarayıcı yeniden kontrolü (429 kota hatası), çevrimdışı `fromCache` ve gerçek FPS/bellek ölçümü ile `GlobeCanvas.tsx` (528 satır) / `App.tsx` (475 satır) ~300 satır modülerleştirmesi kaldı.
- **Son çalışan komut ve çıktısı:** `npm run verify` → tüm 4 doğrulama adımı geçti (33 test dosyası, 138 test, `initial entry 333 kB`).
- **Sonraki ajanın okuyacağı minimum dosyalar:** `PROJECT_STATE.md`, `ROADMAP.md`, `src/components/GlobeCanvas.tsx`.
- **Bir sonraki somut adım:** Türkiye seçimi ve `1280×720` alt çubuk düzeltmelerini gerçek tarayıcıda yeniden doğrula; ardından çevrimdışı `fromCache` + FPS/bellek ölçümünü veya araştırmacı izleme listesi dışa aktarma şablonlarını tamamla.

## Sıradaki en değerli işler

1. Düzeltme sonrası `npm run preview` üzerinde Türkiye seçimi (`provinceGeoService.ts` CW sarımı) ve `1280×720` alt çubuk görünümünü gerçek tarayıcıda yeniden doğrula; çevrimdışı `fromCache` ve FPS/bellek ölçümünü tamamla.
2. `src/components/GlobeCanvas.tsx` (528 satır) ve `src/App.tsx` (475 satır) dosyalarını ~300 satırlık tek sorumluluklu modüllere böl.
3. Araştırmacı izleme listesi dışa aktarma şablonlarını (Markdown/CSV/JSON) geliştir.
