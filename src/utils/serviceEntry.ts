import type { WebsiteEntry } from '../types/domain';
import { createDefaultIconConfig, discoverWebsiteMetadata } from './metadata';

export type NewServiceInput = Omit<
  WebsiteEntry,
  'id' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'lastOpenedAt' | 'openCount'
>;

const MAX_NAME_LENGTH = 60;

/**
 * Builds the library entry for a music service from a pasted address.
 * Returns null when the address is not a valid http(s) URL.
 */
export function buildServiceInput(
  rawUrl: string,
  nameOverride: string | undefined,
  probeOriginFavicons: boolean,
): NewServiceInput | null {
  const meta = discoverWebsiteMetadata(rawUrl, probeOriginFavicons);
  if (!meta) return null;

  const customName = nameOverride?.trim().slice(0, MAX_NAME_LENGTH);

  return {
    name: customName || meta.suggestedName,
    url: meta.normalizedUrl,
    launchUrl: meta.normalizedUrl,
    domain: meta.domain,
    description: meta.suggestedDescription,
    category: meta.suggestedCategory,
    collectionIds: [],
    isFavorite: false,
    icon: createDefaultIconConfig(meta, probeOriginFavicons),
    openMode: 'popup',
    embedPolicy: 'prefer-external',
    embedStatus: meta.frameAssessment.likelyBlocked ? 'blocked' : 'unknown',
    zoomLevel: 100,
    keepAwake: false,
    stripReferrer: true,
    notes: '',
  };
}
