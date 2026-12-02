import { beforeEach, describe, expect, it } from 'vitest';
import {
  assessFrameCompatibility,
  extractDisplayDomain,
  validateAndNormalizeUrl,
} from '../utils/url';
import { deriveHumanSiteTitle, deriveMonogram, discoverWebsiteMetadata } from '../utils/metadata';
import { filterAndSortWebsites, groupWebsitesByCategory } from '../utils/libraryQuery';
import { parseAndValidateBackupJson } from '../utils/validation';
import {
  createStarterEntryFromPreset,
  generateScaleBenchmarkEntries,
  isUntouchedRetiredStarter,
  OPTIONAL_STARTER_EXAMPLES,
  RETIRED_STARTER_EXAMPLES,
} from '../utils/seedGenerator';
import {
  applyBackupImportToDB,
  buildBackupPayload,
  clearAllWorkspaceDataInDB,
  DEFAULT_APP_SETTINGS,
  deleteCollectionFromDB,
  deleteWebsiteFromDB,
  loadAllWorkspaceData,
  putCollectionToDB,
  putManyWebsitesToDB,
  putWebsiteToDB,
  resetDatabaseConnectionForTests,
  saveSettingsToDB,
} from '../storage/db';
import type { Collection, WebsiteEntry } from '../types/domain';

describe('URL Validation, Normalization & Frame Policy Assessment', () => {
  it('normalizes valid HTTP and HTTPS URLs and adds https:// when missing', () => {
    const res1 = validateAndNormalizeUrl('open.spotify.com');
    expect(res1.valid).toBe(true);
    expect(res1.normalizedUrl).toBe('https://open.spotify.com/');
    expect(res1.domain).toBe('open.spotify.com');

    const res2 = validateAndNormalizeUrl('  https://www.youtube.com/watch?v=abc123  ');
    expect(res2.valid).toBe(true);
    expect(res2.normalizedUrl).toBe('https://www.youtube.com/watch?v=abc123');
    expect(res2.domain).toBe('youtube.com');

    const res3 = validateAndNormalizeUrl('http://localhost:3000/dashboard');
    expect(res3.valid).toBe(true);
    expect(res3.normalizedUrl).toBe('http://localhost:3000/dashboard');
    expect(res3.domain).toBe('localhost');
  });

  it('rejects dangerous schemes, credentials, and malformed URLs', () => {
    expect(validateAndNormalizeUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateAndNormalizeUrl('data:text/html,<h1>x</h1>').valid).toBe(false);
    expect(validateAndNormalizeUrl('vbscript:msgbox(1)').valid).toBe(false);
    expect(validateAndNormalizeUrl('file:///etc/passwd').valid).toBe(false);
    expect(validateAndNormalizeUrl('ftp://files.example.com').valid).toBe(false);
    expect(validateAndNormalizeUrl('https://admin:secret@example.com').valid).toBe(false);
    expect(validateAndNormalizeUrl('just-a-single-word').valid).toBe(false);
    expect(validateAndNormalizeUrl('   ').valid).toBe(false);
  });

  it('extracts clean display domains and distinguishes embeddable vs restricted paths', () => {
    expect(extractDisplayDomain('https://www.reddit.com/r/programming')).toBe('reddit.com');

    // Main YouTube blocks framing, /embed/ allows framing
    expect(assessFrameCompatibility('https://www.youtube.com/watch?v=1').likelyBlocked).toBe(true);
    expect(assessFrameCompatibility('https://www.youtube.com/embed/dQw4w9WgXcQ').likelyBlocked).toBe(false);

    // Wikipedia allows framing
    expect(assessFrameCompatibility('https://en.wikipedia.org/wiki/Web_application').likelyBlocked).toBe(false);
  });

  it('discovers privacy-safe metadata and derives smart titles & monograms', () => {
    expect(deriveHumanSiteTitle('mail.google.com', '/mail/u/1/')).toBe('Gmail (Account 2)');
    expect(deriveHumanSiteTitle('custom-analytics.acme.io', '/')).toBe('Custom Analytics Acme');
    expect(deriveMonogram('YouTube Music')).toBe('YM');
    expect(deriveMonogram('Spotify')).toBe('SP');

    const meta = discoverWebsiteMetadata('music.youtube.com', true);
    expect(meta).not.toBeNull();
    expect(meta?.suggestedName).toBe('YouTube Music');
    expect(meta?.faviconCandidates).toContain('https://music.youtube.com/apple-touch-icon.png');

    const noProbe = discoverWebsiteMetadata('music.youtube.com', false);
    expect(noProbe?.faviconCandidates).toHaveLength(0);
  });
});

describe('IndexedDB Persistence, CRUD, Collections, Import/Export & 100+ Scale', () => {
  beforeEach(async () => {
    await clearAllWorkspaceDataInDB();
    await resetDatabaseConnectionForTests();
  });

  const makeSampleWebsite = (overrides: Partial<WebsiteEntry> = {}): WebsiteEntry => {
    const now = '2026-12-01T10:00:00.000Z';
    return {
      id: crypto.randomUUID(),
      name: 'Wikipedia',
      url: 'https://en.wikipedia.org/',
      launchUrl: 'https://en.wikipedia.org/',
      domain: 'en.wikipedia.org',
      description: 'Reference encyclopedia',
      category: 'Reading & Reference',
      collectionIds: [],
      isFavorite: false,
      icon: {
        type: 'monogram',
        value: 'WI',
        background: 'linear-gradient(135deg, #334155 0%, #475569 100%)',
        accentColor: '#64748B',
        monogram: 'WI',
      },
      openMode: 'embedded',
      embedPolicy: 'auto',
      embedStatus: 'unknown',
      zoomLevel: 100,
      keepAwake: false,
      stripReferrer: true,
      notes: 'Research reference',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
      openCount: 0,
      ...overrides,
    };
  };

  it('creates, updates, duplicates same-domain entries, and deletes websites in IndexedDB', async () => {
    const personalSpotify = makeSampleWebsite({
      id: 'sp-1',
      name: 'Spotify Personal',
      url: 'https://open.spotify.com/',
      launchUrl: 'https://open.spotify.com/',
      domain: 'open.spotify.com',
      isFavorite: true,
    });
    const workSpotify = makeSampleWebsite({
      id: 'sp-2',
      name: 'Spotify Studio',
      url: 'https://open.spotify.com/',
      launchUrl: 'https://open.spotify.com/collection/playlists',
      domain: 'open.spotify.com',
    });

    await putWebsiteToDB(personalSpotify);
    await putWebsiteToDB(workSpotify);

    let loaded = await loadAllWorkspaceData();
    expect(loaded.websites).toHaveLength(2);

    // Edit entry
    await putWebsiteToDB({ ...personalSpotify, name: 'Spotify Main', zoomLevel: 120 });
    loaded = await loadAllWorkspaceData();
    expect(loaded.websites.find((w) => w.id === 'sp-1')?.name).toBe('Spotify Main');
    expect(loaded.websites.find((w) => w.id === 'sp-1')?.zoomLevel).toBe(120);

    // Delete entry
    await deleteWebsiteFromDB('sp-2');
    loaded = await loadAllWorkspaceData();
    expect(loaded.websites).toHaveLength(1);
    expect(loaded.websites[0].id).toBe('sp-1');
  });

  it('manages collections and cleans up website collectionIds when a collection is deleted', async () => {
    const col: Collection = {
      id: 'col-work',
      name: 'Work Tools',
      description: 'Daily apps',
      icon: 'Briefcase',
      color: '#0EA5E9',
      sortOrder: 0,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    };
    await putCollectionToDB(col);

    const site = makeSampleWebsite({ id: 'site-1', collectionIds: ['col-work'] });
    await putWebsiteToDB(site);

    let loaded = await loadAllWorkspaceData();
    expect(loaded.collections).toHaveLength(1);
    expect(loaded.websites[0].collectionIds).toEqual(['col-work']);

    await deleteCollectionFromDB('col-work');
    loaded = await loadAllWorkspaceData();
    expect(loaded.collections).toHaveLength(0);
    expect(loaded.websites[0].collectionIds).toEqual([]);
  });

  it('validates, exports, merges with duplicate detection, and rejects unsafe backup JSON', async () => {
    const siteA = makeSampleWebsite({
      id: 'site-a',
      name: 'MDN Docs',
      url: 'https://developer.mozilla.org/',
      launchUrl: 'https://developer.mozilla.org/',
      domain: 'developer.mozilla.org',
    });
    await putWebsiteToDB(siteA);
    await saveSettingsToDB({ ...DEFAULT_APP_SETTINGS, workspaceName: 'Boaz Deck' });

    const initialLoaded = await loadAllWorkspaceData();
    const backup = buildBackupPayload(
      initialLoaded.websites,
      initialLoaded.collections,
      initialLoaded.settings,
    );
    const exportedJson = JSON.stringify(backup);

    const parsed = parseAndValidateBackupJson(exportedJson);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    // Add a second site to incoming payload + keep siteA to verify exact duplicate skipping
    const siteB = makeSampleWebsite({
      id: 'site-b',
      name: 'Excalidraw',
      url: 'https://excalidraw.com/',
      launchUrl: 'https://excalidraw.com/',
      domain: 'excalidraw.com',
    });
    parsed.data.websites.push(siteB);

    const mergeSummary = await applyBackupImportToDB(
      parsed.data,
      'merge',
      initialLoaded.settings,
    );
    expect(mergeSummary.addedWebsites).toBe(1);
    expect(mergeSummary.skippedDuplicateWebsites).toBe(1);

    const afterMerge = await loadAllWorkspaceData();
    expect(afterMerge.websites).toHaveLength(2);

    // Reject backup containing dangerous javascript: URL or credential keys
    const maliciousJson = JSON.stringify({
      ...backup,
      websites: [{ ...siteA, url: 'javascript:alert(document.cookie)' }],
    });
    expect(parseAndValidateBackupJson(maliciousJson).success).toBe(false);

    const credentialLeakJson = JSON.stringify({
      ...backup,
      credentials: { password: 'secret' },
    });
    expect(parseAndValidateBackupJson(credentialLeakJson).success).toBe(false);
  });

  it('handles 120+ saved website entries with fast filtering, searching, and sorting', async () => {
    const entries = generateScaleBenchmarkEntries(120);
    await putManyWebsitesToDB(entries);

    const loaded = await loadAllWorkspaceData();
    expect(loaded.websites).toHaveLength(120);

    const startMs = performance.now();
    const alphaSorted = filterAndSortWebsites(loaded.websites, {
      sortMode: 'alphabetical',
      groupFavoritesFirst: false,
    });
    const searchHits = filterAndSortWebsites(loaded.websites, {
      searchQuery: 'Atlas',
      sortMode: 'most-used',
      groupFavoritesFirst: true,
    });
    const grouped = groupWebsitesByCategory(loaded.websites);
    const elapsedMs = performance.now() - startMs;

    expect(alphaSorted).toHaveLength(120);
    expect(alphaSorted[0].name.localeCompare(alphaSorted[1].name)).toBeLessThanOrEqual(0);
    expect(searchHits.length).toBeGreaterThan(0);
    expect(searchHits.every((w) => w.name.includes('Atlas') || w.domain.includes('atlas'))).toBe(
      true,
    );
    expect(grouped.length).toBeGreaterThanOrEqual(6);
    expect(elapsedMs).toBeLessThan(200);
  });
});

describe('Music-only starter library', () => {
  it('offers only music services as starter examples', () => {
    expect(OPTIONAL_STARTER_EXAMPLES.map((p) => p.name)).toEqual([
      'Spotify',
      'YouTube',
      'SoundCloud',
    ]);
    expect(OPTIONAL_STARTER_EXAMPLES.every((p) => p.category === 'Media & Music')).toBe(true);
  });

  it('removes only retired starters that the user never touched', () => {
    const wikipedia = RETIRED_STARTER_EXAMPLES.find((p) => p.name === 'Wikipedia');
    expect(wikipedia).toBeDefined();

    const untouched = createStarterEntryFromPreset(wikipedia!, 0, false);
    expect(isUntouchedRetiredStarter(untouched)).toBe(true);

    // Anything the user personalised stays in their library.
    expect(isUntouchedRetiredStarter({ ...untouched, name: 'My Wiki' })).toBe(false);
    expect(isUntouchedRetiredStarter({ ...untouched, description: 'Research notes' })).toBe(false);
    expect(isUntouchedRetiredStarter({ ...untouched, notes: 'keep this' })).toBe(false);
  });

  it('never removes a music starter', () => {
    for (const preset of OPTIONAL_STARTER_EXAMPLES) {
      expect(isUntouchedRetiredStarter(createStarterEntryFromPreset(preset, 0, false))).toBe(false);
    }
  });

  it('treats SoundCloud as a site that cannot be shown inside the app', () => {
    expect(assessFrameCompatibility('https://soundcloud.com/artist/track').likelyBlocked).toBe(true);
    expect(discoverWebsiteMetadata('https://soundcloud.com', false)?.suggestedName).toBe(
      'SoundCloud',
    );
  });
});
