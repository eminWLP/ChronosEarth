import type { IntelEvent } from '../types/intel';

const HIGH_REPUTATION_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'aljazeera.com',
  'dw.com',
  'france24.com',
  'theguardian.com',
  'bloomberg.com',
  'ft.com',
];

export function getPublisherSourceScore(domain: string): number {
  const host = domain
    .trim()
    .toLocaleLowerCase('en-US')
    .replace(/^[a-z]+:\/\//, '')
    .split(/[/:?#]/, 1)[0]
    .replace(/\.$/, '');
  if (HIGH_REPUTATION_DOMAINS.some((trustedDomain) => host === trustedDomain || host.endsWith(`.${trustedDomain}`))) {
    return 94;
  }
  if (/\.(gov|edu|org|int)$/.test(host)) return 90;
  return 75;
}

export interface SourceScoreExplanation {
  score: number;
  basisLabel: string;
  explanation: string;
}

/**
 * Olay detay kartında SourceScore değerinin hangi kaba göstergeye dayandığını şeffaf biçimde açıklar.
 * Bu değer olayın doğruluk olasılığı değildir; yalnızca sağlayıcı/alan adı katmanını yansıtır.
 */
export function explainSourceScore(event: IntelEvent): SourceScoreExplanation {
  const score = event.sourceScore;

  switch (event.provider) {
    case 'USGS':
      return event.reviewStatus === 'reviewed'
        ? {
            score,
            basisLabel: 'USGS Uzman İncelemeli Sismik Kayıt (99/100)',
            explanation: 'USGS jeofizik uzmanları tarafından gözden geçirilmiş resmi katalog kaydı.',
          }
        : {
            score,
            basisLabel: 'USGS Otomatik Sismik Çözüm (93/100)',
            explanation: 'USGS sensör ağından otomatik üretilen ilk çözüm; revizyon gelebilir.',
          };
    case 'EMSC':
      return {
        score,
        basisLabel: 'EMSC-CSEM Gerçek Zamanlı Sismik Ağ (95/100)',
        explanation: 'Avrupa-Akdeniz Sismoloji Merkezi (CC BY 4.0) otomatik katalog kaydı.',
      };
    case 'NWS':
      return {
        score,
        basisLabel: 'ABD Ulusal Hava Servisi Resmi Bülteni (95/100)',
        explanation: 'ABD resmi meteoroloji kurumu tarafından yayımlanan aktif uyarı.',
      };
    case 'EONET':
      return {
        score,
        basisLabel: 'NASA EONET Açık Doğa Olayı Kataloğu (90/100)',
        explanation: 'NASA gözlem kataloğu kaydı; saha doğrulaması yerine kurumsal izleme göstergesidir.',
      };
    case 'GDACS':
      return {
        score,
        basisLabel: 'GDACS Çoklu Afet Erken Uyarı Sistemi (90/100)',
        explanation: 'BM/AB ortak afet erken uyarı modeli; bağımsız hasar teyidi değildir.',
      };
    case 'SWPC':
      return {
        score,
        basisLabel: 'NOAA SWPC Resmi Uzay Hava Bülteni (90/100)',
        explanation: 'ABD NOAA Uzay Hava Tahmin Merkezi tarafından yayımlanan resmi güneş/jeomanyetik uyarı.',
      };
    case 'WIKIMEDIA':
      return {
        score,
        basisLabel: 'Wikimedia Güncel Olaylar Özeti (88/100)',
        explanation: 'Wikipedia topluluk editörleri tarafından derlenen güncel olay özeti (CC BY-SA 4.0); birincil saha doğrulaması değildir.',
      };
    case 'GDELT': {
      const tier =
        score >= 94
          ? 'Yüksek itibarlı uluslararası haber alanı (94/100)'
          : score >= 90
            ? 'Resmi/kurumsal (.gov/.edu/.org/.int) alan adı (90/100)'
            : 'Standart dizin yayıncı alanı (75/100)';
      return {
        score,
        basisLabel: tier,
        explanation: `GDELT haber dizini alan adı (${event.sourceDomain}) katmanına göre hesaplandı; haber içeriğinin doğruluk yüzdesi değildir.`,
      };
    }
    default:
      return {
        score,
        basisLabel: 'Sistem Kaydı',
        explanation: 'Uygulama içi durum veya yer tutucu kaydı.',
      };
  }
}
