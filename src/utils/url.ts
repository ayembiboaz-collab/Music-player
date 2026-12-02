export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  origin?: string;
  domain?: string;
  pathname?: string;
  error?: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

const DANGEROUS_SCHEME_PATTERN =
  /^\s*(javascript|data|vbscript|file|blob|about|chrome|safari-extension| intent):/i;

/**
 * Validates and normalizes user-entered URLs strictly.
 * - Rejects dangerous schemes (javascript:, data:, file:, vbscript:, etc.)
 * - Prepends https:// when scheme is omitted for valid hostnames/localhost
 * - Requires a valid hostname (either localhost, IPv4/IPv6, or a dot-separated domain)
 */
export function validateAndNormalizeUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a website URL.' };
  }

  if (DANGEROUS_SCHEME_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Unsafe URL scheme rejected. Only standard HTTP and HTTPS web addresses are allowed.',
    };
  }

  // Reject any explicit unsupported scheme like ftp:// or mailto:
  const explicitSchemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (explicitSchemeMatch) {
    const proto = `${explicitSchemeMatch[1].toLowerCase()}:`;
    if (!ALLOWED_PROTOCOLS.has(proto)) {
      return {
        valid: false,
        error: `Unsupported protocol "${proto}". Only http:// and https:// URLs are supported.`,
      };
    }
  }

  const candidate = explicitSchemeMatch ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, error: 'Enter a valid website address, such as https://example.com.' };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return {
      valid: false,
      error: 'Only HTTP and HTTPS URLs are permitted.',
    };
  }

  // Reject embedded credentials in URLs for security/privacy
  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'URLs containing embedded credentials (username:password) are blocked for security.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const isIPv4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
  const hasValidDomainDot =
    host.includes('.') &&
    !host.startsWith('.') &&
    !host.endsWith('.') &&
    host.split('.').every((part) => part.length > 0 && !part.startsWith('-') && !part.endsWith('-')) &&
    (host.split('.').pop()?.length ?? 0) >= 2;

  if (!isLocalhost && !isIPv4 && !hasValidDomainDot) {
    return {
      valid: false,
      error: 'Enter a complete domain name (for example, open.spotify.com or wikipedia.org).',
    };
  }

  // Normalize trailing slash only on bare root paths without search/hash for consistency
  const normalizedHref = parsed.toString();
  const cleanDomain = host.replace(/^www\./i, '');

  return {
    valid: true,
    normalizedUrl: normalizedHref,
    origin: parsed.origin,
    domain: cleanDomain,
    pathname: parsed.pathname,
  };
}

export function extractDisplayDomain(urlOrDomain: string): string {
  try {
    const parsed = new URL(urlOrDomain.includes('://') ? urlOrDomain : `https://${urlOrDomain}`);
    return parsed.hostname.toLowerCase().replace(/^www\./i, '');
  } catch {
    return urlOrDomain.trim().toLowerCase().replace(/^www\./i, '');
  }
}

export interface FramePolicyAssessment {
  likelyBlocked: boolean;
  reason?: string;
  embedHint?: string;
}

/**
 * Known security header assessment for popular domains.
 * Browsers intentionally hide cross-origin X-Frame-Options / CSP frame-ancestors
 * failure details from parent frames for security reasons. Knowing common policies
 * lets SiteDeck prevent blank-screen frustration while still letting users try
 * embedding or use embed-friendly paths (like /embed/).
 */
const KNOWN_FRAME_RESTRICTED_DOMAINS: Array<{
  match: (host: string, path: string) => boolean;
  reason: string;
  embedHint?: string;
}> = [
  {
    match: (host, path) =>
      (host === 'youtube.com' || host.endsWith('.youtube.com')) && !path.startsWith('/embed/'),
    reason:
      'YouTube main pages set X-Frame-Options: SAMEORIGIN and require first-party cookies for signed-in playback.',
    embedHint:
      'Tip: Individual video "/embed/VIDEO_ID" URLs can embed directly, while full YouTube or YouTube Music works best via Popup App Window or Direct Launch.',
  },
  {
    match: (host, path) =>
      (host === 'spotify.com' || host.endsWith('.spotify.com')) && !path.startsWith('/embed/'),
    reason:
      'Spotify Web Player blocks full-app iframe framing via Content-Security-Policy (frame-ancestors) and Widevine DRM policies.',
    embedHint:
      'Tip: Open Spotify in Popup App Window (desktop) or Direct Launch (iPhone). Playlist "/embed/..." URLs do support embedded previews.',
  },
  {
    match: (host) => host === 'soundcloud.com' || host.endsWith('.soundcloud.com'),
    reason: 'SoundCloud only allows its own widget player (w.soundcloud.com) to be framed.',
    embedHint:
      'Tip: Open SoundCloud in Popup App Window or Direct Launch. The site itself cannot be shown inside the app.',
  },
  {
    match: (host) =>
      host === 'netflix.com' ||
      host.endsWith('.netflix.com') ||
      host === 'disneyplus.com' ||
      host.endsWith('.disneyplus.com'),
    reason: 'Streaming services enforce strict CSP frame-ancestors and EME DRM top-level navigation.',
  },
  {
    match: (host) =>
      host === 'google.com' ||
      host === 'mail.google.com' ||
      host === 'drive.google.com' ||
      host === 'calendar.google.com' ||
      host === 'docs.google.com',
    reason: 'Google Workspace apps enforce X-Frame-Options: SAMEORIGIN and OAuth top-frame protection.',
    embedHint:
      'Tip: You can save multiple Google entries using /u/0/ and /u/1/ launch URLs and open them in dedicated Popup App Windows or Direct Launch.',
  },
  {
    match: (host) =>
      host === 'github.com' ||
      host.endsWith('.github.com') ||
      host === 'gitlab.com' ||
      host === 'discord.com' ||
      host.endsWith('.discord.com') ||
      host === 'reddit.com' ||
      host.endsWith('.reddit.com') ||
      host === 'x.com' ||
      host === 'twitter.com' ||
      host === 'chatgpt.com' ||
      host === 'chat.openai.com' ||
      host === 'claude.ai' ||
      host === 'notion.so' ||
      host === 'linear.app' ||
      host === 'figma.com',
    reason:
      'This web application sends X-Frame-Options: DENY or CSP frame-ancestors \'none\' to protect authenticated sessions against clickjacking.',
  },
];

export function assessFrameCompatibility(rawUrl: string): FramePolicyAssessment {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname;

    for (const rule of KNOWN_FRAME_RESTRICTED_DOMAINS) {
      if (rule.match(host, path)) {
        return {
          likelyBlocked: true,
          reason: rule.reason,
          embedHint: rule.embedHint,
        };
      }
    }

    return { likelyBlocked: false };
  } catch {
    return { likelyBlocked: false };
  }
}
