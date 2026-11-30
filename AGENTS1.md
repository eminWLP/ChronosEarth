\# ChronosEarth — AI Ajan Çalışma Protokolü



Bu belge, bu depoda çalışan tüm yapay zekâ ajanları için bağlayıcı kuralları tanımlar. Proje tamamen AI eliyle, sıfır manuel kod yazımıyla ve çoklu ücretsiz hesapların sırayla kullanılmasıyla yürütülür. Bu gerçek, aşağıdaki tüm kuralların temelidir.



\## 1. Temel İlkeler



1\. \*\*Varsayılan dil yoktur.\*\* Her iş parçası için önce "hangi dil?" sorusu sorulur; dil seçimi Bölüm 2'deki karar matrisine göre yapılır.

2\. \*\*Tek doğrulama kapısı:\*\* `npm run verify`. Başka bir komut adı kullanılmaz; `cargo` ve `wasm-pack` çağrıları bu betiğin içine gömülüdür. Ajan doğrudan `cargo` çalıştırmaz.

3\. \*\*Oturum, iş bittiğinde değil, devredilebilir olduğunda kapanır.\*\* Bölüm 3'teki handoff protokolü tamamlanmadan oturum kapatılamaz.

4\. \*\*Belge okuma minimumdur.\*\* Bölüm 4'teki "minimum okuma listesi"ne uyulur; gereksiz belge okumak token israfıdır.

5\. \*\*Çelişki sessizce çözülmez.\*\* Bölüm 5'teki öncelik sırasına göre hareket edilir; çelişki `PROJECT\_STATE.md`'ye yazılır.



\## 2. Dil Seçim Karar Matrisi (Zorunlu)



Kod yazmadan önce ajan aşağıdaki soruları yanıtlar ve yanıtı kısa bir not olarak (commit mesajı veya PR açıklaması) kaydeder:



| Soru | Evet ise | Hayır ise |

|---|---|---|

| Değişiklik \*\*tarayıcı DOM'una, React bileşenlerine, Globe.gl/Three.js'e veya kullanıcı etkileşimine\*\* mi dokunuyor? | \*\*TypeScript\*\* | Sonraki soruya geç |

| Değişiklik \*\*ağ isteği, IndexedDB, `fetch`, `visibilitychange` veya tarayıcı API'leri\*\* mi içeriyor? | \*\*TypeScript\*\* | Sonraki soruya geç |

| Kod, \*\*yalnızca veri alıp veri döndüren saf bir fonksiyon\*\* mu (JSON → olay, filtreleme, sıralama, koordinat doğrulama, kümeleme)? | \*\*Rust/WASM adayı\*\* — mevcut sınır varsa oraya ekle; yoksa yeni sınır açma gerekçesini `DECISIONS.md`'ye yaz | Sonraki soruya geç |

| Değişiklik \*\*yalnızca belge, yapılandırma veya betik\*\* mi (`.md`, `package.json`, `scripts/`, CI)? | \*\*Uygun dil\*\* (Markdown, JSON, MJS) | \*\*Dur ve sor\*\*: "Bu değişiklik mevcut mimariye neden sığmıyor?" sorusunu yanıtlamadan kod yazma |



\*\*Yasaklar:\*\*

\- ❌ "Zaten TypeScript kullanıyoruz" diyerek saf hesaplama kodunu TypeScript'e yazmak.

\- ❌ "Rust eklemek karmaşık" diyerek mevcut Rust sınırındaki bir fonksiyonu TypeScript'e taşımak.

\- ❌ Aynı işlevi hem TypeScript hem Rust ile \*\*çift uygulamak\*\*.

\- ❌ Yeni bir dil (Go, Python, C++ vb.) eklemek — bu ancak `DECISIONS.md`'de yeni karar ve açık kullanıcı onayı ile mümkündür.



\*\*Mevcut dil sınırları (güncel):\*\*



| Alan | Dil | Dosyalar |

|---|---|---|

| Arayüz, React, 3B küre | \*\*TypeScript\*\* | `src/components/`, `src/App.tsx`, `src/main.tsx` |

| Tarayıcı orkestrasyonu, ağ, önbellek | \*\*TypeScript\*\* | `src/services/dataService.ts`, `initialDataResolver.ts` |

| Biçimlendirme | \*\*TypeScript\*\* | `src/services/formattersTr.ts` |

| Saf veri dönüşümü, filtreleme, kümeleme | \*\*Rust/WASM\*\* (mevcut sınır) | `crates/earth-core/` altındaki ilgili modüller |

| Testler | Dil başına ayrı | `tests/\*.test.ts` (TS), `crates/\*/src/\*.rs` içi `#\[test]` (Rust) |

| Belgeler, yapılandırma | Uygun | `\*.md`, `\*.json`, `scripts/\*.mjs` |



\## 3. Oturum Devri ve Kota Yönetimi (Handoff Protokolü)



Proje ücretsiz hesaplarla (Antigravity + Codex) yürütülür. Kota tükenmesi veya oturum kesilmesi \*\*normal bir durumdur\*\*, istisna değildir. Ajan, iş ortasında durmak zorunda kaldığında aşağıdakileri `PROJECT\_STATE.md` içindeki "Devir Notu" bölümüne yazar:



\### 3.1 Zorunlu Devir Alanları



| Alan | Açıklama |

|---|---|

| \*\*Tam dosya ve konum\*\* | Hangi dosyanın hangi fonksiyonu/bölümü üzerinde çalışıldığı (ör. `src/services/eventQuery.ts` → `filterByTimeWindow` içindeki `start`/`end` hesabı). |

| \*\*Biten iş\*\* | Tamamlanan ve doğrulanan değişiklikler. |

| \*\*Yarım iş\*\* | Başlanmış ama bitmemiş değişiklikler; hangi kararın alındığı, neyin kaldığı. |

| \*\*Son çalışan komut ve çıktısı\*\* | Ör. `npm run verify` → "type-check geçti, lint geçti, test 100/100 geçti, build geçti". Hata varsa tam hata mesajı. |

| \*\*Sonraki ajanın okuyacağı minimum dosyalar\*\* | En fazla 3 dosya. Gereksiz dosya okutmak token israfıdır. |

| \*\*Bir sonraki somut adım\*\* | Tek cümlelik, bağımsız başlatılabilir görev. |



\### 3.2 Oturum Kapatma Kuralı



Oturum ancak şu koşullarda kapatılabilir:

\- Yarım iş yoksa: `verify` yeşil + `PROJECT\_STATE.md` güncel.

\- Yarım iş varsa: Bölüm 3.1'deki tüm alanlar doldurulmuş + sonraki adım açıkça yazılmış.



\*\*Yapılmayan işi tamamlandı göstermek yasaktır.\*\*



\## 4. Doküman Disiplini ve Token Verimliliği



\### 4.1 Minimum Okuma Listesi



Her görevde ajan yalnızca aşağıdaki belgeleri okur; diğerleri \*\*görev gerektirmedikçe açılmaz\*\*:



| Görev türü | Okunacak belgeler |

|---|---|

| Yeni özellik | `SPEC.md` (ilgili bölüm), `DECISIONS.md` (ilgili karar) |

| Veri kaynağı / katman | `ARCHITECTURE.md` (ilgili bölüm), kaynak kod, sağlayıcı dokümanı |

| Hata düzeltme | İlgili kaynak dosya + test + `PROJECT\_STATE.md` (son doğrulama) |

| Sadece durum görme | `PROJECT\_STATE.md` (yeterli) |



`RULES.md` ve `\_legacy\_chronosearth/` \*\*okunmaz\*\*; bunlar yalnızca eski bağlantılar ve arşiv içindir.



\### 4.2 Tekrar Yasağı



Aynı bilgi (ör. GDELT'in koordinatsız olması, NWS'nin ABD ile sınırlı olması, Vite 8 + React 18 yığını) yalnızca \*\*bir\*\* belgede ayrıntılı anlatılır:

\- Ürün ilkesi → `DECISIONS.md`

\- Teknik yapı → `ARCHITECTURE.md`

\- Güncel durum → `PROJECT\_STATE.md`

\- Gelecek işler → `ROADMAP.md`



Diğer belgeler bu bilgiye \*\*atıf yapar\*\*, kopyalamaz.



\## 5. Çelişki Çözümü ve Öncelik Sırası



Belgeler arasında çelişki olduğunda ajan şu sırayı izler:



1\. \*\*`DECISIONS.md`\*\* (ürün ilkeleri ve mimari kararlar) — en yüksek öncelik.

2\. \*\*`SPEC.md`\*\* (ürün davranışı).

3\. \*\*`ARCHITECTURE.md`\*\* (bugünkü teknik yapı).

4\. \*\*`PROJECT\_STATE.md`\*\* (güncel ilerleme ve sıradaki iş).

5\. \*\*`ROADMAP.md`\*\* (değişebilen gelecek işleri).



\*\*Örnek çelişki:\*\* `PROJECT\_STATE.md` "sıradaki 1. iş: EMSC entegrasyonu" derken, `ROADMAP.md` "şimdiki öncelik: veri güvenilirliği testleri" diyorsa, ajan \*\*`ROADMAP.md`'deki önceliği\*\* esas alır (çünkü `PROJECT\_STATE`'in "sıradaki işler" bölümü `ROADMAP`'den türetilmelidir). Çelişkiyi `PROJECT\_STATE.md`'ye "bilinen çelişki" olarak yazar ve kullanıcıya tek bir net soru sorar: "Önce hangisi?"



\## 6. Modülerlik ve Dosya Boyutu Sınırları



AI ajanları büyük dosyalarda bağlamı kaçırabilir. Bu nedenle:



\- \*\*Yeni kod\*\*, mevcut monolitik dosyalara eklenmez; \*\*küçük, tek sorumluluklu modüllere\*\* yazılır.

\- Hedef dosya boyutu: \*\*\~300 satır\*\*. Bu sınırı aşan dosyalar için ajan, görev sonunda "bu dosya bölünmeli" notunu `PROJECT\_STATE.md`'ye yazar.

\- `dataService.ts`, `providerMappers.ts` ve `GlobeCanvas.tsx` gibi büyük dosyalarda değişiklik yapılırken, \*\*yalnızca ilgili fonksiyon\*\* okunur; tüm dosya bağlama yüklenmez.

\- Yeni bir Rust/WASM modülü açılırken `crates/earth-core/src/` altında \*\*tek sorumluluklu\*\* `.rs` dosyaları kullanılır.



\## 7. Test Kapsamı ve Doğrulanmamış Varsayımlar



\- "100 test geçti" ifadesi \*\*kapsam garantisi değildir\*\*. Ajan, `PROJECT\_STATE.md`'ye test sayısını yazarken hangi kritik senaryoların \*\*test edilmediğini\*\* de not eder (ör. gerçek tarayıcı UI akışı, gerçek donanım FPS ölçümü).

\- Gerçek tarayıcı doğrulaması yapılmadıysa, `PROJECT\_STATE.md`'de "gerçek tarayıcı doğrulaması yapılmadı" satırı korunur.

\- Performans iddiaları (FPS, bellek) yalnızca \*\*ölçülmüşse\*\* yazılır; ölçülmemişse "ölçülmedi" yazılır.

\- Her yeni sağlayıcı için başarı, boş yanıt, bozuk yanıt, ağ hatası, TTL ve önbellek koruma testleri \*\*zorunludur\*\*; eksikse görev tamamlanmış sayılmaz.



\## 8. Görev Başlamadan Önce Zorunlu Onay



Her görevde ajan, ilk kod değişikliğinden önce şu bilgileri kısa bir mesajla bildirir:



1\. \*\*Görev özeti\*\* (tek cümle).

2\. \*\*Etkilenecek dosyalar\*\* (tam yollar).

3\. \*\*Seçilen dil(ler)\*\* ve karar matrisindeki hangi satıra dayandığı.

4\. \*\*Okunacak minimum belgeler\*\* (Bölüm 4.1'e göre).

5\. \*\*Kapsam dışı bırakılanlar\*\* (varsa).



Bu onay olmadan kod yazılmaz. Kullanıcı "devam et" demeden hiçbir dosya değiştirilmez.

## 1. Mevcut Durum Özeti

- İyi tanımlanmış bir **Vite 8 + React 18 + TypeScript SPA** mimarisi mevcut: veri akışı, harita bileşenleri, filtreler, önbellek ve kümeleme ayrıştırılmış durumda.
- GDELT, USGS, EONET, GDACS ve NWS için canlı akış desteği; kaynak sağlık durumu, TTL politikaları ve IndexedDB önbelleği bulunuyor.
- Kümeleme 500 olay eşikten sonra Web Worker'a taşınıyor; globe yüklemesi lazy/suspense ile erteleniyor ve yedek globe placeholder'ı mevcut.
- Ülke, il/provence, stratejik boğaz, zaman filtresi, yoğunluk ve gece ışıkları gibi kapsamlı masaüstü görselleştirme kabiliyetleri uygulamada.
- Veri doğruluğu konularında güçlü kısıtlar var: koordinatsız haberler için yapay pin yok, NWS ABD ile sınırlı ve NWS/GDACS konumları yaklaşık olarak açıkça belirtiliyor.
- `npm run verify` tek noktadan type-check, lint, test, build ve bundle bütçesi kontrollerini yürütüyor; proje durumu hâlihazırda 23 test dosyasından 100 test geçtiğini bildiriyor.
- README ile uygulama arasında ciddi bir sorun var: README'nin başında `<<<<<<< HEAD`/`=======`/`>>>>>>>` merge çakışma işaretleri bulunuyor.

## 2. Geliştirme Fırsatları (Önceliklendirilized)

1. **README'deki merge çakışmasını temizle ve tek sürüm oluştur**
   - **Kategori:** Kod Kalitesi
   - **ÖnceliK:** Yüksek
   - **Gerekçe:** README'nin ilk bölümünde Git çatışma işaretleri bulunuyor. Bu, kurulum ve proje kabiliyetleriyle ilgili belirsizlik yaratıyor ve ilk izlenimi olumsuz etkiliyor.
   - **İlgili Dosya/Dizin:** `README.md`, `README` ve `AGENTS.md` içindeki belge doğrulama adımları

2. **Kaynak sağlık modelini olay zamanı ile kontrol zamanından ayrıştır**
   - **Kategori:** Veri Doğruluğu/Güvenilirliği
   - **Öncelik:** Yüksek
   - **Gerekçe:** Projenin en kritik kullanıcı sorularından biri “veri ne zaman geldi ve ne zaman güncellendi?” sorusu. Roadmap bunu da özellikle ister; UI'da son kontrol, olay zamanı, kapsama sınırı ve hatalar ayrı alanlar olarak gösterilmeli.
   - **İlgili Dosya/Dizin:** `src/services/dataService.ts`, `src/types/intel.ts`, `src/components/TopBar.tsx`

3. **Bozuk, boş, gecikmiş ve kısmi sağlayıcı yanıtlarını tek veri sözleşmesiyle test et**
   - **Kategori:** Veri Doğruluğu/Güvenilirliği
   - **Öncelik:** Yüksek
   - **Gerekçe:** TTL doğru olsa bile boş yanıtın önbelleği temizlemesi veya bozuk JSON’ın eski veriyi silmesi gibi farklar kaynak sağlar. Tüm mapper'lar için hata matrisi test edilmeli.
   - **İlgili Dosya/Dizin:** `src/services/providerMappers.ts`, `src/services/sourceCachePolicy.ts`, `tests/live-refresh.test.ts`, `tests/provider-mappers.test.ts`

4. **Canlı akış ile başlangıç paketi kapsamını makine tarafından karşılaştırılabilir hale getir**
   - **Kategori:** Veri Doğruluğu/Güvenilirliği
   - **Öncelik:** Yüksek
   - **Gerekçe:** Şu anda canlı akış ve `fetch-data.mjs` kaynak kapsamları birbirinden farklı. Uygulamanın ne zaman başlangıç verisini, ne zaman canlı veriyi kullandığı kullanıcıya açık olmalı.
   - **İlgili Dosya/Dizin:** `scripts/fetch-data.mjs`, `src/services/dataService.ts`, `src/services/initialDataResolver.ts`, `ARCHITECTURE.md`

5. **Gerçek masaüstü cihazlarda performans bütçesi oluştur**
   - **Kategori:** Performans
   - **Öncelik:** Yüksek
   - **Gerekçe:** Globe paketinin yaklaşık 1,39 MB ham olduğu biliniyor ancak GPU, FPS, bellek ve ilk açılış için gerçek eşikler henüz yok. Uygulama masaüstü odaklı olduğu için ölçüm tarafı kritiktir.
   - **İlgili Dosya/Dizin:** `scripts/benchmark-globe-clustering.mjs`, `scripts/check-bundle-budget.mjs`, `src/components/GlobeCanvas.tsx`

6. **`App.tsx` durum yönetimini alanlara böl**
   - **Kategori:** Kod Kalitesi
   - **Öncelik:** Orta
   - **Gerekçe:** `App.tsx` yaklaşık 670 satırla veri yükleme, seçimler, zaman filtresi, canlı yenileme, klavye kısayolları ve sayfa düzenini tek bileşende taşıyor. Custom hook veya konteks/feature store sınırları bileşen etkileşimlerini daha güvenli hale getirir.
   - **İlgili Dosya/Dizin:** `src/App.tsx`, `src/components/`, `src/services/`

7. **Büyük küre bileşenini Dünya, işaretler ve katmanlara daha ince modüllere ayır**
   - **Kategori:** Kod Kalitesi
   - **Öncelik:** Orta
   - **Gerekçe:** `GlobeCanvas.tsx` 45 KB seviyesinde ve farklı katmanları tek yerde topluyor. İnceleme, test ve görselleştirme değişikliklerinde regresyon riski azaltılabilir.
   - **İlgili Dosya/Dizin:** `src/components/GlobeCanvas.tsx`, `src/services/globe*.ts`, `src/workers/globeCluster.worker.ts`

8. **EMSC SeismicPortal akışını test edilmiş ikincil sismik sağlayıcı olarak ekle**
   - **Kategori:** Yeni Özellik
   - **Öncelik:** Orta
   - **Gerekçe:** ROADMAP'taki en somut yeni veri kaynağı. USGS dışında ikinci küresel deprem kaynağı doğrulanabilirlik ve erişilebilirlik zenginleştirir.
   - **İlgili Dosya/Dizin:** `src/services/providerMappers.ts`, `src/services/dataService.ts`, `scripts/fetch-data.mjs`, `ROADMAP.md`

9. **SourceScore/sağlayıcı güven gösterimini ölçülebilir kurallara bağla**
   - **Kategori:** Veri Doğruluğu/Güvenilirliği
   - **Öncelik:** Orta
   - **Gerekçe:** Kullanıcıların kaynak güvenini anlaması için puanlamanın nasıl üretildiği, hangi alanlardan türetildiği ve resmi/yerel farklılıkların nasıl işlendiği görünür olmalı.
   - **İlgili Dosya/Dizin:** `src/types/intel.ts`, `src/services/providerMappers.ts`, `src/components/RightIntelPanel.tsx`, `SPEC.md`

10. **Küresel olay ayrıntılarına bağımsız doğrulama linki veya doğrulama durumunu ekle**
   - **Kategori:** Kullanıcı Deneyimi
   - **Öncelik:** Orta
   - **Gerekçe:** Kullanıcı uygulama içinden kaynağa, rapora veya resmi kayıt sayfasına ulaşmalı. Bu özellikle GDELT, GDACS ve NWS için veri bağlamını artırır.
   - **İlgili Dosya/Dizin:** `src/components/RightIntelPanel.tsx`, `src/components/GlobalFeedPanel.tsx`, `src/types/intel.ts`

11. **Offline senaryoları için kullanıcıya retry ve önbellek yaşını açıkça sun**
   - **Kategori:** Kullanıcı Deneyimi
   - **Öncelik:** Orta
   - **Gerekçe:** Çevrimdışı önbellek var ancak kullanıcı ne kadar eski veriye baktığını kolayca anlayabilmeli ve yeniden deneme aksiyonunu görebilmeli.
   - **İlgili Dosya/Dizin:** `src/App.tsx`, `src/components/TopBar.tsx`, `src/services/initialDataResolver.ts`

12. **Erişilebilirlik denetimini kapsamlılaştır**
   - **Kategori:** Kullanıcı Deneyimi
   - **Öncelik:** Düşük
   - **Gerekçe:** Masaüstü odaklı olsa da filtreler, kaynak paneli, modallar ve globe seçimleri klavye odak sırası, isimler ve görünür odak durumlarıyla kullanılabilir olmalı.
   - **İlgili Dosya/Dizin:** `src/components/`, `tests/`, `src/index.css`

## 3. Riskler ve Dikkat Edilmesi Gerekenler

- **Kaynakların kullanım koşullarını ve CORS/erişim sınırlarını varsaymak:** Yeni sağlayıcı eklemeden lisans, atıf, kota, güncelleme anlamı ve tarayıcı erişimini resmi belgelerden doğrulamak gerekiyor.
- **Yaklaşık veya temsilî konumları kesin olay koordinatı gibi göstermek:** Özellikle NWS poligon merkezi ve GDACS temsil noktası için UI'da “kesin konum” algısı oluşmamalı.
- **GDELT haberlerini doğrulanmış olayla karıştırmak:** GDELT koordinatsız veya ikinci el haber akışı olarak kalmalı; başlıkta geçen ülke veya klasör eşlemesi doğrudan olay konumu olmamalı.
- **Performans optimizasyonunu ölçümden koparmak:** Küre kütüphanesi, ekran boyutu, WebGL/WebGPU desteği ve cihaz kapasitesi nedeniyle agresif görsel erteleme veya üç boyutlu parçaların kaldırılması kullanıcı deneyimini bozulabilir.
- **Belge ve uygulama gerçeklerini birbirinden koparmak:** `ROADMAP.md`, `PROJECT_STATE.md`, `ARCHITECTURE.md` ve `DECISIONS.md` değişiklikten sonra güncel tutulmalı; uygulanan özellik yol haritasında tekrar edilmemeli.

## 4. Önerilen Sonraki Adım

**Tek öneri:** **Kaynak sağlık modelini ve canlı akış hata/boşluk testlerini birlikte tamamlamak.**

Bunun nedeni, ChronosEarth'in temel değerinin 3B görselleştirme değil, kamu verisini **kaynak sınırlarıyla birlikte güvenilir biçimde sunmak** olması. Mevcut uygulama kaynak durumunu göstermeye başlamış olsa da her sağlayıcı için olay zamanı, son başarı, boş yanıt, bozuk yanıt, TTL dışı önbellek ve kısmi hata davranışlarının tek tutarlı sözleşmede bulunması, veri güvenini en yüksek etkiyle artırır. Bu adım ayrıca EMSC ekleme ve performans ölçümleri için daha güvenli bir temel oluşturur.
