<div align="center">

# 🌍 ChronosEarth

### Açık kaynak verilerle küresel durumsal farkındalık

Ücretsiz ve anahtarsız kamu kaynaklarından gelen olayları etkileşimli bir 3B dünya üzerinde keşfedin. Kaynağın kapsamını, güncelliğini ve konum belirsizliğini görün; verinin söylemediğini varsaymayın.

[Özellikler](#-öne-çıkanlar) · [Başlangıç](#-hızlı-başlangıç) · [Veri kaynakları](#-veri-kaynakları) · [Belgeler](#-proje-belgeleri)

</div>

---

## ✨ Öne çıkanlar

- **Etkileşimli 3B dünya:** Ülke ve idari sınırları, olay işaretlerini, yoğunluk katmanını ve stratejik coğrafi referansları inceleyin.
- **Canlı kamu akışları:** Depremler, doğal olaylar, afet ve hava uyarıları, uzay havası ve güncel haber akışları.
- **Araştırma araçları:** Kategori, önem, kaynak ve zaman filtreleri; arama, olay akışı ve kişisel izleme listesi.
- **Anlaşılır kaynak durumu:** Kaynak sağlığı, son başarılı kontrol zamanı, güncelleme aralığı ve veri kapsamı arayüzde gösterilir.
- **Masaüstü odaklı:** Fare ve klavye ile kullanım için tasarlanmıştır; klavye kısayolları ve yakınlaştırma kontrolleri bulunur.
- **Ücretsiz ve anahtarsız:** Uygulamanın temel kullanımı ücretli API, API anahtarı veya zorunlu sunucu gerektirmez.

## 🚀 Hızlı başlangıç

### Gereksinimler

Node.js **20.19+** veya **22.12+** ve npm gerekir.

### Kurulum

```bash
git clone https://github.com/eminWLP/ChronosEarth.git
cd ChronosEarth
npm install
npm run dev
```

Vite geliştirme sunucusunun gösterdiği yerel adresi tarayıcıda açın.

## 🛰️ Veri kaynakları

Uygulama tarayıcıdan açık kaynaklara bağlanır. Sağlayıcı erişimi; ağ, CORS, kota ve hizmet durumuna göre değişebilir.

| Kaynak | Kapsam |
| --- | --- |
| [USGS](https://earthquake.usgs.gov/) | Küresel M2.5+ deprem akışı |
| [EMSC SeismicPortal](https://www.seismicportal.eu/) | Avrupa–Akdeniz ağırlıklı deprem akışı · CC BY 4.0 |
| [NASA EONET](https://eonet.gsfc.nasa.gov/) | Açık doğal olaylar |
| [GDACS](https://www.gdacs.org/) | Küresel afet uyarıları |
| [ABD NWS](https://www.weather.gov/documentation/services-web-api) | ABD resmî hava uyarıları |
| [NOAA SWPC](https://www.swpc.noaa.gov/) | Uzay havası uyarıları |
| [GDELT](https://www.gdeltproject.org/) | Küresel haber dizini |
| [Wikimedia Güncel Olaylar](https://api.wikimedia.org/wiki/Feed_API/Reference/Featured_content) | Güncel ansiklopedik içerik · CC BY-SA 4.0 |

### Veriyi doğru yorumlayın

- Ücretsiz akışlar dünyadaki tüm olayları kapsamaz ve gerçek zamanlılık garantisi vermez. Kaynakların durumu ve kapsama sınırları değişebilir.
- Haber başlığında bir ülkenin geçmesi olayın o ülkede gerçekleştiğini kanıtlamaz. Konumu doğrulanmayan haber ve uyarılar haritada pimlenmez.
- Yaklaşık uyarı noktaları kesin olay yeri değildir; olayın kaynak zamanı ile uygulamanın son kontrol zamanı farklı bilgilerdir.
- Kaynak puanı veya tek bir sağlayıcı kaydı bağımsız doğrulama anlamına gelmez. Haritadaki statik coğrafi referanslar da güncel kontrol ya da cephe bilgisi değildir.

## 🧰 Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm run verify` | Tip kontrolü, lint, test ve üretim derlemesini çalıştırır |
| `npm run test` | Testleri çalıştırır |
| `npm run type-check` | Uygulama ve test tiplerini denetler |
| `npm run lint` | Kod biçemi ve statik kuralları denetler |
| `npm run build` | Üretim derlemesini oluşturur |
| `npm run preview` | Üretim derlemesini yerelde önizler |
| `npm run benchmark:globe` | Küre olay kümeleme performansını karşılaştırır |
| `npm run fetch-data` | İsteğe bağlı başlangıç veri paketlerini üretir |

`npm run fetch-data` ve elle tetiklenen veri güncelleme iş akışı, uygulamanın çalışması için gerekli değildir.

## ⌨️ Klavye kısayolları

- `/` — ülke, il veya şehir ara
- `A` — küresel olay akışını aç/kapat
- `Space` — küre dönüşünü durdur/başlat
- `+` / `−` — küreyi yakınlaştır/uzaklaştır
- `Esc` — seçimi veya görünümü sıfırla
- `?` — kısayollar ve veri metodolojisi

## 📚 Proje belgeleri

- [Sistem tanımı](SPEC.md)
- [Mimari özeti](ARCHITECTURE.md)
- [Ürün ve teknik kararlar](DECISIONS.md)
- [Yaşayan yol haritası](ROADMAP.md)
- [Güncel proje durumu](PROJECT_STATE.md)
- [Ajan yönergeleri](AGENTS.md)
- [Geliştirme rehberi](AI_DEVELOPMENT.md)
- [Küre doku varlıkları ve kaynakları](public/textures/README.md)

## 🛠️ Teknoloji

Vite 8 · React 18 · TypeScript · Globe.gl · Three.js · Vitest

---

<div align="center">

Açık kaynaklı, ücretsiz ve anahtarsız bir proje. Veri kapsamı ve sınırlamaları hakkında ayrıntılar için yukarıdaki [veri notlarına](#veriyi-doğru-yorumlayın) göz atın.

</div>
