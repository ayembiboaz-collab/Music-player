import { describe, it, expect, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import {
  clearAllWorkspaceData,
  clearRecentHistory,
  createExportBackup,
  generateSyntheticWebsites,
  importBackupJson,
  loadWorkspaceSnapshot,
  logWebsiteLaunch,
  removeCollection,
  removeWebsite,
  resetDbConnectionForTests,
  saveSettings,
  upsertCollection,
  upsertWebsite,
} from './db';
import type { WebsiteEntry } from '../types/models';

function makeSampleSite(overrides: Partial<WebsiteEntry> = {}): WebsiteEntry {
  const now = new Date().toISOString();
  return {
    id: 'site_test_1',
    name: 'Spotify Personal',
    url: 'https://open.spotify.com/',
    launchUrl: 'https://open.spotify.com/collection/tracks',
    domain: 'open.spotify.com',
    description: 'Liked Songs Shortcut',
    category: 'music',
    collectionIds: ['col_media'],
    iconType: 'monogram',
    iconMonogram: 'SP',
    iconGlyph: 'music',
    iconBackground: '#0f291e',
    accentColor: '#1db954',
    isFavorite: true,
    openMode: 'smart',
    attemptEmbed: false,
    externalNavigation: 'new-tab',
    keepAwake: false,
    stripTrackingParams: true,
    notes: 'Personal account shortcut',
    sortIndex: 0,
    openCount: 0,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: null,
    lastEmbedStatus: 'blocked',
    ...overrides,
  };
}

describe('IndexedDB persistence, collections, history, and import/export', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
  });

  it('initializes default settings and collections, then persists websites CRUD', async () => {
    const initial = await loadWorkspaceSnapshot();
    expect(initial.websites).toHaveLength(0);
    expect(initial.collections.length).toBeGreaterThanOrEqual(3);

    const entry1 = makeSampleSite();
    const entry2 = makeSampleSite({
      id: 'site_test_2',
      name: 'Spotify Work',
      launchUrl: 'https://open.spotify.com/genre/focus',
      sortIndex: 1,
    });

    await upsertWebsite(entry1);
    await upsertWebsite(entry2);

    const afterAdd = await loadWorkspaceSnapshot();
    expect(afterAdd.websites).toHaveLength(2);
    expect(afterAdd.websites.map((w) => w.name)).toEqual(['Spotify Personal', 'Spotify Work']);

    // Edit website
    await upsertWebsite({ ...entry1, name: 'Spotify HiFi' });
    const afterEdit = await loadWorkspaceSnapshot();
    expect(afterEdit.websites.find((w) => w.id === 'site_test_1')?.name).toBe('Spotify HiFi');

    // Log launch & clear history
    await logWebsiteLaunch(entry1, 'new-tab', true);
    const afterLaunch = await loadWorkspaceSnapshot();
    expect(afterLaunch.activity).toHaveLength(1);
    expect(afterLaunch.websites.find((w) => w.id === 'site_test_1')?.openCount).toBe(1);

    await clearRecentHistory();
    const afterHistoryClear = await loadWorkspaceSnapshot();
    expect(afterHistoryClear.activity).toHaveLength(0);
    expect(afterHistoryClear.websites.find((w) => w.id === 'site_test_1')?.openCount).toBe(0);

    // Delete website
    await removeWebsite('site_test_1');
    const afterDelete = await loadWorkspaceSnapshot();
    expect(afterDelete.websites).toHaveLength(1);
  });

  it('manages custom collections and cleans references on collection removal', async () => {
    await loadWorkspaceSnapshot();
    await upsertCollection({
      id: 'col_custom',
      name: 'Research Hub',
      description: 'Papers and wikis',
      color: '#818cf8',
      icon: 'book',
      sortIndex: 3,
      createdAt: new Date().toISOString(),
    });

    await upsertWebsite(
      makeSampleSite({
        id: 'site_col_member',
        collectionIds: ['col_custom', 'col_media'],
      }),
    );

    await removeCollection('col_custom');
    const snap = await loadWorkspaceSnapshot();
    expect(snap.collections.some((c) => c.id === 'col_custom')).toBe(false);
    expect(snap.websites[0].collectionIds).toEqual(['col_media']);
  });

  it('exports validated JSON backup, detects duplicates on merge, and rejects unsafe URLs', async () => {
    const snap0 = await loadWorkspaceSnapshot();
    const savedSettings = await saveSettings({
      ...snap0.settings,
      workspaceName: 'Boaz Studio',
      onboardingCompleted: true,
    });
    const siteA = makeSampleSite({ id: 'site_a', name: 'Wikipedia', url: 'https://en.wikipedia.org/' });
    await upsertWebsite(siteA);

    const currentSnap = await loadWorkspaceSnapshot();
    const backup = createExportBackup({
      settings: savedSettings,
      collections: currentSnap.collections,
      websites: currentSnap.websites,
      activity: currentSnap.activity,
    });

    const json = JSON.stringify(backup);

    // Merge into existing DB with skipDuplicates = true -> 0 newly imported, 1 skipped
    const mergeResult = await importBackupJson(json, 'merge', true);
    expect(mergeResult.importedWebsites).toBe(0);
    expect(mergeResult.skippedDuplicates).toBe(1);

    // Clear all data, then replace restore
    await clearAllWorkspaceData();
    const clearedSnap = await loadWorkspaceSnapshot();
    expect(clearedSnap.websites).toHaveLength(0);

    const replaceResult = await importBackupJson(json, 'replace', true);
    expect(replaceResult.importedWebsites).toBe(1);
    expect(replaceResult.settingsRestored).toBe(true);

    const restored = await loadWorkspaceSnapshot();
    expect(restored.settings.workspaceName).toBe('Boaz Studio');
    expect(restored.websites[0].name).toBe('Wikipedia');

    // Reject malicious javascript: URL inside tampered backup
    const maliciousBackup = {
      ...backup,
      websites: [{ ...siteA, url: 'javascript:alert(1)' }],
    };
    await expect(importBackupJson(JSON.stringify(maliciousBackup), 'replace')).rejects.toThrow();
  });

  it('persists 100+ generated websites cleanly in IndexedDB', async () => {
    await loadWorkspaceSnapshot();
    const batch = generateSyntheticWebsites(105);
    for (const entry of batch) {
      await upsertWebsite(entry);
    }
    const snap = await loadWorkspaceSnapshot();
    expect(snap.websites).toHaveLength(105);
  });
});
