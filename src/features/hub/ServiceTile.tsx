import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { IconShapeStyle, WebsiteEntry } from '../../types/domain';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { cn } from '../../utils/cn';
import { isCoarsePointer, openServiceWindow } from '../../utils/serviceWindow';

interface ServiceTileProps {
  service: WebsiteEntry;
  iconShape: IconShapeStyle;
  popupWidth: number;
  popupHeight: number;
  onRemove: (id: string) => void;
}

const CONFIRM_TIMEOUT_MS = 3500;

export const ServiceTile: React.FC<ServiceTileProps> = ({
  service,
  iconShape,
  popupWidth,
  popupHeight,
  onRemove,
}) => {
  const [confirming, setConfirming] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const url = service.launchUrl || service.url;

  const handleOpen = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // Right-clicks and modifier clicks (new tab, new window, download) belong to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    // Phones and tablets cannot show app-style windows; a normal new tab is right there.
    if (isCoarsePointer()) return;

    const result = openServiceWindow({
      url,
      name: service.name,
      windowName: `music_${service.id}`,
      width: popupWidth,
      height: popupHeight,
    });

    // If the browser blocked the window, leave the link alone so it opens in a new tab.
    if (result !== 'blocked') event.preventDefault();
  };

  const handleRemoveClick = () => {
    if (confirming) {
      onRemove(service.id);
      return;
    }
    setConfirming(true);
    timerRef.current = window.setTimeout(() => setConfirming(false), CONFIRM_TIMEOUT_MS);
  };

  return (
    <li className="group relative">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpen}
        className={cn(
          'relative flex h-full flex-col items-center justify-center gap-5 overflow-hidden rounded-glass-xl liquid-glass p-8 text-center sm:p-10',
          'transition-all duration-200 hover:-translate-y-1 hover:shadow-glass-float',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{
            background: `radial-gradient(120% 90% at 50% 0%, ${service.icon.accentColor}2E 0%, transparent 62%)`,
          }}
        />

        <WebsiteIcon
          icon={service.icon}
          name={service.name}
          shape={iconShape}
          size="xl"
          className="h-24 w-24 text-3xl sm:h-28 sm:w-28"
        />

        <span className="relative">
          <span className="block text-xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {service.name}
          </span>
          {service.description && (
            <span className="mt-1.5 block text-sm leading-relaxed text-slate-500 line-clamp-2 dark:text-slate-400">
              {service.description}
            </span>
          )}
        </span>

        <span className="relative inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors group-hover:text-accent">
          Open
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </a>

      <button
        type="button"
        onClick={handleRemoveClick}
        aria-label={confirming ? `Confirm removing ${service.name}` : `Remove ${service.name}`}
        className={cn(
          'absolute right-3 top-3 z-10 inline-flex h-8 items-center justify-center rounded-full transition-all',
          confirming
            ? 'bg-rose-500 px-3 text-xs font-semibold text-white shadow-sm'
            : 'w-8 text-slate-400 opacity-0 pointer-events-none hover:bg-slate-900/10 hover:text-slate-700 focus:opacity-100 focus:pointer-events-auto group-hover:opacity-100 group-hover:pointer-events-auto dark:hover:bg-white/10 dark:hover:text-slate-200',
        )}
      >
        {confirming ? 'Remove?' : <X className="h-4 w-4" />}
      </button>
    </li>
  );
};
