import type { SortOrder, WebsiteCategory, WebsiteEntry } from '../types/models';

export interface LibraryFilterState {
  query: string;
  category: WebsiteCategory | 'all';
  collectionId: string | 'all';
  favoritesOnly?: boolean;
  recentOnly?: boolean;
  sortOrder: SortOrder;
}

export function filterAndSortWebsites(
  websites: WebsiteEntry[],
  filters: LibraryFilterState,
): WebsiteEntry[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = websites.filter((site) => {
    if (filters.favoritesOnly && !site.isFavorite) return false;
    if (filters.recentOnly && !site.lastOpenedAt) return false;
    if (filters.category !== 'all' && site.category !== filters.category) return false;
    if (filters.collectionId !== 'all' && !site.collectionIds.includes(filters.collectionId)) {
      return false;
    }

    if (q) {
      const haystack = [
        site.name,
        site.domain,
        site.url,
        site.description,
        site.category,
        site.notes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];

  switch (filters.sortOrder) {
    case 'alphabetical':
      sorted.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      break;
    case 'recent-opened':
      sorted.sort((a, b) => {
        if (!a.lastOpenedAt && !b.lastOpenedAt) return a.sortIndex - b.sortIndex;
        if (!a.lastOpenedAt) return 1;
        if (!b.lastOpenedAt) return -1;
        return b.lastOpenedAt.localeCompare(a.lastOpenedAt);
      });
      break;
    case 'recent-added':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'manual':
    default:
      sorted.sort((a, b) => a.sortIndex - b.sortIndex);
      break;
  }

  return sorted;
}

export const CATEGORY_LABELS: Record<WebsiteCategory, string> = {
  media: 'Media & Video',
  music: 'Music & Audio',
  social: 'Social',
  productivity: 'Productivity',
  ai: 'AI & Research',
  developer: 'Developer',
  communication: 'Communication',
  finance: 'Finance',
  shopping: 'Shopping',
  news: 'News & Reading',
  personal: 'Personal',
  other: 'Utilities & Other',
};
