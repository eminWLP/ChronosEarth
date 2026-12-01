# ChronosEarth

ChronosEarth, ücretsiz ve anahtarsız kamu veri akışlarını 3B dünya küresinde bir araya getiren sivil durumsal farkındalık uygulamasıdır. Kamu kaynaklarının kapsamı ve güncellenme hızı değişir; uygulama dünyadaki her olayı eksiksiz veya anlık göstermeyi garanti etmez.

Bu proje Antigravity ve Codex ile birlikte geliştirilir. Proje sahibi teknik ayrıntıları bilmek zorunda değildir: hedefi normal dille anlatır, ajanlar kodu, testleri ve ilgili belgeleri düzenleyip sonucu açıklar. İki aracı da aynı `AGENTS.md` yönergesi yönlendirir.

Uygulama masaüstü PC, fare ve klavye kullanımı için tasarlanır. Ücretsiz kamu verisi ve yerel coğrafi referanslar gösterir; kaynak veya güncellik bilgisi olmayan askeri kontrol/cephe iddiaları sunmaz.

## Başlangıç

```bash
npm install
npm run dev
```

Üretim derlemesi için `npm run build`, testler için `npm run test`, statik denetim için `npm run lint`, derlenmiş uygulamayı yerelde görmek için `npm run preview` kullanın. Proje Vite 8, `@vitejs/plugin-react` 6, React 18, TypeScript ve Globe.gl/Three.js kullanır. Node.js 20.19+ veya 22.12+ gerekir.

Kümeleme performansını mevcut makinede eski doğrusal aramayla karşılaştırmak için `npm run benchmark:globe` komutunu çalıştırın.

## Mevcut kabiliyetler

- Ülke sınırları, ülke/il seçimi, stratejik bölgeler ve boğazlar.
- GDELT haberleri, USGS depremleri, EMSC SeismicPortal depremleri (CC BY 4.0, Avrupa–Akdeniz odaklı), NASA EONET açık afetleri, GDACS küresel afet uyarıları ve ABD Ulusal Hava Servisi (NWS) aktif hava uyarıları; başlangıçta yerel veri paketi, çevrimdışı kullanım için IndexedDB önbelleği.
- Pimsiz haber ve uyarılar için `Küresel Olay Akışı` çekmecesi (`A` kısayolu) ve panoya özet/koordinat kopyalama desteği.
- Görünür sekmede başlangıç kontrolü ve dakikalık TTL taraması; yalnızca süresi dolan ücretsiz kaynaklar yenilenir, kullanıcı elle kontrolü de başlatabilir.
- Kategori, şiddet, kaynak puanı ve zaman filtresi; koordinatsız haberlerde yapay harita pini oluşturulmaz.
- Olay pinleri uzak görünümde sayılı kümelere dönüşür; kümeyi seçip yakınlaştırınca kayıtlar tek tek görünür, olay listesi aynı kalır.
- 500 olaydan itibaren küme hesaplama Web Worker üzerinde yürütülür; araya giren eski yanıtlar göz ardı edilir.
- Üretim derlemesi başlangıç uygulamasıyla küre/WebGPU parçalarını ayrı, ertelemeli tutar ve JavaScript boyut/ön yükleme sınırlarını denetler; Three.js/WebGPU kodu ilk uygulama açılışında indirilmez.
- Uydu görünümündeki gece ışıkları güneşin gerçek alt noktasına göre her dakika güncellenir; alacakaranlık sınırı yumuşaktır.
- Harita kümelerinin boyutu kayıt hacmini, görünür kaynak etiketi de birden fazla sağlayıcıyı anlatır.
- Ülke odaklı dinamik il poligonları.
- Küre ilk açılışta son 24 saati gösterir; kullanıcı zaman çizelgesinden 3 veya 7 güne genişletebilir.

## Veri notları

GDELT haberleri olay koordinatı içermez. Başlıkta ülke adı geçse bile bu, haberin olay yerini kanıtlamaz; ülke profiline olay olarak bağlanmaz ve küre pini konmaz. GDELT `sourcecountry` yayıncının ülkesidir. USGS, EMSC ve EONET koordinatları ilgili sağlayıcıların olay koordinatlarıdır. EMSC SeismicPortal (`CC BY 4.0`) Avrupa–Akdeniz sismik kapsamını güçlendirir; USGS ile aynı depremi (`180 sn`, `50 km`, `0.5 mag`) bildirdiğinde çift pin oluşmaması için USGS kaydı korunur ve `EMSC-CSEM SeismicPortal (CC BY 4.0)` atfı arayüzde gösterilir. Kaynak puanı yayıncı/sağlayıcı düzeyinde kaba bir göstergedir; haber içeriğinin doğruluğu anlamına gelmez. Ağ yokken sahte “canlı olay” üretmek yerine boş/yedek veri gösterilir.

NWS uyarıları ABD ile sınırlıdır. Poligon merkezinin küredeki yeri yaklaşık uyarı alanını gösterir; olayın doğrulanmış konumu değildir. Geometrisi olmayan uyarılar listede görünür, ancak kürede pin almaz.

GDACS açık GeoJSON akışı çoklu afet türlerinde en fazla 100 güncel kaydı döndürür. Konum, kaynak temsil noktasıdır; alarm düzeyi olayın bağımsız teyidi değildir. Olay ayrıntısında GDACS kaynak adı ve rapor bağlantısı korunur.

Ülke ve lider kartlarında doğruluk yüzdesi uydurulmaz. Portreler yalnızca mevcut veri kümesi lider kaydıyla gösterilir; ISO/Wikidata değerleri doğruluk puanı değil tanımlayıcıdır.

Ülke bölge kartları statik coğrafi bağlam sunar; askeri kontrol veya güvenlik durumu iddia etmez. Canlı bölge olay sayısı, yalnızca konumu olan sağlayıcı kayıtlarının bölge merkezine 280 km yakınlığıyla hesaplanır.

`npm run fetch-data` yalnızca yerel başlangıç paketlerini üretmek için kullanılan isteğe bağlı bir araçtır. GitHub Actions veri güncellemesi elle başlatılır; uygulamanın canlı tarayıcı akışları bu iş akışına bağlı değildir ve GitHub ücretsiz kullanım kotası/koşulları geçerlidir.

## Belgeler

- [Uzun ömürlü ürün ve mimari kararları](DECISIONS.md)
- [Antigravity ve Codex geliştirme rehberi](AI_DEVELOPMENT.md)
- [Mühendislik ilkeleri](.specify/memory/constitution.md)
- [Mimari](ARCHITECTURE.md)
- [Yol haritası](ROADMAP.md)
- [Proje durumu](PROJECT_STATE.md)
- [Sistem tanımı](SPEC.md)
- [Ajan yönergeleri](AGENTS.md)
