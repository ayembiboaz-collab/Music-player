import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ActivityRecord,
  AppSettings,
  Collection,
  SiteDeckBackupPayload,
  WebsiteEntry,
} from '../types/domain';
import { validateAndNormalizeUrl } from '../utils/url';

const DB_NAME = 'sitedeck-workspace-db';
const DB_VERSION = 2;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  // General
  workspaceName: 'Personal Deck',
  locale: 'en-AU',
  defaultOpenMode: 'embedded',
  confirmBeforeDelete: true,
  showWelcomeBanner: true,
  onboardingCompleted: false,
  showInstallBanner: true,
  starterServicesSeeded: false,

  // Appearance
  theme: 'system',
  accentColor: 'ocean',
  viewMode: 'large-grid',
  iconStyle: 'squircle',
  motionPreference: 'system',
  reduceTransparency: false,
  sidebarCollapsed: false,

  // Library
  defaultSort: 'manual',
  groupFavoritesFirst: true,
  showDescriptions: true,
  showDomainBadges: true,
  showActivityIndicators: true,

  // Browser & Viewer
  embedFallbackTimeoutMs: 4500,
  popupWidth: 1200,
  popupHeight: 800,
  autoCollapseToolbar: false,
  globalKeepAwake: false,

  // Privacy & Security
  stripReferrerByDefault: true,
  sandboxEmbeddedFrames: false,
  probeOriginFavicons: true,
  recordLaunchHistory: true,
};

interface SiteDeckDBSchema extends DBSchema {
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
  activity: {
    key: string;
    value: ActivityRecord;
    indexes: {
      'by-timestamp': string;
    };
  };
  kv: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<SiteDeckDBSchema>> | null = null;

/**
 * Opens the IndexedDB workspace with explicit versioned schema migration support (v1 -> v2).
 */
export function getDatabase(): Promise<IDBPDatabase<SiteDeckDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<SiteDeckDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const siteStore = db.createObjectStore('websites', { keyPath: 'id' });
          siteStore.createIndex('by-domain', 'domain');
          siteStore.createIndex('by-sort', 'sortOrder');

          const colStore = db.createObjectStore('collections', { keyPath: 'id' });
          colStore.createIndex('by-sort', 'sortOrder');

          db.createObjectStore('kv');
        }
        if (oldVersion < 2) {
          if (!db.objectStoreNames.contains('activity')) {
            const actStore = db.createObjectStore('activity', { keyPath: 'id' });
            actStore.createIndex('by-timestamp', 'timestamp');
          }
        }
      },
    });
  }
  return dbPromise;
}

/** Used in automated tests to reset connection state between isolated test runs */
export async function resetDatabaseConnectionForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export async function loadAllWorkspaceData(): Promise<{
  websites: WebsiteEntry[];
  collections: Collection[];
  activity: ActivityRecord[];
  settings: AppSettings;
  hasLocalSnapshot: boolean;
}> {
  const db = await getDatabase();
  const [websites, collections, activity, storedSettings, snapshot] = await Promise.all([
    db.getAll('websites'),
    db.getAll('collections'),
    db.getAll('activity'),
    db.get('kv', 'settings'),
    db.get('kv', 'local-snapshot'),
  ]);

  // Migrate any older website records lacking newer v2 fields safely
  const normalizedWebsites = websites.map((site, idx) => ({
    ...site,
    launchUrl: site.launchUrl || site.url,
    collectionIds: Array.isArray(site.collectionIds) ? site.collectionIds : [],
    embedPolicy: site.embedPolicy ?? 'auto',
    embedStatus: site.embedStatus ?? 'unknown',
    zoomLevel: typeof site.zoomLevel === 'number' ? site.zoomLevel : 100,
    keepAwake: Boolean(site.keepAwake),
    stripReferrer: site.stripReferrer ?? true,
    notes: site.notes ?? '',
    sortOrder: typeof site.sortOrder === 'number' ? site.sortOrder : idx,
    openCount: typeof site.openCount === 'number' ? site.openCount : 0,
  }));

  const mergedSettings: AppSettings = {
    ...DEFAULT_APP_SETTINGS,
    ...(typeof storedSettings === 'object' && storedSettings !== null
      ? (storedSettings as Partial<AppSettings>)
      : {}),
  };

  activity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  collections.sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    websites: normalizedWebsites,
    collections,
    activity,
    settings: mergedSettings,
    hasLocalSnapshot: Boolean(snapshot),
  };
}

export async function saveSettingsToDB(settings: AppSettings): Promise<void> {
  const db = await getDatabase();
  await db.put('kv', settings, 'settings');
}

export async function putWebsiteToDB(entry: WebsiteEntry): Promise<void> {
  const db = await getDatabase();
  await db.put('websites', entry);
}

export async function putManyWebsitesToDB(entries: WebsiteEntry[]): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction('websites', 'readwrite');
  await Promise.all([...entries.map((entry) => tx.store.put(entry)), tx.done]);
}

export async function deleteWebsiteFromDB(id: string): Promise<void> {
  const db = await getDatabase();
  await db.delete('websites', id);
}

export async function deleteManyWebsitesFromDB(ids: string[]): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction('websites', 'readwrite');
  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
}

export async function putCollectionToDB(collection: Collection): Promise<void> {
  const db = await getDatabase();
  await db.put('collections', collection);
}

export async function putManyCollectionsToDB(collections: Collection[]): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction('collections', 'readwrite');
  await Promise.all([...collections.map((c) => tx.store.put(c)), tx.done]);
}

export async function deleteCollectionFromDB(collectionId: string): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction(['collections', 'websites'], 'readwrite');
  await tx.objectStore('collections').delete(collectionId);
  const allSites = await tx.objectStore('websites').getAll();
  for (const site of allSites) {
    if (site.collectionIds.includes(collectionId)) {
      await tx.objectStore('websites').put({
        ...site,
        collectionIds: site.collectionIds.filter((id) => id !== collectionId),
        updatedAt: new Date().toISOString(),
      });
    }
  }
  await tx.done;
}

export async function recordActivityInDB(
  record: ActivityRecord,
  maxRecords = 150,
): Promise<ActivityRecord[]> {
  const db = await getDatabase();
  await db.put('activity', record);
  const all = await db.getAll('activity');
  all.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  if (all.length > maxRecords) {
    const stale = all.slice(maxRecords);
    const tx = db.transaction('activity', 'readwrite');
    await Promise.all([...stale.map((r) => tx.store.delete(r.id)), tx.done]);
    return all.slice(0, maxRecords);
  }
  return all;
}

export async function clearActivityHistoryInDB(): Promise<void> {
  const db = await getDatabase();
  await db.clear('activity');
}

export async function clearAllWorkspaceDataInDB(): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction(['websites', 'collections', 'activity', 'kv'], 'readwrite');
  await Promise.all([
    tx.objectStore('websites').clear(),
    tx.objectStore('collections').clear(),
    tx.objectStore('activity').clear(),
    tx.objectStore('kv').clear(),
    tx.done,
  ]);
}

export function buildBackupPayload(
  websites: WebsiteEntry[],
  collections: Collection[],
  settings: AppSettings,
): SiteDeckBackupPayload {
  // Explicitly strip transient/benchmark flags if unneeded and NEVER export credentials (none exist)
  const sanitizedWebsites = websites
    .filter((site) => validateAndNormalizeUrl(site.url).valid)
    .map((site) => ({ ...site }));

  return {
    schemaVersion: 2,
    app: 'SiteDeck',
    exportedAt: new Date().toISOString(),
    websites: sanitizedWebsites,
    collections: collections.map((c) => ({ ...c })),
    settings: { ...settings },
  };
}

export async function saveQuickLocalSnapshot(payload: SiteDeckBackupPayload): Promise<void> {
  const db = await getDatabase();
  await db.put('kv', payload, 'local-snapshot');
}

export async function loadQuickLocalSnapshot(): Promise<SiteDeckBackupPayload | null> {
  const db = await getDatabase();
  const raw = await db.get('kv', 'local-snapshot');
  if (!raw || typeof raw !== 'object') return null;
  return raw as SiteDeckBackupPayload;
}

export interface ImportSummary {
  addedWebsites: number;
  skippedDuplicateWebsites: number;
  addedCollections: number;
}

/**
 * Imports a validated backup payload in either 'merge' (with duplicate detection by
 * normalized launchUrl + case-insensitive name) or 'replace' mode.
 */
export async function applyBackupImportToDB(
  payload: {
    websites: WebsiteEntry[];
    collections: Collection[];
    settings?: Partial<AppSettings>;
  },
  mode: 'merge' | 'replace',
  currentSettings: AppSettings,
): Promise<ImportSummary> {
  const db = await getDatabase();

  if (mode === 'replace') {
    const tx = db.transaction(['websites', 'collections', 'kv'], 'readwrite');
    await tx.objectStore('websites').clear();
    await tx.objectStore('collections').clear();

    for (const col of payload.collections) {
      await tx.objectStore('collections').put(col);
    }
    for (const site of payload.websites) {
      await tx.objectStore('websites').put(site);
    }

    const nextSettings: AppSettings = {
      ...DEFAULT_APP_SETTINGS,
      ...currentSettings,
      ...(payload.settings ?? {}),
      onboardingCompleted: true,
    };
    await tx.objectStore('kv').put(nextSettings, 'settings');
    await tx.done;

    return {
      addedWebsites: payload.websites.length,
      skippedDuplicateWebsites: 0,
      addedCollections: payload.collections.length,
    };
  }

  // Merge mode with intelligent duplicate detection
  const existingWebsites = await db.getAll('websites');
  const existingCollections = await db.getAll('collections');

  const collectionIdRemap = new Map<string, string>();
  const existingColByName = new Map(
    existingCollections.map((c) => [c.name.trim().toLowerCase(), c]),
  );

  let addedCollections = 0;
  const collectionsToPut: Collection[] = [];
  for (const incomingCol of payload.collections) {
    const key = incomingCol.name.trim().toLowerCase();
    const match = existingColByName.get(key);
    if (match) {
      collectionIdRemap.set(incomingCol.id, match.id);
    } else {
      const id = existingCollections.some((c) => c.id === incomingCol.id)
        ? crypto.randomUUID()
        : incomingCol.id;
      collectionIdRemap.set(incomingCol.id, id);
      collectionsToPut.push({
        ...incomingCol,
        id,
        sortOrder: existingCollections.length + addedCollections,
      });
      addedCollections++;
    }
  }

  // Note: SiteDeck intentionally supports duplicate domain entries when names OR launchUrls differ
  // (e.g. "Spotify Personal" vs "Spotify Work"). An entry is treated as an exact duplicate during
  // merge only if BOTH its normalized launchUrl AND case-insensitive name already exist.
  const signatureSet = new Set(
    existingWebsites.map(
      (s) => `${s.launchUrl.trim().toLowerCase()}::${s.name.trim().toLowerCase()}`,
    ),
  );

  let addedWebsites = 0;
  let skippedDuplicateWebsites = 0;
  const websitesToPut: WebsiteEntry[] = [];

  for (const incomingSite of payload.websites) {
    const sig = `${incomingSite.launchUrl.trim().toLowerCase()}::${incomingSite.name.trim().toLowerCase()}`;
    if (signatureSet.has(sig)) {
      skippedDuplicateWebsites++;
      continue;
    }
    signatureSet.add(sig);
    const id = existingWebsites.some((s) => s.id === incomingSite.id)
      ? crypto.randomUUID()
      : incomingSite.id;
    const remappedColIds = incomingSite.collectionIds.map(
      (cid) => collectionIdRemap.get(cid) ?? cid,
    );

    websitesToPut.push({
      ...incomingSite,
      id,
      collectionIds: remappedColIds,
      sortOrder: existingWebsites.length + addedWebsites,
    });
    addedWebsites++;
  }

  const tx = db.transaction(['websites', 'collections'], 'readwrite');
  for (const col of collectionsToPut) {
    await tx.objectStore('collections').put(col);
  }
  for (const site of websitesToPut) {
    await tx.objectStore('websites').put(site);
  }
  await tx.done;

  return {
    addedWebsites,
    skippedDuplicateWebsites,
    addedCollections,
  };
}
