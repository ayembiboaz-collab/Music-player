import { describe, it, expect } from 'vitest';
import {
  validateAndNormalizeUrl,
  stripTrackingFromUrl,
  inspectWebsiteUrl,
  deriveMonogram,
  deriveTitleFromDomain,
} from './url';
import { filterAndSortWebsites } from './library';
import { generateSyntheticWebsites } from '../storage/db';

describe('URL validation and normalization', () => {
  it('normalizes bare domains to HTTPS and extracts clean domains', () => {
    const res = validateAndNormalizeUrl('open.spotify.com');
    expect(res.valid).toBe(true);
    expect(res.normalizedUrl).toBe('https://open.spotify.com/');
    expect(res.domain).toBe('open.spotify.com');
  });

  it('preserves explicit http/https paths and strips www from display domain', () => {
    const res = validateAndNormalizeUrl('https://www.youtube.com/feed/subscriptions');
    expect(res.valid).toBe(true);
    expect(res.normalizedUrl).toBe('https://www.youtube.com/feed/subscriptions');
    expect(res.domain).toBe('youtube.com');
  });

  it('rejects dangerous URL schemes such as javascript:, data:, and file:', () => {
    expect(validateAndNormalizeUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateAndNormalizeUrl('data:text/html,<h1>x</h1>').valid).toBe(false);
    expect(validateAndNormalizeUrl('file:///etc/passwd').valid).toBe(false);
    expect(validateAndNormalizeUrl('ftp://files.example.com').valid).toBe(false);
  });

  it('rejects URLs containing embedded username/password credentials', () => {
    const res = validateAndNormalizeUrl('https://admin:secret@example.com/dashboard');
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/credentials/i);
  });

  it('rejects incomplete single-label hostnames other than localhost', () => {
    expect(validateAndNormalizeUrl('notadomain').valid).toBe(false);
    expect(validateAndNormalizeUrl('http://localhost:3000').valid).toBe(true);
  });

  it('strips known tracking parameters when stripTracking is enabled', () => {
    const dirty =
      'https://music.youtube.com/watch?v=abc123&utm_source=share&utm_medium=ios&fbclid=xyz987';
    const cleaned = stripTrackingFromUrl(dirty);
    expect(cleaned).toBe('https://music.youtube.com/watch?v=abc123');
  });
});

describe('Website metadata & compatibility recognition', () => {
  it('identifies frame-restricted sites honestly while allowing embed-friendly origins', () => {
    const spotify = inspectWebsiteUrl('https://open.spotify.com/');
    expect(spotify.suggestedName).toBe('Spotify');
    expect(spotify.category).toBe('music');
    expect(spotify.embedCompatibility.likelyEmbeddable).toBe(false);

    const wiki = inspectWebsiteUrl('https://en.wikipedia.org/wiki/Progressive_web_app');
    expect(wiki.suggestedName).toBe('Wikipedia');
    expect(wiki.embedCompatibility.likelyEmbeddable).toBe(true);

    const custom = inspectWebsiteUrl('https://status.my-company.io/overview');
    expect(custom.domain).toBe('status.my-company.io');
    expect(deriveTitleFromDomain('status.my-company.io')).toContain('My Company');
    expect(deriveMonogram('My Company Status')).toBe('MC');
  });
});

describe('Library filtering, sorting, and 100+ entry scale handling', () => {
  it('handles 120 generated websites with search, category, favorites, and alphabetical sorting', () => {
    const entries = generateSyntheticWebsites(120);
    expect(entries).toHaveLength(120);

    const favs = filterAndSortWebsites(entries, {
      query: '',
      category: 'all',
      collectionId: 'all',
      favoritesOnly: true,
      sortOrder: 'manual',
    });
    expect(favs).toHaveLength(8);

    const alpha = filterAndSortWebsites(entries, {
      query: 'spotify',
      category: 'all',
      collectionId: 'all',
      sortOrder: 'alphabetical',
    });
    expect(alpha.length).toBeGreaterThan(0);
    for (let i = 1; i < alpha.length; i++) {
      expect(alpha[i - 1].name.localeCompare(alpha[i].name)).toBeLessThanOrEqual(0);
    }

    const colFiltered = filterAndSortWebsites(entries, {
      query: '',
      category: 'all',
      collectionId: 'col_media',
      sortOrder: 'recent-added',
    });
    expect(colFiltered.every((e) => e.collectionIds.includes('col_media'))).toBe(true);
  });
});
