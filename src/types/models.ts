import { z } from 'zod';

export const WebsiteCategorySchema = z.enum([
  'all',
  'media',
  'music',
  'social',
  'productivity',
  'ai',
  'developer',
  'communication',
  'finance',
  'shopping',
  'news',
  'personal',
  'other',
]);

export type WebsiteCategory = Exclude<z.infer<typeof WebsiteCategorySchema>, 'all'>;

export const IconTypeSchema = z.enum(['auto', 'monogram', 'glyph', 'custom']);
export type IconType = z.infer<typeof IconTypeSchema>;

export const OpenModeSchema = z.enum(['smart', 'embedded', 'new-tab', 'same-tab']);
export type OpenMode = z.infer<typeof OpenModeSchema>;

export const LibraryViewModeSchema = z.enum([
  'large-grid',
  'compact-grid',
  'list',
  'categorized',
]);
export type LibraryViewMode = z.infer<typeof LibraryViewModeSchema>;

export const SortOrderSchema = z.enum([
  'manual',
  'alphabetical',
  'recent-opened',
  'recent-added',
]);
export type SortOrder = z.infer<typeof SortOrderSchema>;

export const ThemeModeSchema = z.enum(['system', 'dark', 'light']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const IconShapeSchema = z.enum(['squircle', 'rounded', 'circle']);
export type IconShape = z.infer<typeof IconShapeSchema>;

export const MotionPreferenceSchema = z.enum(['system', 'smooth', 'reduced']);
export type MotionPreference = z.infer<typeof MotionPreferenceSchema>;

export const WebsiteEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  url: z.string().url(),
  launchUrl: z.string().url().optional(),
  domain: z.string().min(1),
  description: z.string().max(280).default(''),
  category: z.enum([
    'media',
    'music',
    'social',
    'productivity',
    'ai',
    'developer',
    'communication',
    'finance',
    'shopping',
    'news',
    'personal',
    'other',
  ]),
  collectionIds: z.array(z.string()).default([]),
  iconType: IconTypeSchema.default('auto'),
  iconUrl: z.string().optional(),
  customIconDataUrl: z.string().optional(),
  iconMonogram: z.string().max(3).default(''),
  iconGlyph: z.string().max(40).default('globe'),
  iconBackground: z.string().default('#1d4ed8'),
  accentColor: z.string().default('#38bdf8'),
  isFavorite: z.boolean().default(false),
  openMode: OpenModeSchema.default('smart'),
  attemptEmbed: z.boolean().default(true),
  externalNavigation: z.enum(['new-tab', 'in-viewer']).default('new-tab'),
  keepAwake: z.boolean().default(false),
  stripTrackingParams: z.boolean().default(true),
  notes: z.string().max(2000).default(''),
  sortIndex: z.number().default(0),
  openCount: z.number().int().nonnegative().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string().nullable().default(null),
  lastEmbedStatus: z.enum(['unknown', 'supported', 'blocked']).default('unknown'),
});

export type WebsiteEntry = z.infer<typeof WebsiteEntrySchema>;

export const CollectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(50),
  description: z.string().max(180).default(''),
  color: z.string().default('#38bdf8'),
  icon: z.string().default('layers'),
  sortIndex: z.number().default(0),
  createdAt: z.string(),
});

export type Collection = z.infer<typeof CollectionSchema>;

export const ActivityEntrySchema = z.object({
  id: z.string().min(1),
  websiteId: z.string().min(1),
  websiteName: z.string(),
  domain: z.string(),
  modeUsed: z.enum(['embedded', 'new-tab', 'same-tab']),
  openedAt: z.string(),
});

export type ActivityEntry = z.infer<typeof ActivityEntrySchema>;

export const AppSettingsSchema = z.object({
  workspaceName: z.string().min(1).max(60).default('My SiteDeck'),
  language: z.enum(['en']).default('en'),
  defaultStartupScreen: z.enum(['dashboard', 'favorites', 'recent']).default('dashboard'),
  showWelcomeBanner: z.boolean().default(true),
  showInstallBanner: z.boolean().default(true),
  onboardingCompleted: z.boolean().default(false),

  // Appearance
  themeMode: ThemeModeSchema.default('system'),
  accentColor: z.string().default('#0ea5e9'),
  libraryViewMode: LibraryViewModeSchema.default('large-grid'),
  iconShape: IconShapeSchema.default('squircle'),
  motionPreference: MotionPreferenceSchema.default('system'),
  ambientBackground: z.boolean().default(true),

  // Library
  defaultSortOrder: SortOrderSchema.default('manual'),
  showDomainsOnCards: z.boolean().default(true),
  showDescriptionsOnCards: z.boolean().default(true),
  showRecentSection: z.boolean().default(true),
  showFavoritesSection: z.boolean().default(true),
  confirmBeforeDelete: z.boolean().default(true),

  // Browser & Viewer
  defaultOpenMode: OpenModeSchema.default('smart'),
  defaultExternalNavigation: z.enum(['new-tab', 'in-viewer']).default('new-tab'),
  preferEmbeddedWhenSupported: z.boolean().default(true),
  autoFallbackBlockedEmbeds: z.boolean().default(true),
  viewerCompactChrome: z.boolean().default(false),

  // Privacy & Security
  stripTrackingParametersGlobal: z.boolean().default(true),
  enforceNoReferrerExternal: z.boolean().default(true),
  strictIframeSandbox: z.boolean().default(true),
  recordRecentActivity: z.boolean().default(true),
  fetchRemoteFavicons: z.boolean().default(true),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const BackupPayloadSchema = z.object({
  schemaVersion: z.literal(1),
  application: z.literal('SiteDeck'),
  exportedAt: z.string(),
  settings: AppSettingsSchema,
  collections: z.array(CollectionSchema),
  websites: z.array(WebsiteEntrySchema),
  recentActivity: z.array(ActivityEntrySchema).optional().default([]),
});

export type BackupPayload = z.infer<typeof BackupPayloadSchema>;

export type ActiveNavSection =
  | 'dashboard'
  | 'favorites'
  | 'recent'
  | 'collections'
  | 'settings'
  | 'install';
