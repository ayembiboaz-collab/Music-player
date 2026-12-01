import type { SortMode, WebsiteEntry } from '../types/domain';

export interface LibraryFilterOptions {
  searchQuery?: string;
  collectionId?: string | null;
  category?: string | null;
  favoritesOnly?: boolean;
  recentOnly?: boolean;
  sortMode: SortMode;
  groupFavoritesFirst?: boolean;
}

export function filterAndSortWebsites(
  websites: WebsiteEntry[],
  options: LibraryFilterOptions,
): WebsiteEntry[] {
  const query = (options.searchQuery ?? '').trim().toLowerCase();

  const filtered = websites.filter((site) => {
    if (options.favoritesOnly && !site.isFavorite) return false;
    if (options.recentOnly && !site.lastOpenedAt) return false;
    if (options.collectionId && !site.collectionIds.includes(options.collectionId)) {
      return false;
    }
    if (options.category && options.category !== 'All' && site.category !== options.category) {
      return false;
    }
    if (query) {
      const matchesName = site.name.toLowerCase().includes(query);
      const matchesDomain = site.domain.toLowerCase().includes(query);
      const matchesDesc = site.description.toLowerCase().includes(query);
      const matchesCategory = site.category.toLowerCase().includes(query);
      const matchesNotes = site.notes.toLowerCase().includes(query);
      if (!matchesName && !matchesDomain && !matchesDesc && !matchesCategory && !matchesNotes) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (options.groupFavoritesFirst && options.sortMode !== 'manual') {
      if (a.isFavorite !== b.isFavorite) {
        return a.isFavorite ? -1 : 1;
      }
    }

    switch (options.sortMode) {
      case 'alphabetical':
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      case 'recent-opened': {
        if (a.lastOpenedAt && b.lastOpenedAt) {
          return b.lastOpenedAt.localeCompare(a.lastOpenedAt);
        }
        if (a.lastOpenedAt) return -1;
        if (b.lastOpenedAt) return 1;
        return a.sortOrder - b.sortOrder;
      }
      case 'recent-added':
        return b.createdAt.localeCompare(a.createdAt);
      case 'most-used':
        if (b.openCount !== a.openCount) {
          return b.openCount - a.openCount;
        }
        return a.name.localeCompare(b.name);
      case 'manual':
      default:
        return a.sortOrder - b.sortOrder;
    }
  });

  return sorted;
}

export function groupWebsitesByCategory(
  websites: WebsiteEntry[],
): Array<{ category: string; items: WebsiteEntry[] }> {
  const map = new Map<string, WebsiteEntry[]>();
  for (const site of websites) {
    const key = site.category || 'Uncategorized';
    const list = map.get(key);
    if (list) {
      list.push(site);
    } else {
      map.set(key, [site]);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([category, items]) => ({ category, items }));
}
