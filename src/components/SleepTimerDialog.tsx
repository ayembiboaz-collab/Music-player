import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { MoonStar, Timer, X } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { formatCountdown } from '../utils/format';
import { Button } from './ui/Button';

interface SleepTimerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRESET_MINUTES = [15, 30, 45, 60, 90, 120];

export const SleepTimerDialog: React.FC<SleepTimerDialogProps> = ({ open, onOpenChange }) => {
  const { sleepTimerRemainingSec, startSleepTimer, cancelSleepTimer } = useWorkspace();
  const [customMinutes, setCustomMinutes] = useState('25');

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-6 focus:outline-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                <MoonStar className="w-5 h-5" />
              </div>
              <div>
                <Dialog.Title className="text-base font-bold text-slate-900 dark:text-white">
                  Workspace Sleep Timer
                </Dialog.Title>
                <Dialog.Description className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically close active embedded views after a set duration
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close sleep timer"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          {sleepTimerRemainingSec !== null && (
            <div className="mt-4 rounded-2xl p-4 bg-accent/12 border border-accent/25 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Timer className="w-5 h-5 text-accent animate-pulse" />
                <div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">Active Countdown</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-white">
                    {formatCountdown(sleepTimerRemainingSec)}
                  </div>
                </div>
              </div>
              <Button variant="danger" size="sm" onClick={cancelSleepTimer}>
                Cancel Timer
              </Button>
            </div>
          )}

          <div className="mt-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Quick Presets
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_MINUTES.map((mins) => (
                <Button
                  key={mins}
                  variant="glass"
                  onClick={() => {
                    startSleepTimer(mins);
                    onOpenChange(false);
                  }}
                >
                  {mins >= 60 ? `${mins / 60} hr` : `${mins} min`}
                </Button>
              ))}
            </div>
          </div>

          <form
            className="mt-5 flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(customMinutes);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 720) {
                startSleepTimer(Math.round(parsed));
                onOpenChange(false);
              }
            }}
          >
            <div className="flex-1">
              <label
                htmlFor="custom-sleep-minutes"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Custom Duration (1–720 min)
              </label>
              <input
                id="custom-sleep-minutes"
                type="number"
                min={1}
                max={720}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                className="w-full h-10 px-3.5 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
              />
            </div>
            <Button type="submit" variant="primary">
              Start
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
