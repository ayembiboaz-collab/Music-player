import React from 'react';
import * as Switch from '@radix-ui/react-switch';
import { cn } from '../../utils/cn';

interface GlassSwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export const GlassSwitch: React.FC<GlassSwitchProps> = ({
  id,
  checked,
  onCheckedChange,
  disabled,
  ariaLabel,
}) => {
  return (
    <Switch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        checked
          ? 'border-transparent bg-[var(--sd-accent)]'
          : 'border-slate-400/30 bg-slate-400/25 dark:bg-white/15',
      )}
    >
      <Switch.Thumb
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200',
          checked ? 'translate-x-5' : 'translate-x-0.5',
        )}
      />
    </Switch.Root>
  );
};
