import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve(process.cwd(), 'scripts/.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'translations.json');

const LINGVA_INSTANCES = [
  'https://lingva.ml',
  'https://lingva.lunar.icu',
  'https://translate.plausibility.cloud',
];

const GEOPOLITICAL_GLOSSARY = [
  [/\bceasefire\b/gi, 'ateşkes'],
  [/\bsanctions?\b/gi, 'yaptırım'],
  [/\bairstrikes?\b/gi, 'hava saldırısı'],
  [/\bmissile strikes?\b/gi, 'füze saldırısı'],
  [/\bsummit\b/gi, 'zirve'],
  [/\bcentral bank\b/gi, 'merkez bankası'],
  [/\binterest rate\b/gi, 'faiz oranı'],
  [/\bcyberattack\b/gi, 'siber saldırı'],
  [/\bsecurity council\b/gi, 'Güvenlik Konseyi'],
  [/\bUnited Nations\b/gi, 'Birleşmiş Milletler'],
  [/\bEuropean Union\b/gi, 'Avrupa Birliği'],
];

const DIRECTION_MAP = {
  N: 'kuzeyinde',
  NNE: 'kuzey-kuzeydoğusunda',
  NE: 'kuzeydoğusunda',
  ENE: 'doğu-kuzeydoğusunda',
  E: 'doğusunda',
  ESE: 'doğu-güneydoğusunda',
  SE: 'güneydoğusunda',
  SSE: 'güney-güneydoğusunda',
  S: 'güneyinde',
  SSW: 'güney-güneybatısında',
  SW: 'güneybatısında',
  WSW: 'batı-güneybatısında',
  W: 'batısında',
  WNW: 'batı-kuzeybatısında',
  NW: 'kuzeybatısında',
  NNW: 'kuzey-kuzeybatısında',
};

const COUNTRY_NAME_TR = {
  Turkey: 'Türkiye',
  Türkiye: 'Türkiye',
  'United States': 'Amerika Birleşik Devletleri',
  'United Kingdom': 'Birleşik Krallık',
  Russia: 'Rusya',
  Ukraine: 'Ukrayna',
  Germany: 'Almanya',
  France: 'Fransa',
  Italy: 'İtalya',
  Spain: 'İspanya',
  China: 'Çin',
  Japan: 'Japonya',
  'South Korea': 'Güney Kore',
  'North Korea': 'Kuzey Kore',
  India: 'Hindistan',
  Iran: 'İran',
  Iraq: 'Irak',
  Syria: 'Suriye',
  Israel: 'İsrail',
  Palestine: 'Filistin',
  Egypt: 'Mısır',
  Greece: 'Yunanistan',
  Poland: 'Polonya',
  Brazil: 'Brezilya',
  Canada: 'Kanada',
  Australia: 'Avustralya',
  Indonesia: 'Endonezya',
  Philippines: 'Filipinler',
  Chile: 'Şili',
  Mexico: 'Meksika',
  Taiwan: 'Tayvan',
  'Papua New Guinea': 'Papua Yeni Gine',
  'New Zealand': 'Yeni Zelanda',
};

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function loadTranslationCache() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch {
    // Bozuk önbellek varsa sıfırdan başla
  }
  return {};
}

export function saveTranslationCache(cache) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const entries = Object.entries(cache);
    const trimmed = entries.length > 6000 ? Object.fromEntries(entries.slice(-5000)) : cache;
    fs.writeFileSync(CACHE_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Çeviri] Önbellek yazılamadı:', err.message);
  }
}

export function normalizeTurkishTerms(text) {
  let out = text.trim();
  for (const [pattern, replacement] of GEOPOLITICAL_GLOSSARY) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function translateUsgsPlace(place) {
  if (!place || typeof place !== 'string') return 'Bilinmeyen Sismik Bölge';
  const match = place.match(/^(\d+(?:\.\d+)?)\s*km\s+([NSEW]{1,3})\s+of\s+(.+)$/i);
  if (match) {
    const [, dist, dir, target] = match;
    const dirTr = DIRECTION_MAP[dir.toUpperCase()] || 'yakınında';
    const parts = target.split(',').map((s) => s.trim());
    const lastPart = parts[parts.length - 1];
    if (COUNTRY_NAME_TR[lastPart]) {
      parts[parts.length - 1] = COUNTRY_NAME_TR[lastPart];
    }
    return `${parts.join(', ')} — ${dist} km ${dirTr}`;
  }
  const regionMatch = place.match(/^(.+?)\s+region$/i);
  if (regionMatch) {
    const base = COUNTRY_NAME_TR[regionMatch[1]] || regionMatch[1];
    return `${base} Bölgesi`;
  }
  return COUNTRY_NAME_TR[place] || place;
}

async function tryLingva(text) {
  for (const baseUrl of LINGVA_INSTANCES) {
    try {
      const url = `${baseUrl}/api/v1/auto/tr/${encodeURIComponent(text)}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && typeof data.translation === 'string' && data.translation.trim()) {
        return data.translation.trim();
      }
    } catch {
      // Sonraki Lingva örneğine geç
    }
  }
  return null;
}

async function tryMyMemory(text) {
  try {
    const emailParam = process.env.MYMEMORY_EMAIL
      ? `&de=${encodeURIComponent(process.env.MYMEMORY_EMAIL)}`
      : '';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|tr${emailParam}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (
      typeof translated === 'string' &&
      translated.trim() &&
      !translated.toUpperCase().includes('MYMEMORY WARNING') &&
      translated.toLowerCase() !== text.toLowerCase()
    ) {
      return translated.trim();
    }
  } catch {
    // MyMemory erişilemedi
  }
  return null;
}

async function tryGtx(text) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const joined = data[0]
        .map((seg) => (Array.isArray(seg) ? seg[0] : ''))
        .join('')
        .trim();
      if (joined) return joined;
    }
  } catch {
    // GTX erişilemedi
  }
  return null;
}

export async function translateHeadlineToTurkish(text, cache, contextMeta = {}) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return `${contextMeta.countryNameTr || 'Küresel'} — ${contextMeta.categoryLabel || 'Gelişme'} Raporu`;
  }

  if (cache[clean]) {
    return cache[clean];
  }

  // Zaten belirgin Türkçe karakterler içeriyorsa doğrudan döndür
  if (/[ğüşöçıİĞÜŞÖÇ]/.test(clean) && clean.split(' ').length >= 3) {
    cache[clean] = clean;
    return clean;
  }

  // Öncelik sırası: Lingva Translate -> MyMemory -> GTX
  let translated = await tryLingva(clean);
  if (!translated) {
    translated = await tryMyMemory(clean);
  }
  if (!translated) {
    translated = await tryGtx(clean);
  }

  if (translated) {
    const normalized = normalizeTurkishTerms(translated);
    cache[clean] = normalized;
    return normalized;
  }

  // Çeviri servisleri yanıt vermediğinde anlamlı Türkçe özet başlık üret
  const prefix = contextMeta.countryNameTr ? `${contextMeta.countryNameTr}: ` : '';
  const catLabel = contextMeta.categoryLabel || 'Küresel Gelişme';
  return `${prefix}${catLabel} — ${normalizeTurkishTerms(clean)}`;
}

export async function translateBatch(items, cache, delayMs = 280) {
  const results = [];
  for (const item of items) {
    const titleTr = await translateHeadlineToTurkish(item.title, cache, item.meta);
    results.push(titleTr);
    await sleep(delayMs);
  }
  return results;
}
