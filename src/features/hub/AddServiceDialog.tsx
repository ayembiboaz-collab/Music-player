import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Button } from '../../components/ui/Button';
import { discoverWebsiteMetadata } from '../../utils/metadata';
import { buildServiceInput } from '../../utils/serviceEntry';

interface AddServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const INPUT_CLASSES =
  'w-full h-11 px-4 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent/50';

const LABEL_CLASSES =
  'block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400';

export const AddServiceDialog: React.FC<AddServiceDialogProps> = ({ open, onOpenChange }) => {
  const { websites, settings, saveNewWebsite } = useWorkspace();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setUrl('');
      setName('');
      setNameEdited(false);
      setError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleUrlChange = (value: string) => {
    setUrl(value);
    setError(null);
    if (!nameEdited) {
      setName(discoverWebsiteMetadata(value, false)?.suggestedName ?? '');
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const input = buildServiceInput(url, name, settings.probeOriginFavicons);
    if (!input) {
      setError('Enter a valid web address, for example music.apple.com.');
      return;
    }
    if (websites.some((site) => site.url === input.url)) {
      setError(`${input.name} is already on your screen.`);
      return;
    }

    await saveNewWebsite(input);
    handleOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md" />
        <Dialog.Content
          aria-describedby="add-service-description"
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-6 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Add a music service
              </Dialog.Title>
              <p id="add-service-description" className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Paste the address of the site you listen on.
              </p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="p-1.5 rounded-full text-slate-400 transition-colors hover:bg-slate-500/10 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="service-url" className={LABEL_CLASSES}>
                Website address
              </label>
              <input
                id="service-url"
                type="text"
                inputMode="url"
                autoComplete="off"
                autoFocus
                value={url}
                onChange={(event) => handleUrlChange(event.target.value)}
                placeholder="music.apple.com"
                className={INPUT_CLASSES}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="service-name" className={LABEL_CLASSES}>
                Name
              </label>
              <input
                id="service-name"
                type="text"
                maxLength={60}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameEdited(true);
                }}
                placeholder="Apple Music"
                className={INPUT_CLASSES}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Add
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
