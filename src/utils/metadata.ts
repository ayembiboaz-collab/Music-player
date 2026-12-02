import type { OpenMode, WebsiteIconConfig } from '../types/domain';
import { assessFrameCompatibility, validateAndNormalizeUrl } from './url';

export interface DiscoveredSiteMetadata {
  normalizedUrl: string;
  origin: string;
  domain: string;
  suggestedName: string;
  suggestedCategory: string;
  suggestedDescription: string;
  suggestedAccent: string;
  suggestedBackground: string;
  monogram: string;
  faviconUrl: string;
  faviconCandidates: string[];
  recommendedOpenMode: OpenMode;
  frameAssessment: {
    likelyBlocked: boolean;
    reason?: string;
    embedHint?: string;
  };
}

export const WEBSITE_CATEGORIES = [
  'Productivity',
  'Media & Music',
  'AI & Research',
  'Social & Chat',
  'Developer Tools',
  'Reading & Reference',
  'Finance & Admin',
  'Design & Creative',
  'Utilities',
  'Personal',
] as const;

export const ICON_COLOR_PRESETS = [
  { name: 'Ocean Glass', accent: '#0EA5E9', bg: 'linear-gradient(135deg, #0284C7 0%, #2563EB 100%)' },
  { name: 'Sapphire', accent: '#3B82F6', bg: 'linear-gradient(135deg, #1D4ED8 0%, #4F46E5 100%)' },
  { name: 'Violet Aurora', accent: '#8B5CF6', bg: 'linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)' },
  { name: 'Emerald Mist', accent: '#10B981', bg: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)' },
  { name: 'Amber Sun', accent: '#F59E0B', bg: 'linear-gradient(135deg, #D97706 0%, #EA580C 100%)' },
  { name: 'Crimson Rose', accent: '#F43F5E', bg: 'linear-gradient(135deg, #E11D48 0%, #DB2777 100%)' },
  { name: 'Cyan Pulse', accent: '#06B6D4', bg: 'linear-gradient(135deg, #0891B2 0%, #0284C7 100%)' },
  { name: 'Obsidian Slate', accent: '#64748B', bg: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)' },
] as const;

interface DomainHint {
  title: string;
  category: string;
  accent: string;
  bg: string;
  description: string;
}

/**
 * Optional recognition hints to enrich UX when a user enters a well-known domain.
 * SiteDeck works with ANY valid HTTP/HTTPS URL — unrecognized domains derive clean
 * human-readable names, origin icon candidates, and deterministic color palettes automatically.
 */
const DOMAIN_RECOGNITION_HINTS: Record<string, DomainHint> = {
  'open.spotify.com': {
    title: 'Spotify',
    category: 'Media & Music',
    accent: '#10B981',
    bg: 'linear-gradient(135deg, #059669 0%, #16A34A 100%)',
    description: 'Music streaming, albums, and curated playlists.',
  },
  'spotify.com': {
    title: 'Spotify',
    category: 'Media & Music',
    accent: '#10B981',
    bg: 'linear-gradient(135deg, #059669 0%, #16A34A 100%)',
    description: 'Music streaming and audio library.',
  },
  'music.youtube.com': {
    title: 'YouTube Music',
    category: 'Media & Music',
    accent: '#F43F5E',
    bg: 'linear-gradient(135deg, #E11D48 0%, #9F1239 100%)',
    description: 'Dedicated music streaming, mixes, and live performances.',
  },
  'youtube.com': {
    title: 'YouTube',
    category: 'Media & Music',
    accent: '#EF4444',
    bg: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
    description: 'Videos, channels, subscriptions, and creators.',
  },
  'soundcloud.com': {
    title: 'SoundCloud',
    category: 'Media & Music',
    accent: '#F97316',
    bg: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)',
    description: 'Independent artists, mixes, and underground releases.',
  },
  'netflix.com': {
    title: 'Netflix',
    category: 'Media & Music',
    accent: '#E11D48',
    bg: 'linear-gradient(135deg, #991B1B 0%, #111827 100%)',
    description: 'Films, series, and streaming cinema.',
  },
  'discord.com': {
    title: 'Discord',
    category: 'Social & Chat',
    accent: '#6366F1',
    bg: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
    description: 'Communities, voice channels, and direct messaging.',
  },
  'reddit.com': {
    title: 'Reddit',
    category: 'Social & Chat',
    accent: '#F97316',
    bg: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)',
    description: 'Discussion communities, forums, and news threads.',
  },
  'mail.google.com': {
    title: 'Gmail',
    category: 'Productivity',
    accent: '#EF4444',
    bg: 'linear-gradient(135deg, #EA580C 0%, #DC2626 100%)',
    description: 'Email inbox, labels, and communications.',
  },
  'drive.google.com': {
    title: 'Google Drive',
    category: 'Productivity',
    accent: '#0EA5E9',
    bg: 'linear-gradient(135deg, #0284C7 0%, #059669 100%)',
    description: 'Cloud storage, shared folders, and documents.',
  },
  'chatgpt.com': {
    title: 'ChatGPT',
    category: 'AI & Research',
    accent: '#10B981',
    bg: 'linear-gradient(135deg, #0F766E 0%, #1E293B 100%)',
    description: 'Conversational AI workspace and research assistant.',
  },
  'claude.ai': {
    title: 'Claude',
    category: 'AI & Research',
    accent: '#F59E0B',
    bg: 'linear-gradient(135deg, #D97706 0%, #78350F 100%)',
    description: 'AI reasoning, writing, and analysis workspace.',
  },
  'github.com': {
    title: 'GitHub',
    category: 'Developer Tools',
    accent: '#64748B',
    bg: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
    description: 'Repositories, pull requests, actions, and code review.',
  },
  'wikipedia.org': {
    title: 'Wikipedia',
    category: 'Reading & Reference',
    accent: '#64748B',
    bg: 'linear-gradient(135deg, #334155 0%, #475569 100%)',
    description: 'Free encyclopedia — supports embedded app viewing.',
  },
  'en.wikipedia.org': {
    title: 'Wikipedia',
    category: 'Reading & Reference',
    accent: '#64748B',
    bg: 'linear-gradient(135deg, #334155 0%, #475569 100%)',
    description: 'Free encyclopedia — supports embedded app viewing.',
  },
  'developer.mozilla.org': {
    title: 'MDN Web Docs',
    category: 'Developer Tools',
    accent: '#0EA5E9',
    bg: 'linear-gradient(135deg, #0369A1 0%, #1E293B 100%)',
    description: 'Web platform documentation and API references.',
  },
  'excalidraw.com': {
    title: 'Excalidraw',
    category: 'Design & Creative',
    accent: '#8B5CF6',
    bg: 'linear-gradient(135deg, #6D28D9 0%, #4F46E5 100%)',
    description: 'Collaborative whiteboard and hand-drawn diagrams.',
  },
};

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function deriveHumanSiteTitle(domain: string, pathname = '/'): string {
  const cleanHost = domain.toLowerCase().replace(/^www\./, '');
  const accountMatch = pathname.match(/\/u\/(\d+)/);
  const accountNum = accountMatch ? Number(accountMatch[1]) : null;
  const accountSuffix =
    accountNum !== null && accountNum > 0 ? ` (Account ${accountNum + 1})` : '';

  if (DOMAIN_RECOGNITION_HINTS[cleanHost]) {
    return `${DOMAIN_RECOGNITION_HINTS[cleanHost].title}${accountSuffix}`;
  }

  const parts = cleanHost.split('.');
  // e.g. app.linear.app -> Linear, music.example.co.uk -> Music Example
  const commonTlds = new Set([
    'com',
    'org',
    'net',
    'io',
    'app',
    'dev',
    'ai',
    'co',
    'uk',
    'au',
    'edu',
    'gov',
    'me',
    'ing',
    'so',
  ]);
  const meaningful = parts.filter((p, idx) => idx === 0 || !commonTlds.has(p));
  const primaryParts =
    meaningful.length > 1 && ['app', 'open', 'my', 'portal'].includes(meaningful[0])
      ? meaningful.slice(1)
      : meaningful.slice(0, 2);

  const baseTitle = primaryParts
    .map((segment) =>
      segment
        .split(/[-_]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' '),
    )
    .join(' ');

  return `${baseTitle || cleanHost}${accountSuffix}`;
}

export function deriveMonogram(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  if (!cleaned) return 'SD';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

/**
 * Discovers metadata and icon candidates locally & directly from the target origin.
 * Privacy guarantee: Never transmits the user's URL to third-party scraping proxies
 * or external favicon-tracking services.
 */
export function discoverWebsiteMetadata(
  rawUrl: string,
  probeOriginFavicons = true,
): DiscoveredSiteMetadata | null {
  const validation = validateAndNormalizeUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl || !validation.origin || !validation.domain) {
    return null;
  }

  const { normalizedUrl, origin, domain, pathname = '/' } = validation;
  const hint = DOMAIN_RECOGNITION_HINTS[domain];
  const preset = ICON_COLOR_PRESETS[hashString(domain) % ICON_COLOR_PRESETS.length];

  const suggestedName = deriveHumanSiteTitle(domain, pathname);
  const monogram = deriveMonogram(suggestedName);
  const frameAssessment = assessFrameCompatibility(normalizedUrl);

  const faviconCandidates = probeOriginFavicons
    ? [`${origin}/apple-touch-icon.png`, `${origin}/favicon.ico`]
    : [];

  return {
    normalizedUrl,
    origin,
    domain,
    suggestedName,
    suggestedCategory: hint?.category ?? 'Productivity',
    suggestedDescription: hint?.description ?? '',
    suggestedAccent: hint?.accent ?? preset.accent,
    suggestedBackground: hint?.bg ?? preset.bg,
    monogram,
    faviconUrl: faviconCandidates[0] ?? '',
    faviconCandidates,
    recommendedOpenMode: frameAssessment.likelyBlocked ? 'new-tab' : 'embedded',
    frameAssessment,
  };
}

export function createDefaultIconConfig(
  meta: DiscoveredSiteMetadata,
  probeOriginFavicons = true,
): WebsiteIconConfig {
  if (probeOriginFavicons && meta.faviconCandidates.length > 0) {
    return {
      type: 'favicon',
      value: meta.faviconCandidates[0],
      candidates: meta.faviconCandidates,
      background: meta.suggestedBackground,
      accentColor: meta.suggestedAccent,
      monogram: meta.monogram,
    };
  }

  return {
    type: 'monogram',
    value: meta.monogram,
    candidates: [],
    background: meta.suggestedBackground,
    accentColor: meta.suggestedAccent,
    monogram: meta.monogram,
  };
}
