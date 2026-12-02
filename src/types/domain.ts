export type ThemeMode = 'system' | 'light' | 'dark';

export type AccentPalette =
  | 'ocean'
  | 'violet'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'slate';

export type LibraryViewMode = 'large-grid' | 'compact-grid' | 'list' | 'categorized';

export type IconShapeStyle = 'squircle' | 'rounded' | 'circle' | 'glass-tinted';

export type SortMode =
  | 'manual'
  | 'alphabetical'
  | 'recent-opened'
  | 'recent-added'
  | 'most-used';

export type OpenMode = 'embedded' | 'popup' | 'new-tab' | 'same-tab';

export type EmbedPolicy = 'auto' | 'force-embed' | 'prefer-external';

export type EmbedStatus = 'unknown' | 'supported' | 'blocked';

export type MotionPreference = 'system' | 'full' | 'reduced';

export type WebsiteIconType = 'favicon' | 'monogram' | 'glyph' | 'custom';

export interface WebsiteIconConfig {
  type: WebsiteIconType;
  /** URL for favicon, glyph key for glyph, data URL for custom upload, or monogram text */
  value: string;
  /** Secondary fallback favicon candidates for origin probing */
  candidates?: string[];
  background: string;
  accentColor: string;
  monogram: string;
}

export interface WebsiteEntry {
  id: string;
  name: string;
  url: string;
  launchUrl: string;
  domain: string;
  description: string;
  category: string;
  collectionIds: string[];
  isFavorite: boolean;
  icon: WebsiteIconConfig;
  openMode: OpenMode;
  embedPolicy: EmbedPolicy;
  embedStatus: EmbedStatus;
  zoomLevel: number;
  keepAwake: boolean;
  stripReferrer: boolean;
  notes: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string | null;
  openCount: number;
  /** Marks entries created by the optional scale benchmark utility so users can clean them up in 1 click */
  isBenchmarkSample?: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityRecord {
  id: string;
  websiteId: string;
  websiteName: string;
  domain: string;
  url: string;
  modeUsed: OpenMode;
  timestamp: string;
}

export interface AppSettings {
  // General
  workspaceName: string;
  locale: 'en-AU' | 'en-US' | 'en-GB';
  defaultOpenMode: OpenMode;
  confirmBeforeDelete: boolean;
  showWelcomeBanner: boolean;
  onboardingCompleted: boolean;
  showInstallBanner: boolean;
  /** Set once the starter music services have been put on screen, so removals stay removed. */
  starterServicesSeeded: boolean;

  // Appearance
  theme: ThemeMode;
  accentColor: AccentPalette;
  viewMode: LibraryViewMode;
  iconStyle: IconShapeStyle;
  motionPreference: MotionPreference;
  reduceTransparency: boolean;
  sidebarCollapsed: boolean;

  // Library
  defaultSort: SortMode;
  groupFavoritesFirst: boolean;
  showDescriptions: boolean;
  showDomainBadges: boolean;
  showActivityIndicators: boolean;

  // Browser & Viewer
  embedFallbackTimeoutMs: number;
  popupWidth: number;
  popupHeight: number;
  autoCollapseToolbar: boolean;
  globalKeepAwake: boolean;

  // Privacy & Security
  stripReferrerByDefault: boolean;
  sandboxEmbeddedFrames: boolean;
  probeOriginFavicons: boolean;
  recordLaunchHistory: boolean;
}

export interface SiteDeckBackupPayload {
  schemaVersion: 2;
  app: 'SiteDeck';
  exportedAt: string;
  websites: WebsiteEntry[];
  collections: Collection[];
  settings: Partial<AppSettings>;
}

export type ActiveNavSection =
  | 'dashboard'
  | 'favorites'
  | 'recent'
  | 'collections'
  | 'settings';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
}
