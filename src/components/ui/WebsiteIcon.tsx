import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import type { IconShapeStyle, WebsiteIconConfig } from '../../types/domain';
import { cn } from '../../utils/cn';
import { GLYPH_REGISTRY } from './GlyphLibrary';

interface WebsiteIconProps {
  icon: WebsiteIconConfig;
  name: string;
  shape?: IconShapeStyle;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  probeOriginFavicons?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: { box: 'w-9 h-9 text-xs', glyph: 'w-4 h-4', imgPad: 'p-1.5' },
  md: { box: 'w-12 h-12 text-sm', glyph: 'w-5 h-5', imgPad: 'p-2' },
  lg: { box: 'w-16 h-16 text-lg', glyph: 'w-7 h-7', imgPad: 'p-2.5' },
  xl: { box: 'w-20 h-20 text-xl', glyph: 'w-9 h-9', imgPad: 'p-3' },
} as const;

const SHAPE_CLASSES: Record<IconShapeStyle, string> = {
  squircle: 'rounded-[28%]',
  rounded: 'rounded-xl',
  circle: 'rounded-full',
  'glass-tinted': 'rounded-[28%] ring-1 ring-white/30 backdrop-blur-md',
};

export const WebsiteIcon: React.FC<WebsiteIconProps> = ({
  icon,
  name,
  shape = 'squircle',
  size = 'md',
  probeOriginFavicons = true,
  className,
}) => {
  const candidates =
    icon.type === 'favicon'
      ? icon.candidates && icon.candidates.length > 0
        ? icon.candidates
        : icon.value
          ? [icon.value]
          : []
      : [];

  const iconKey = `${icon.type}::${icon.value}`;
  const [probeState, setProbeState] = useState<{
    key: string;
    idx: number;
    failed: boolean;
  }>({ key: iconKey, idx: 0, failed: false });

  const candidateIdx = probeState.key === iconKey ? probeState.idx : 0;
  const faviconFailed = probeState.key === iconKey ? probeState.failed : false;

  const sizeToken = SIZE_CLASSES[size];
  const shapeClass = SHAPE_CLASSES[shape] ?? SHAPE_CLASSES.squircle;

  const isGlassTinted = shape === 'glass-tinted';
  const backgroundStyle: React.CSSProperties = isGlassTinted
    ? {
        background: `linear-gradient(145deg, ${icon.accentColor}33 0%, ${icon.accentColor}1A 100%)`,
        borderColor: `${icon.accentColor}55`,
      }
    : {
        background: icon.background || 'linear-gradient(135deg, #0284C7 0%, #2563EB 100%)',
      };

  // Custom uploaded image (data URL or HTTPS image)
  if (icon.type === 'custom' && icon.value && !faviconFailed) {
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden shadow-icon-tile select-none flex items-center justify-center border border-white/25',
          sizeToken.box,
          shapeClass,
          className,
        )}
        style={backgroundStyle}
      >
        <img
          src={icon.value}
          alt={`${name} icon`}
          loading="lazy"
          className="w-full h-full object-cover"
          onError={() => setProbeState({ key: iconKey, idx: 0, failed: true })}
        />
      </div>
    );
  }

  // Vector glyph icon
  if (icon.type === 'glyph') {
    const GlyphComponent = GLYPH_REGISTRY[icon.value] ?? Globe;
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden shadow-icon-tile select-none flex items-center justify-center border border-white/25',
          sizeToken.box,
          shapeClass,
          className,
        )}
        style={backgroundStyle}
      >
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
        <GlyphComponent
          className={cn(
            sizeToken.glyph,
            isGlassTinted ? 'text-slate-900 dark:text-white' : 'text-white drop-shadow-sm',
          )}
          style={isGlassTinted ? { color: icon.accentColor } : undefined}
        />
      </div>
    );
  }

  // Origin favicon with automatic cascade & clean monogram fallback
  if (
    icon.type === 'favicon' &&
    probeOriginFavicons &&
    !faviconFailed &&
    candidates[candidateIdx]
  ) {
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden shadow-icon-tile select-none flex items-center justify-center border border-white/25 bg-white dark:bg-slate-900',
          sizeToken.box,
          shapeClass,
          className,
        )}
      >
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
        <img
          src={candidates[candidateIdx]}
          alt={`${name} icon`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={cn('w-full h-full object-contain', sizeToken.imgPad)}
          onError={() => {
            if (candidateIdx + 1 < candidates.length) {
              setProbeState({ key: iconKey, idx: candidateIdx + 1, failed: false });
            } else {
              setProbeState({ key: iconKey, idx: candidateIdx, failed: true });
            }
          }}
        />
      </div>
    );
  }

  // Crisp Apple-style specular monogram fallback
  const letters = (icon.monogram || name.slice(0, 2) || 'SD').toUpperCase();
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden shadow-icon-tile select-none flex items-center justify-center font-semibold tracking-tight border border-white/25',
        sizeToken.box,
        shapeClass,
        isGlassTinted ? 'text-slate-900 dark:text-white' : 'text-white',
        className,
      )}
      style={backgroundStyle}
      aria-hidden="true"
    >
      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/28 to-transparent pointer-events-none" />
      <span
        className="relative z-10 drop-shadow-sm"
        style={isGlassTinted ? { color: icon.accentColor } : undefined}
      >
        {letters}
      </span>
    </div>
  );
};
