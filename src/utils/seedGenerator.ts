import type { Collection, WebsiteEntry } from '../types/domain';
import { createDefaultIconConfig, discoverWebsiteMetadata } from './metadata';

export interface StarterPreset {
  name: string;
  url: string;
  category: string;
  description: string;
  glyph?: string;
}

/**
 * Optional quick-pick examples shown in Onboarding and Step 1 of Add Website.
 * This workspace is music-only, so the starters are music services.
 * Users can still add ANY arbitrary URL; these are purely optional 1-tap conveniences.
 */
export const OPTIONAL_STARTER_EXAMPLES: StarterPreset[] = [
  {
    name: 'Spotify',
    url: 'https://open.spotify.com',
    category: 'Media & Music',
    description: 'Music streaming, albums, and personal playlists.',
  },
  {
    name: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'Media & Music',
    description: 'Videos, channels, and creator subscriptions.',
  },
  {
    name: 'SoundCloud',
    url: 'https://soundcloud.com',
    category: 'Media & Music',
    description: 'Independent artists, mixes, and underground releases.',
  },
];

/**
 * General-purpose starters that earlier versions pre-filled the library with.
 * They are no longer offered, and any that are still sitting untouched in an
 * existing library are removed on startup (see `isUntouchedRetiredStarter`).
 */
export const RETIRED_STARTER_EXAMPLES: StarterPreset[] = [
  {
    name: 'Wikipedia',
    url: 'https://en.wikipedia.org',
    category: 'Reading & Reference',
    description: 'Encyclopedia reference — supports direct embedded app viewing.',
  },
  {
    name: 'YouTube Music',
    url: 'https://music.youtube.com',
    category: 'Media & Music',
    description: 'Dedicated music player, radio mixes, and albums.',
  },
  {
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    category: 'AI & Research',
    description: 'AI assistant for writing, coding, and synthesis.',
  },
  {
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org',
    category: 'Developer Tools',
    description: 'Web standards reference — supports embedded viewing.',
  },
  {
    name: 'Gmail',
    url: 'https://mail.google.com/mail/u/0/',
    category: 'Productivity',
    description: 'Primary inbox — add /u/1/ as a duplicate entry for a second account.',
  },
  {
    name: 'Reddit',
    url: 'https://www.reddit.com',
    category: 'Social & Chat',
    description: 'Communities, discussions, and topic feeds.',
  },
  {
    name: 'Discord',
    url: 'https://discord.com/app',
    category: 'Social & Chat',
    description: 'Servers, channels, and direct messages.',
  },
  {
    name: 'Excalidraw',
    url: 'https://excalidraw.com',
    category: 'Design & Creative',
    description: 'Infinite whiteboard — great inside Embedded App View.',
  },
];

/**
 * True only for a library entry that is still byte-for-byte the retired starter
 * it was created from (same name, URL and description, no personal notes).
 * Anything the user renamed, re-described, or annotated is left alone.
 */
export function isUntouchedRetiredStarter(entry: WebsiteEntry): boolean {
  return RETIRED_STARTER_EXAMPLES.some((preset) => {
    const meta = discoverWebsiteMetadata(preset.url, false);
    return (
      meta !== null &&
      entry.url === meta.normalizedUrl &&
      entry.name === preset.name &&
      entry.description === preset.description &&
      entry.notes.trim() === ''
    );
  });
}

export function createStarterEntryFromPreset(
  preset: StarterPreset,
  sortOrder: number,
  probeOriginFavicons = true,
): WebsiteEntry {
  const now = new Date().toISOString();
  const meta = discoverWebsiteMetadata(preset.url, probeOriginFavicons)!;

  return {
    id: crypto.randomUUID(),
    name: preset.name,
    url: meta.normalizedUrl,
    launchUrl: meta.normalizedUrl,
    domain: meta.domain,
    description: preset.description,
    category: preset.category,
    collectionIds: [],
    isFavorite: sortOrder < 3,
    icon: createDefaultIconConfig(meta, probeOriginFavicons),
    openMode: meta.recommendedOpenMode,
    embedPolicy: 'auto',
    embedStatus: meta.frameAssessment.likelyBlocked ? 'blocked' : 'unknown',
    zoomLevel: 100,
    keepAwake: preset.category === 'Media & Music',
    stripReferrer: true,
    notes: '',
    sortOrder,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: null,
    openCount: 0,
  };
}

export function createDefaultCollections(): Collection[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'col-media',
      name: 'Music',
      description: 'Spotify, YouTube, SoundCloud, and anywhere else you listen.',
      icon: 'Headphones',
      color: '#10B981',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * Generates N synthetic website configurations (default 100+) to verify and benchmark
 * SiteDeck's performance, search, sorting, and rendering at scale.
 */
export function generateScaleBenchmarkEntries(
  count = 100,
  startOrder = 0,
): WebsiteEntry[] {
  const categories = [
    'Productivity',
    'Media & Music',
    'AI & Research',
    'Developer Tools',
    'Reading & Reference',
    'Design & Creative',
    'Finance & Admin',
    'Utilities',
  ];
  const prefixes = [
    'Atlas',
    'Pulse',
    'Nova',
    'Chronicle',
    'Vertex',
    'Prism',
    'Horizon',
    'Lumen',
    'Echo',
    'Orbit',
    'Stratos',
    'Vector',
  ];
  const suffixes = [
    'Docs',
    'Studio',
    'Player',
    'Cloud',
    'Notes',
    'Board',
    'Reader',
    'Metrics',
    'Desk',
    'Hub',
  ];

  const entries: WebsiteEntry[] = [];
  const baseTime = Date.now();

  for (let i = 0; i < count; i++) {
    const prefix = prefixes[i % prefixes.length];
    const suffix = suffixes[Math.floor(i / prefixes.length) % suffixes.length];
    const indexNum = i + 1;
    const domain = `${prefix.toLowerCase()}-${suffix.toLowerCase()}-${indexNum}.example.org`;
    const url = `https://${domain}/workspace`;
    const meta = discoverWebsiteMetadata(url, false)!;
    const category = categories[i % categories.length];
    const ts = new Date(baseTime - i * 60_000).toISOString();

    entries.push({
      id: `benchmark-${crypto.randomUUID()}`,
      name: `${prefix} ${suffix} ${indexNum}`,
      url,
      launchUrl: url,
      domain,
      description: `Scale benchmark web app #${indexNum} in ${category}.`,
      category,
      collectionIds: [],
      isFavorite: i < 6,
      icon: {
        type: 'monogram',
        value: `${prefix[0]}${suffix[0]}`,
        candidates: [],
        background: meta.suggestedBackground,
        accentColor: meta.suggestedAccent,
        monogram: `${prefix[0]}${suffix[0]}`,
      },
      openMode: 'embedded',
      embedPolicy: 'auto',
      embedStatus: 'unknown',
      zoomLevel: 100,
      keepAwake: false,
      stripReferrer: true,
      notes: '',
      sortOrder: startOrder + i,
      createdAt: ts,
      updatedAt: ts,
      lastOpenedAt: i % 4 === 0 ? ts : null,
      openCount: i % 7,
      isBenchmarkSample: true,
    });
  }

  return entries;
}
