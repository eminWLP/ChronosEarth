# ChronosEarth — güncel proje durumu

> Bu belge anlık fotoğraftır; güncellendikçe yenilenir. Gelecek işlerin tamamı `ROADMAP.md`, ürün ilkeleri `DECISIONS.md` içindedir.

## Bugün

- Çalışan ürün masaüstü PC tarayıcısı için hazırlanmış Vite 8 + React 18 + TypeScript SPA'dır (`README.md` içindeki merge çakışması temizlenmiştir).
- `src/App.tsx` içindeki veri orkestrasyonu ve seçim durumları `src/hooks/useWorldIntelData.ts` ve `src/hooks/useGlobeSelection.ts` modüllerine ayrıştırılmıştır.
- `src/components/RightIntelPanel.tsx` bileşeni `src/components/intel/` altındaki tek sorumluluklu bileşenlere (`CategoryBadge.tsx`, `EventDetailView.tsx`, `GeoEntityDetailView.tsx`, `CountryProfileTab.tsx`, `CountryListsTabs.tsx`) bölünmüştür.
- `src/components/GlobeCanvas.tsx` içindeki HTML rozet/tooltip üretimi `src/services/globeMarkerHtml.ts`, yıldız/gece/atmosfer Three.js katmanları `src/services/globeAtmosphere.ts` modüllerine ayrılmıştır (`GlobeCanvas.tsx` ~656 satıra indirilmiştir).
- Canlı tarayıcı akışları **GDELT haberleri**, **USGS depremleri**, **EMSC SeismicPortal depremleri (CC BY 4.0)**, **NASA EONET doğal olayları**, **GDACS afet uyarıları** ve **ABD NWS hava uyarıları**dır.
- `src/services/dataService.ts` içindeki HTTP istemcisi `src/services/httpClient.ts`, IndexedDB önbelleği `src/services/idbCache.ts`, il/bölge GeoJSON yükleyicisi `src/services/provinceGeoService.ts` ve URL sanitizasyonu `src/services/urlSanitizer.ts` modüllerine ayrıştırılmıştır (`dataService.ts` ~405 satıra indirilmiştir).
- Güvenlik, WebGL/React yaşam döngüsü, antimeridyen/konum dürüstlüğü, IndexedDB dayanıklılığı, dar masaüstü yerleşimi, erişilebilirlik (ARIA `tablist`, `aria-pressed`, `aria-label`, kontrast) ve `scripts/fetch-data.mjs` GDELT ID çakışması kusurları giderilmiştir.
- `src/components/GlobeCanvas.tsx`, `src/components/TopBar.tsx` ve `src/components/LeftFilterPanel.tsx` bileşenleri ~300 satır hedefine uygun alt modüllere (`globePolygonStyles.ts`, `GlobeTelemetryPill.tsx`, `useGlobeClusterWorker.ts`, `SearchCombobox.tsx`, `SourceHealthPopover.tsx`, `CollapsedIconRail.tsx`) bölünmüştür.
- **Risk notu:** Çalışma dizini yerel bir `.git` deposu değildir; geri alma dosya kopyasıyla yapılır (`git init` kararı proje sahibinindir; proje sahibi kodu harici olarak GitHub'a yüklemiştir).

## Son doğrulama

**2026-12-01** tarihinde (kapsamlı kusur giderme ve `dataService.ts` modülerleştirme sonrası):

1. **`npm run verify` — geçti:**
   - `npm run type-check` — geçti (`tsc --noEmit` + `tsc -p tsconfig.test.json --noEmit`).
   - `npm run lint` — geçti.
   - `npm run test` — **31 test dosyasında 134 test geçti** (yeni `tests/preferences-and-help.test.tsx` eklendi; test sayısı tüm akışların garantisi değildir).
   - `npm run build` — geçti (üretim paketi ve boyut bütçesi geçti).
2. **Gerçek tarayıcı doğrulaması durumu:**
   - Bu oturumda `browser` alt ajanında `RESOURCE_EXHAUSTED (429)` kota hatası oluştuğu için `npm run preview` üzerinde canlı tarayıcı kontrolü **tamamlanamadı** (yenilenmesi gerekir).

## Devir Notu (Handoff)

- **Tam dosya ve konum:** `src/services/urlSanitizer.ts`, `src/services/httpClient.ts`, `src/services/idbCache.ts`, `src/services/provinceGeoService.ts`, `src/services/dataService.ts`, `src/services/providerMappers.ts`, `src/services/initialDataResolver.ts`, `src/services/eventQuery.ts`, `src/services/globeAtmosphere.ts`, `src/components/GlobeCanvas.tsx`, `src/hooks/useWorldIntelData.ts`, `src/hooks/useGlobeSelection.ts`, `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/LeftFilterPanel.tsx`, `src/components/RightIntelPanel.tsx`, `src/components/GlobalFeedPanel.tsx`, `src/components/TimelineBar.tsx`, `src/components/intel/*.tsx`, `scripts/fetch-data.mjs`, `.github/workflows/update-data.yml`, `tests/security-and-fixes.test.ts`.
- **Biten iş:** Oturumlar arası tercih kalıcılığı (`preferencesService.ts`) ve `?` Klavye Kısayolları & P-03 Metodoloji Rehberi (`ShortcutsHelpModal.tsx`) tamamlandı; `npm run verify` (31/31 dosya, 134/134 test) geçti.
- **Yarım iş:** Canlı masaüstü tarayıcı (`npm run preview`) görsel/konsol doğrulaması (kota 429 nedeniyle yapılamadı) ve `providerMappers.ts` / `GlobeCanvas.tsx` / `TopBar.tsx` ~300 satır modülerleştirmesi kaldı.
- **Son çalışan komut ve çıktısı:** `npm run verify` → tüm 4 doğrulama adımı geçti (27 test dosyası, 118 test).
- **Sonraki ajanın okuyacağı minimum dosyalar:** `PROJECT_STATE.md`, `ROADMAP.md`, `src/services/providerMappers.ts`.
- **Bir sonraki somut adım:** `npm run preview` üzerinde canlı tarayıcı kontrolünü yap ve `providerMappers.ts` (~660 satır) dosyasını sağlayıcı bazlı alt modüllere böl.

## Sıradaki en değerli işler

1. `npm run preview` üzerinde canlı tarayıcı kontrolünü yap (konsol hatası olmadığını, dar masaüstünde panel kırpılmadığını ve çevrimdışı `fromCache` uyarısını görsel doğrula).
2. `src/services/providerMappers.ts` (~660 satır) ve `src/components/GlobeCanvas.tsx` (~665 satır) dosyalarını ~300 satırlık tek sorumluluklu modüllere böl.
3. Farklı donanımlı masaüstü bilgisayarlarda FPS/bellek ölçümü toplayarak performans bütçesi eşiklerini netleştir.
