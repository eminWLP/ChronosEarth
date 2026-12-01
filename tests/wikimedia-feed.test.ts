import { describe, it, expect } from 'vitest';
import { mapWikimediaNewsItemToIntelEvent, stripHtmlToText } from '../src/services/mappers/newsMappers';
import { explainSourceScore } from '../src/services/sourceScore';

describe('Wikimedia Featured News feed mapper', () => {
  it('strips HTML comments, tags, and entities into clean text', () => {
    const raw = '<!--Nov 28-->In <b>Spain</b>, <a href="./Election">general election</a> &amp; &quot;talks&quot; begin.';
    expect(stripHtmlToText(raw)).toBe('In Spain , general election & "talks" begin.');
  });

  it('maps Wikimedia news item without fabricating coordinates or country codes', () => {
    const ev = mapWikimediaNewsItemToIntelEvent(
      {
        story: '<!--Dec 1-->A general election is held in <a href="./Spain">Spain</a>.',
        links: [
          {
            timestamp: '2026-12-01T12:11:38Z',
            extract: 'A general election was held in Spain.',
            content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/2026_Spanish_general_election' } },
            thumbnail: { source: 'javascript:alert(1)' },
          },
        ],
      },
      '2026-12-01T00:00:00Z'
    );

    expect(ev).not.toBeNull();
    expect(ev!.provider).toBe('WIKIMEDIA');
    expect(ev!.lat).toBeNull();
    expect(ev!.lng).toBeNull();
    expect(ev!.countryIso3).toBeNull();
    expect(ev!.locationPrecision).toBe('unknown');
    expect(ev!.category).toBe('diplomasi');
    expect(ev!.url).toBe('https://en.wikipedia.org/wiki/2026_Spanish_general_election');
    expect(ev!.imageUrl).toBeNull();
    expect(ev!.sourceScore).toBe(88);

    const scoreInfo = explainSourceScore(ev!);
    expect(scoreInfo.basisLabel).toContain('88/100');
  });
});
