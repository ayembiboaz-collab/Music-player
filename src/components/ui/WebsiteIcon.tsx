import React, { useState } from 'react';
import type { IconShape, IconType } from '../../types/models';
import { cn } from '../../utils/cn';
import { buildFaviconCandidates, deriveMonogram } from '../../utils/url';
import { GlyphSymbol } from './glyphs';

interface WebsiteIconProps {
  name: string;
  url: string;
  iconType: IconType;
  iconUrl?: string;
  customIconDataUrl?: string;
  iconMonogram?: string;
  iconGlyph?: string;
  iconBackground: string;
  accentColor: string;
  shape?: IconShape;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fetchRemoteFavicons?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<WebsiteIconProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

const GLYPH_SIZES: Record<NonNullable<WebsiteIconProps['size']>, number> = {
  sm: 17,
  md: 22,
  lg: 28,
  xl: 34,
};

const SHAPE_CLASSES: Record<IconShape, string> = {
  squircle: 'rounded-[28%]',
  rounded: 'rounded-xl',
  circle: 'rounded-full',
};

export const WebsiteIcon: React.FC<WebsiteIconProps> = (props) => {
  const resetKey = `${props.url}|${props.iconUrl ?? ''}|${props.iconType}`;
  return <WebsiteIconInner key={resetKey} {...props} />;
};

const WebsiteIconInner: React.FC<WebsiteIconProps> = ({
  name,
  url,
  iconType,
  iconUrl,
  customIconDataUrl,
  iconMonogram,
  iconGlyph,
  iconBackground,
  accentColor,
  shape = 'squircle',
  size = 'md',
  fetchRemoteFavicons = true,
  className,
}) => {
  const candidates = React.useMemo(() => {
    if (iconType !== 'auto' || !fetchRemoteFavicons) return [];
    const autoList = buildFaviconCandidates(url);
    return iconUrl ? [iconUrl, ...autoList.filter((u) => u !== iconUrl)] : autoList;
  }, [iconType, fetchRemoteFavicons, url, iconUrl]);

  const [candidateIdx, setCandidateIdx] = useState(0);

  const monogram = (iconMonogram && iconMonogram.trim()) || deriveMonogram(name);

  const showCustomImage = iconType === 'custom' && Boolean(customIconDataUrl);
  const showAutoImage =
    iconType === 'auto' && fetchRemoteFavicons && candidateIdx < candidates.length;

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none font-semibold tracking-tight transition-transform duration-200',
        SIZE_CLASSES[size],
        SHAPE_CLASSES[shape],
        className,
      )}
      style={{
        background: `linear-gradient(145deg, ${iconBackground} 0%, color-mix(in srgb, ${accentColor} 42%, ${iconBackground}) 100%)`,
        boxShadow: `inset 0 1px 1px rgba(255,255,255,0.28), 0 8px 20px -6px color-mix(in srgb, ${accentColor} 38%, transparent)`,
      }}
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'linear-gradient(165deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 48%, transparent 100%)',
        }}
      />

      {showCustomImage ? (
        <img
          src={customIconDataUrl}
          alt=""
          className="relative z-10 h-full w-full object-cover"
        />
      ) : showAutoImage ? (
        <img
          src={candidates[candidateIdx]}
          alt=""
          loading="lazy"
          onError={() => setCandidateIdx((idx) => idx + 1)}
          className="relative z-10 h-[66%] w-[66%] rounded-[20%] object-contain drop-shadow-sm"
        />
      ) : iconType === 'glyph' ? (
        <GlyphSymbol
          glyphId={iconGlyph}
          size={GLYPH_SIZES[size]}
          className="relative z-10 text-white drop-shadow-sm"
          strokeWidth={2.1}
        />
      ) : (
        <span className="relative z-10 font-bold tracking-tight text-white drop-shadow-sm">
          {monogram.slice(0, 3)}
        </span>
      )}
    </div>
  );
};
