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

