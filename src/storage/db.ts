import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  AppSettingsSchema,
  BackupPayloadSchema,
  CollectionSchema,
  WebsiteEntrySchema,
  ActivityEntrySchema,
  type ActivityEntry,
  type AppSettings,
  type BackupPayload,
  type Collection,
  type WebsiteEntry,
} from '../types/models';
import { createId } from '../utils/cn';
import { validateAndNormalizeUrl, inspectWebsiteUrl } from '../utils/url';

const DB_NAME = 'sitedeck-personal-db';
const DB_VERSION = 1;

interface SiteDeckDB extends DBSchema {
  websites: {
    key: string;
    value: WebsiteEntry;
    indexes: {
      'by-domain': string;
      'by-sort': number;
    };
  };
  collections: {
    key: string;
    value: Collection;
    indexes: {
      'by-sort': number;
    };
  };
  settings: {
    key: string;
    value: AppSettings;
  };
  activity: {
    key: string;
    value: ActivityEntry;
    indexes: {
      'by-opened': string;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<SiteDeckDB>> | null = null;

export function getDefaultSettings(): AppSettings {
  return AppSettingsSchema.parse({});
}

export function getDefaultCollections(): Collection[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'col_daily',
      name: 'Daily Focus',
      description: 'Core workspaces and everyday dashboards',
      color: '#38bdf8',
      icon: 'sparkles',
      sortIndex: 0,
      createdAt: now,
    },
    {
      id: 'col_media',
      name: 'Media & Audio',
      description: 'Streaming, music, and video lounges',
      color: '#f472b6',
      icon: 'music',
      sortIndex: 1,
      createdAt: now,
    },
    {
      id: 'col_work',
      name: 'Work & AI',
      description: 'Research, docs, code, and AI assistants',
      color: '#34d399',
      icon: 'briefcase',
      sortIndex: 2,
      createdAt: now,
    },
  ];
}

export async function getDB(): Promise<IDBPDatabase<SiteDeckDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SiteDeckDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('websites')) {
          const siteStore = db.createObjectStore('websites', { keyPath: 'id' });
          siteStore.createIndex('by-domain', 'domain');
          siteStore.createIndex('by-sort', 'sortIndex');
        }
        if (!db.objectStoreNames.contains('collections')) {
          const colStore = db.createObjectStore('collections', { keyPath: 'id' });
          colStore.createIndex('by-sort', 'sortIndex');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
        if (!db.objectStoreNames.contains('activity')) {
          const actStore = db.createObjectStore('activity', { keyPath: 'id' });
          actStore.createIndex('by-opened', 'openedAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function resetDbConnectionForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export async function loadWorkspaceSnapshot(): Promise<{
  settings: AppSettings;
  collections: Collection[];
  websites: WebsiteEntry[];
  activity: ActivityEntry[];
}> {
  const db = await getDB();
  const rawSettings = await db.get('settings', 'personal');
  const settings = rawSettings
    ? AppSettingsSchema.parse(rawSettings)
    : getDefaultSettings();

  if (!rawSettings) {
    await db.put('settings', settings, 'personal');
  }

  let collections = await db.getAll('collections');
  if (collections.length === 0 && !rawSettings) {
    const defaults = getDefaultCollections();
    const tx = db.transaction('collections', 'readwrite');
    for (const col of defaults) {
      await tx.store.put(col);
    }
    await tx.done;
    collections = defaults;
  }

  const parsedCollections = collections
    .map((c) => CollectionSchema.safeParse(c))
    .filter((r): r is { success: true; data: Collection } => r.success)
    .map((r) => r.data)
    .sort((a, b) => a.sortIndex - b.sortIndex);

  const rawWebsites = await db.getAll('websites');
  const websites = rawWebsites
    .map((w) => WebsiteEntrySchema.safeParse(w))
    .filter((r): r is { success: true; data: WebsiteEntry } => r.success)
    .map((r) => r.data)
    .sort((a, b) => a.sortIndex - b.sortIndex);

  const rawActivity = await db.getAll('activity');
  const activity = rawActivity
    .map((a) => ActivityEntrySchema.safeParse(a))
    .filter((r): r is { success: true; data: ActivityEntry } => r.success)
    .map((r) => r.data)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))
    .slice(0, 100);

  return { settings, collections: parsedCollections, websites, activity };
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const validated = AppSettingsSchema.parse(settings);
  const db = await getDB();
  await db.put('settings', validated, 'personal');
  return validated;
}

export async function upsertWebsite(entry: WebsiteEntry): Promise<WebsiteEntry> {
  const validated = WebsiteEntrySchema.parse(entry);
  const db = await getDB();
  await db.put('websites', validated);
  return validated;
}

export async function saveWebsiteOrder(entries: WebsiteEntry[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('websites', 'readwrite');
  for (let i = 0; i < entries.length; i++) {
    const updated = { ...entries[i], sortIndex: i };
    await tx.store.put(WebsiteEntrySchema.parse(updated));
  }
  await tx.done;
}

export async function removeWebsite(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('websites', id);
}

export async function upsertCollection(collection: Collection): Promise<Collection> {
  const validated = CollectionSchema.parse(collection);
  const db = await getDB();
  await db.put('collections', validated);
  return validated;
}

export async function removeCollection(collectionId: string): Promise<void> {
  const db = await getDB();
  await db.delete('collections', collectionId);

  // Clean dangling references from websites
  const websites = await db.getAll('websites');
  const tx = db.transaction('websites', 'readwrite');
  for (const w of websites) {
    if (w.collectionIds.includes(collectionId)) {
      await tx.store.put({
        ...w,
        collectionIds: w.collectionIds.filter((id) => id !== collectionId),
      });
    }
  }
  await tx.done;
}

export async function logWebsiteLaunch(
  entry: WebsiteEntry,
  modeUsed: 'embedded' | 'new-tab' | 'same-tab',
  recordHistory: boolean,
): Promise<{ updatedEntry: WebsiteEntry; activityItem?: ActivityEntry }> {
  const now = new Date().toISOString();
  const updatedEntry: WebsiteEntry = {
    ...entry,
    openCount: entry.openCount + 1,
    lastOpenedAt: now,
    updatedAt: now,
  };
  const db = await getDB();
  await db.put('websites', updatedEntry);

  if (!recordHistory) {
    return { updatedEntry };
  }

  const activityItem: ActivityEntry = {
    id: createId('act'),
    websiteId: entry.id,
    websiteName: entry.name,
    domain: entry.domain,
    modeUsed,
    openedAt: now,
  };
  await db.put('activity', activityItem);

  // Trim excess activity beyond 100 entries
  const all = await db.getAll('activity');
  if (all.length > 100) {
    const sorted = all.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
    const tx = db.transaction('activity', 'readwrite');
    for (const stale of sorted.slice(100)) {
      await tx.store.delete(stale.id);
    }
    await tx.done;
  }

  return { updatedEntry, activityItem };
}

export async function clearRecentHistory(): Promise<void> {
  const db = await getDB();
  await db.clear('activity');
  const sites = await db.getAll('websites');
  const tx = db.transaction('websites', 'readwrite');
  for (const site of sites) {
    await tx.store.put({
      ...site,
      lastOpenedAt: null,
      openCount: 0,
    });
  }
  await tx.done;
}

export async function clearAllWorkspaceData(): Promise<{
  settings: AppSettings;
  collections: Collection[];
}> {
  const db = await getDB();
  await db.clear('websites');
  await db.clear('collections');
  await db.clear('activity');
  const freshSettings = { ...getDefaultSettings(), onboardingCompleted: true };
  await db.put('settings', freshSettings, 'personal');
  const freshCollections = getDefaultCollections();
  const tx = db.transaction('collections', 'readwrite');
  for (const col of freshCollections) {
    await tx.store.put(col);
  }
  await tx.done;
  return { settings: freshSettings, collections: freshCollections };
}

export function createExportBackup(params: {
  settings: AppSettings;
  collections: Collection[];
  websites: WebsiteEntry[];
  activity: ActivityEntry[];
}): BackupPayload {
  // Explicitly contains ONLY local configuration metadata — never credentials or cookies.
  return BackupPayloadSchema.parse({
    schemaVersion: 1,
    application: 'SiteDeck',
    exportedAt: new Date().toISOString(),
    settings: params.settings,
    collections: params.collections,
    websites: params.websites,
    recentActivity: params.activity,
  });
}

export interface ImportResultSummary {
  importedWebsites: number;
  skippedDuplicates: number;
  importedCollections: number;
  settingsRestored: boolean;
}

export async function importBackupJson(
  rawJson: string,
  mode: 'merge' | 'replace',
  skipDuplicates = true,
): Promise<ImportResultSummary> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  const parsed = BackupPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(
      `Invalid SiteDeck backup format${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}.`,
    );
  }

  const payload = parsed.data;

  // Validate every URL inside imported entries against safe HTTP/HTTPS rules
  for (const site of payload.websites) {
    const mainCheck = validateAndNormalizeUrl(site.url);
    if (!mainCheck.valid) {
      throw new Error(`Unsafe or invalid website URL in import ("${site.name}"): ${mainCheck.error}`);
    }
    if (site.launchUrl) {
      const launchCheck = validateAndNormalizeUrl(site.launchUrl);
      if (!launchCheck.valid) {
        throw new Error(
          `Unsafe or invalid launch URL in import ("${site.name}"): ${launchCheck.error}`,
        );
      }
    }
  }

  const db = await getDB();

  if (mode === 'replace') {
    await db.clear('websites');
    await db.clear('collections');
    await db.clear('activity');
    await db.put('settings', payload.settings, 'personal');

    const colTx = db.transaction('collections', 'readwrite');
    for (const col of payload.collections) {
      await colTx.store.put(col);
    }
    await colTx.done;

    const siteTx = db.transaction('websites', 'readwrite');
    for (let i = 0; i < payload.websites.length; i++) {
      await siteTx.store.put({ ...payload.websites[i], sortIndex: i });
    }
    await siteTx.done;

    const actTx = db.transaction('activity', 'readwrite');
    for (const act of payload.recentActivity.slice(0, 100)) {
      await actTx.store.put(act);
    }
    await actTx.done;

    return {
      importedWebsites: payload.websites.length,
      skippedDuplicates: 0,
      importedCollections: payload.collections.length,
      settingsRestored: true,
    };
  }

  // Merge mode
  const existingCols = await db.getAll('collections');
  const existingColIds = new Set(existingCols.map((c) => c.id));
  const existingColNames = new Map(existingCols.map((c) => [c.name.toLowerCase(), c.id]));
  const collectionIdRemap = new Map<string, string>();
  let importedCollections = 0;

  const colTx = db.transaction('collections', 'readwrite');
  for (const col of payload.collections) {
    const byName = existingColNames.get(col.name.toLowerCase());
    if (byName) {
      collectionIdRemap.set(col.id, byName);
      continue;
    }
    const targetId = existingColIds.has(col.id) ? createId('col') : col.id;
    collectionIdRemap.set(col.id, targetId);
    await colTx.store.put({
      ...col,
      id: targetId,
      sortIndex: existingCols.length + importedCollections,
    });
    importedCollections++;
  }
  await colTx.done;

  const existingSites = await db.getAll('websites');
  const existingSignature = new Set(
    existingSites.map((s) => `${s.name.trim().toLowerCase()}::${(s.launchUrl || s.url).toLowerCase()}`),
  );
  const existingSiteIds = new Set(existingSites.map((s) => s.id));

  let importedWebsites = 0;
  let skippedDuplicates = 0;

  const siteTx = db.transaction('websites', 'readwrite');
  for (const site of payload.websites) {
    const sig = `${site.name.trim().toLowerCase()}::${(site.launchUrl || site.url).toLowerCase()}`;
    if (skipDuplicates && existingSignature.has(sig)) {
      skippedDuplicates++;
      continue;
    }
    const newId = existingSiteIds.has(site.id) ? createId('site') : site.id;
    const remappedCollections = site.collectionIds.map((cid) => collectionIdRemap.get(cid) ?? cid);
    await siteTx.store.put({
      ...site,
      id: newId,
      collectionIds: remappedCollections,
      sortIndex: existingSites.length + importedWebsites,
    });
    existingSignature.add(sig);
    importedWebsites++;
  }
  await siteTx.done;

  return {
    importedWebsites,
    skippedDuplicates,
    importedCollections,
    settingsRestored: false,
  };
}

export async function estimateStorageUsage(): Promise<{
  usedBytes: number;
  quotaBytes: number | null;
  serializedBytes: number;
}> {
  const snapshot = await loadWorkspaceSnapshot();
  const serializedBytes = new Blob([JSON.stringify(snapshot)]).size;

  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usedBytes: est.usage && est.usage > 0 ? est.usage : serializedBytes,
        quotaBytes: est.quota ?? null,
        serializedBytes,
      };
    } catch {
      // Fallback below
    }
  }

  return {
    usedBytes: serializedBytes,
    quotaBytes: null,
    serializedBytes,
  };
}

export function generateSyntheticWebsites(count: number, startingSortIndex = 0): WebsiteEntry[] {
  const categories: WebsiteEntry['category'][] = [
    'productivity',
    'media',
    'music',
    'ai',
    'developer',
    'social',
    'communication',
    'news',
    'finance',
    'personal',
  ];
  const sampleDomains = [
    'open.spotify.com',
    'music.youtube.com',
    'youtube.com',
    'chatgpt.com',
    'github.com',
    'wikipedia.org',
    'reddit.com',
    'discord.com',
    'notion.so',
    'drive.google.com',
  ];

  const entries: WebsiteEntry[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const baseDomain = sampleDomains[i % sampleDomains.length];
    const url = `https://${baseDomain}/workspace-${i + 1}`;
    const info = inspectWebsiteUrl(url, { fetchRemoteFavicons: false });
    const createdIso = new Date(now - (count - i) * 60_000).toISOString();

    entries.push({
      id: createId(`bench_${i}`),
      name: `${info.suggestedName} #${i + 1}`,
      url,
      launchUrl: url,
      domain: info.domain,
      description: `Configured workspace entry #${i + 1} for ${info.domain}`,
      category: categories[i % categories.length],
      collectionIds: i % 3 === 0 ? ['col_daily'] : i % 3 === 1 ? ['col_media'] : ['col_work'],
      iconType: 'monogram',
      iconMonogram: info.monogram,
      iconGlyph: info.glyph,
      iconBackground: info.iconBackground,
      accentColor: info.accentColor,
      isFavorite: i < 8,
      openMode: 'smart',
      attemptEmbed: info.embedCompatibility.likelyEmbeddable,
      externalNavigation: 'new-tab',
      keepAwake: false,
      stripTrackingParams: true,
      notes: '',
      sortIndex: startingSortIndex + i,
      openCount: i % 5,
      createdAt: createdIso,
      updatedAt: createdIso,
      lastOpenedAt: i % 4 === 0 ? createdIso : null,
      lastEmbedStatus: info.embedCompatibility.likelyEmbeddable ? 'supported' : 'blocked',
    });
  }

  return entries;
}
