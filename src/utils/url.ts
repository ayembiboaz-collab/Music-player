import type { WebsiteCategory } from '../types/models';

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'ref_src',
  'mkt_tok',
]);

const DANGEROUS_SCHEMES = [
  'javascript:',
  'data:',
  'vbscript:',
  'file:',
  'blob:',
  'about:',
  'chrome:',
];

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  domain?: string;
  error?: string;
}

export function validateAndNormalizeUrl(
  rawInput: string,
  options?: { stripTracking?: boolean },
): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a website address.' };
  }

  const lower = trimmed.toLowerCase();
  for (const scheme of DANGEROUS_SCHEMES) {
    if (lower.startsWith(scheme)) {
      return {
        valid: false,
        error: `Unsafe URL scheme "${scheme.replace(':', '')}" is not allowed. Only HTTP and HTTPS websites are permitted.`,
      };
    }
  }

  // Reject any explicit non-http(s) scheme such as ftp:// or mailto:
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const proto = schemeMatch[1].toLowerCase();
    if (proto !== 'http' && proto !== 'https') {
      return {
        valid: false,
        error: `Unsupported protocol "${proto}:". Please use an http:// or https:// URL.`,
      };
    }
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { valid: false, error: 'Enter a valid web address such as https://open.spotify.com' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'URLs containing embedded credentials are rejected for security.',
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocalhost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);

  if (!hostname || (!isLocalhost && (!hostname.includes('.') || hostname.endsWith('.')))) {
    return {
      valid: false,
      error: 'Enter a complete domain name (for example, youtube.com or open.spotify.com).',
    };
  }

  parsed.hostname = hostname;

  if (options?.stripTracking) {
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
  }

  // Normalize bare root trailing slash consistently via URL serialization
  const normalizedUrl = parsed.toString();
  const displayDomain = hostname.replace(/^www\./, '');

  return {
    valid: true,
    normalizedUrl,
    domain: displayDomain,
  };
}

export function stripTrackingFromUrl(urlStr: string): string {
  const res = validateAndNormalizeUrl(urlStr, { stripTracking: true });
  return res.valid && res.normalizedUrl ? res.normalizedUrl : urlStr;
}

export interface SiteRecognitionInfo {
  suggestedName: string;
  domain: string;
  category: WebsiteCategory;
  accentColor: string;
  iconBackground: string;
  monogram: string;
  glyph: string;
  faviconCandidates: string[];
  embedCompatibility: {
    likelyEmbeddable: boolean;
    reason?: string;
    recommendedMode: 'smart' | 'new-tab' | 'embedded';
  };
}

interface KnownSiteCatalogItem {
  match: (host: string, path: string) => boolean;
  name: string;
  category: WebsiteCategory;
  accentColor: string;
  iconBackground: string;
  glyph: string;
  likelyEmbeddable: boolean;
  embedReason?: string;
}

const KNOWN_SITE_HINTS: KnownSiteCatalogItem[] = [
  {
    match: (h) => h === 'open.spotify.com' || h.endsWith('.spotify.com') || h === 'spotify.com',
    name: 'Spotify',
    category: 'music',
    accentColor: '#1db954',
    iconBackground: '#0f291e',
    glyph: 'music',
    likelyEmbeddable: false,
    embedReason:
      'Spotify Web Player requires top-level browser context for account sign-in and Widevine DRM audio playback (only /embed/ widgets allow framing).',
  },
  {
    match: (h) => h === 'music.youtube.com',
    name: 'YouTube Music',
    category: 'music',
    accentColor: '#ff0033',
    iconBackground: '#2b0b14',
    glyph: 'disc',
    likelyEmbeddable: false,
    embedReason:
      'YouTube Music sets X-Frame-Options: SAMEORIGIN and requires first-party Google cookies in a dedicated tab/window.',
  },
  {
    match: (h, p) => (h === 'youtube.com' || h.endsWith('.youtube.com')) && !p.startsWith('/embed/'),
    name: 'YouTube',
    category: 'media',
    accentColor: '#ff2d55',
    iconBackground: '#2c0d16',
    glyph: 'play',
    likelyEmbeddable: false,
    embedReason:
      'Full YouTube pages block cross-origin iframes via X-Frame-Options (unless using a /embed/ video URL). Direct launch opens the full experience cleanly.',
  },
  {
    match: (h) => h === 'netflix.com' || h.endsWith('.netflix.com'),
    name: 'Netflix',
    category: 'media',
    accentColor: '#e50914',
    iconBackground: '#26080b',
    glyph: 'tv',
    likelyEmbeddable: false,
    embedReason:
      'Netflix blocks iframe embedding via CSP frame-ancestors and requires top-level Encrypted Media Extensions (DRM).',
  },
  {
    match: (h) => h === 'discord.com' || h.endsWith('.discord.com'),
    name: 'Discord',
    category: 'communication',
    accentColor: '#5865f2',
    iconBackground: '#16193b',
    glyph: 'message',
    likelyEmbeddable: false,
    embedReason: 'Discord enforces CSP frame-ancestors restrictions to protect authenticated sessions.',
  },
  {
    match: (h) => h === 'reddit.com' || h.endsWith('.reddit.com'),
    name: 'Reddit',
    category: 'social',
    accentColor: '#ff4500',
    iconBackground: '#2d1208',
    glyph: 'sparkles',
    likelyEmbeddable: false,
    embedReason: 'Reddit blocks cross-origin framing via CSP frame-ancestors.',
  },
  {
    match: (h) => h === 'mail.google.com' || h === 'gmail.com',
    name: 'Gmail',
    category: 'communication',
    accentColor: '#ea4335',
    iconBackground: '#2b1214',
    glyph: 'mail',
    likelyEmbeddable: false,
    embedReason: 'Google Workspace apps disallow iframe embedding and require top-level OAuth/Passkey authentication.',
  },
  {
    match: (h) => h === 'drive.google.com',
    name: 'Google Drive',
    category: 'productivity',
    accentColor: '#3b82f6',
    iconBackground: '#0f213d',
    glyph: 'folder',
    likelyEmbeddable: false,
    embedReason: 'Google Drive blocks cross-origin framing and requires top-level Google authentication.',
  },
  {
    match: (h) => h === 'chatgpt.com' || h === 'chat.openai.com',
    name: 'ChatGPT',
    category: 'ai',
    accentColor: '#10a37f',
    iconBackground: '#0d2922',
    glyph: 'bot',
    likelyEmbeddable: false,
    embedReason: 'ChatGPT blocks cross-origin framing via Content Security Policy.',
  },
  {
    match: (h) => h === 'claude.ai' || h.endsWith('.claude.ai'),
    name: 'Claude',
    category: 'ai',
    accentColor: '#d97757',
    iconBackground: '#2d1a13',
    glyph: 'bot',
    likelyEmbeddable: false,
    embedReason: 'Claude enforces strict frame-ancestors protections for authenticated workspaces.',
  },
  {
    match: (h) => h === 'github.com' || h.endsWith('.github.com'),
    name: 'GitHub',
    category: 'developer',
    accentColor: '#8b5cf6',
    iconBackground: '#19162b',
    glyph: 'code',
    likelyEmbeddable: false,
    embedReason: 'GitHub sets X-Frame-Options: deny on all web pages.',
  },
  {
    match: (h) => h === 'notion.so' || h.endsWith('.notion.so') || h.endsWith('.notion.site'),
    name: 'Notion',
    category: 'productivity',
    accentColor: '#38bdf8',
    iconBackground: '#131d2e',
    glyph: 'book',
    likelyEmbeddable: false,
    embedReason: 'Notion workspaces block cross-origin iframes for authenticated accounts.',
  },
  {
    match: (h) => h.endsWith('wikipedia.org'),
    name: 'Wikipedia',
    category: 'news',
    accentColor: '#60a5fa',
    iconBackground: '#17253b',
    glyph: 'book',
    likelyEmbeddable: true,
  },
  {
    match: (h) => h === 'example.com' || h.endsWith('.example.org') || h === 'wikipedia.org',
    name: 'Example App',
    category: 'other',
    accentColor: '#0ea5e9',
    iconBackground: '#0f2537',
    glyph: 'globe',
    likelyEmbeddable: true,
  },
];

const PALETTE_PAIRS = [
  { accent: '#38bdf8', bg: '#0f2942' },
  { accent: '#818cf8', bg: '#1b1d42' },
  { accent: '#34d399', bg: '#0d2e24' },
  { accent: '#f472b6', bg: '#331327' },
  { accent: '#fb923c', bg: '#331c0d' },
  { accent: '#a78bfa', bg: '#23173d' },
  { accent: '#2dd4bf', bg: '#0d2e2b' },
  { accent: '#fb7185', bg: '#33121b' },
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function deriveTitleFromDomain(hostname: string): string {
  const clean = hostname.replace(/^www\./i, '').toLowerCase();
  const parts = clean.split('.');
  const core = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
  const sub = parts.length >= 3 && parts[0] !== 'open' && parts[0] !== 'app' ? parts[0] : '';

  const formatSegment = (seg: string) =>
    seg
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  if (sub && core) {
    return `${formatSegment(core)} ${formatSegment(sub)}`.trim();
  }
  return formatSegment(core || clean) || 'Web App';
}

export function deriveMonogram(name: string): string {
  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'SD';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function buildFaviconCandidates(normalizedUrl: string): string[] {
  try {
    const parsed = new URL(normalizedUrl);
    const origin = parsed.origin;
    // Direct origin icon paths only — never expose private URLs to untrusted third-party proxy scrapers.
    return [
      `${origin}/apple-touch-icon.png`,
      `${origin}/apple-touch-icon-precomposed.png`,
      `${origin}/favicon.ico`,
      `${origin}/favicon.svg`,
    ];
  } catch {
    return [];
  }
}

export function inspectWebsiteUrl(
  normalizedUrl: string,
  options?: { fetchRemoteFavicons?: boolean },
): SiteRecognitionInfo {
  const parsed = new URL(normalizedUrl);
  const host = parsed.hostname.toLowerCase();
  const domain = host.replace(/^www\./, '');
  const path = parsed.pathname;

  const known = KNOWN_SITE_HINTS.find((item) => item.match(host, path));
  const palette = PALETTE_PAIRS[hashString(domain) % PALETTE_PAIRS.length];
  const suggestedName = known?.name ?? deriveTitleFromDomain(host);
  const monogram = deriveMonogram(suggestedName);
  const faviconCandidates =
    options?.fetchRemoteFavicons === false ? [] : buildFaviconCandidates(normalizedUrl);

  // Detect explicit embed paths (e.g., YouTube /embed/ or Spotify /embed/)
  const isExplicitEmbedPath = /\/embed(\/|$)/i.test(path);

  const likelyEmbeddable = isExplicitEmbedPath ? true : (known?.likelyEmbeddable ?? true);

  return {
    suggestedName,
    domain,
    category: known?.category ?? 'other',
    accentColor: known?.accentColor ?? palette.accent,
    iconBackground: known?.iconBackground ?? palette.bg,
    monogram,
    glyph: known?.glyph ?? 'globe',
    faviconCandidates,
    embedCompatibility: {
      likelyEmbeddable,
      reason: isExplicitEmbedPath ? undefined : known?.embedReason,
      recommendedMode: likelyEmbeddable ? 'smart' : 'new-tab',
    },
  };
}
