import { z } from 'zod';
import { validateAndNormalizeUrl } from './url';

const SafeHttpUrlSchema = z
  .string()
  .min(1, 'URL is required')
  .refine((val) => validateAndNormalizeUrl(val).valid, {
    message: 'Enter a valid HTTP or HTTPS website URL',
  })
  .transform((val) => validateAndNormalizeUrl(val).normalizedUrl!);

const SafeCustomIconValueSchema = z.string().max(1_500_000, 'Icon data exceeds 1.5 MB limit');

export const WebsiteIconSchema = z.object({
  type: z.enum(['favicon', 'monogram', 'glyph', 'custom']),
  value: SafeCustomIconValueSchema,
  candidates: z.array(z.string().max(2048)).optional(),
  background: z.string().min(1).max(256),
  accentColor: z.string().min(1).max(64),
  monogram: z.string().min(1).max(4),
});

export const WebsiteEntrySchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().trim().min(1, 'App name is required').max(80, 'Name is too long'),
  url: SafeHttpUrlSchema,
  launchUrl: SafeHttpUrlSchema,
  domain: z.string().min(1).max(255),
  description: z.string().max(300).default(''),
  category: z.string().min(1).max(60).default('Productivity'),
  collectionIds: z.array(z.string().max(128)).default([]),
  isFavorite: z.boolean().default(false),
  icon: WebsiteIconSchema,
  openMode: z.enum(['embedded', 'popup', 'new-tab', 'same-tab']).default('embedded'),
  embedPolicy: z.enum(['auto', 'force-embed', 'prefer-external']).default('auto'),
  embedStatus: z.enum(['unknown', 'supported', 'blocked']).default('unknown'),
  zoomLevel: z.number().min(50).max(200).default(100),
  keepAwake: z.boolean().default(false),
  stripReferrer: z.boolean().default(true),
  notes: z.string().max(4000).default(''),
  sortOrder: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string().nullable().default(null),
  openCount: z.number().int().min(0).default(0),
  isBenchmarkSample: z.boolean().optional(),
});

export const WebsiteFormInputSchema = z.object({
  name: z.string().trim().min(1, 'Please enter an app name').max(80, 'App name must be 80 characters or fewer'),
  url: z
    .string()
    .trim()
    .min(1, 'Please enter a website URL')
    .refine((v) => validateAndNormalizeUrl(v).valid, {
      message: 'Please enter a safe, valid HTTP or HTTPS URL',
    }),
  launchUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || validateAndNormalizeUrl(v).valid, {
      message: 'Custom launch URL must be a valid HTTP or HTTPS URL',
    }),
  description: z.string().max(300, 'Description must be 300 characters or fewer'),
  category: z.string().min(1).max(60),
  collectionIds: z.array(z.string()),
  isFavorite: z.boolean(),
  iconType: z.enum(['favicon', 'monogram', 'glyph', 'custom']),
  iconValue: z.string().max(1_500_000),
  iconBackground: z.string().min(1).max(256),
  accentColor: z.string().min(1).max(64),
  monogram: z.string().min(1).max(4),
  openMode: z.enum(['embedded', 'popup', 'new-tab', 'same-tab']),
  embedPolicy: z.enum(['auto', 'force-embed', 'prefer-external']),
  zoomLevel: z.number().min(75).max(150),
  keepAwake: z.boolean(),
  stripReferrer: z.boolean(),
  notes: z.string().max(4000),
});

export type WebsiteFormValues = z.infer<typeof WebsiteFormInputSchema>;

export const CollectionSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().trim().min(1, 'Collection name is required').max(50),
  description: z.string().max(200).default(''),
  icon: z.string().min(1).max(40).default('Folder'),
  color: z.string().min(1).max(64).default('#0EA5E9'),
  sortOrder: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AppSettingsPartialSchema = z
  .object({
    workspaceName: z.string().trim().min(1).max(50),
    locale: z.enum(['en-AU', 'en-US', 'en-GB']),
    defaultOpenMode: z.enum(['embedded', 'popup', 'new-tab', 'same-tab']),
    confirmBeforeDelete: z.boolean(),
    showWelcomeBanner: z.boolean(),
    onboardingCompleted: z.boolean(),
    showInstallBanner: z.boolean(),
    theme: z.enum(['system', 'light', 'dark']),
    accentColor: z.enum(['ocean', 'violet', 'emerald', 'amber', 'rose', 'indigo', 'slate']),
    viewMode: z.enum(['large-grid', 'compact-grid', 'list', 'categorized']),
    iconStyle: z.enum(['squircle', 'rounded', 'circle', 'glass-tinted']),
    motionPreference: z.enum(['system', 'full', 'reduced']),
    reduceTransparency: z.boolean(),
    sidebarCollapsed: z.boolean(),
    defaultSort: z.enum(['manual', 'alphabetical', 'recent-opened', 'recent-added', 'most-used']),
    groupFavoritesFirst: z.boolean(),
    showDescriptions: z.boolean(),
    showDomainBadges: z.boolean(),
    showActivityIndicators: z.boolean(),
    embedFallbackTimeoutMs: z.number().min(1500).max(15000),
    popupWidth: z.number().min(360).max(2560),
    popupHeight: z.number().min(480).max(1600),
    autoCollapseToolbar: z.boolean(),
    globalKeepAwake: z.boolean(),
    stripReferrerByDefault: z.boolean(),
    sandboxEmbeddedFrames: z.boolean(),
    probeOriginFavicons: z.boolean(),
    recordLaunchHistory: z.boolean(),
  })
  .partial();

export const SiteDeckBackupSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  app: z.literal('SiteDeck'),
  exportedAt: z.string(),
  websites: z.array(WebsiteEntrySchema).max(5000),
  collections: z.array(CollectionSchema).max(500).default([]),
  settings: AppSettingsPartialSchema.default({}),
});

export type ValidatedBackupPayload = z.infer<typeof SiteDeckBackupSchema>;

export function parseAndValidateBackupJson(rawJson: string): {
  success: true;
  data: ValidatedBackupPayload;
} | {
  success: false;
  error: string;
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    return {
      success: false,
      error: 'Invalid JSON file. Please select a valid SiteDeck configuration export (.json).',
    };
  }

  // Ensure no credential keys were accidentally injected into third-party JSON
  if (typeof parsedJson === 'object' && parsedJson !== null && 'credentials' in parsedJson) {
    return {
      success: false,
      error: 'Rejected import containing credential fields. SiteDeck never imports passwords or auth secrets.',
    };
  }

  const result = SiteDeckBackupSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const pathStr = firstIssue?.path?.join('.') || 'payload';
    return {
      success: false,
      error: `Configuration validation failed at "${pathStr}": ${firstIssue?.message ?? 'Malformed schema'}`,
    };
  }

  return {
    success: true,
    data: result.data,
  };
}
