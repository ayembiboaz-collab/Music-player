import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Check, Trash2 } from 'lucide-react';
import type { Collection } from '../../types/models';
import { createId, cn } from '../../utils/cn';
import { GLYPH_OPTIONS } from '../../components/ui/glyphCatalog';

const COLLECTION_COLORS = [
  '#38bdf8',
  '#818cf8',
  '#34d399',
  '#f472b6',
  '#fb923c',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
];

interface CollectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCollection?: Collection | null;
  existingCount: number;
  onSave: (collection: Collection) => Promise<void>;
  onDelete?: (collectionId: string) => Promise<void>;
}

export const CollectionDialog: React.FC<CollectionDialogProps> = (props) => {
  const formKey = `${props.open ? 'open' : 'closed'}-${props.editingCollection?.id ?? 'new'}`;
  return <CollectionDialogInner key={formKey} {...props} />;
};

const CollectionDialogInner: React.FC<CollectionDialogProps> = ({
  open,
  onOpenChange,
  editingCollection,
  existingCount,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState(editingCollection?.name ?? '');
  const [description, setDescription] = useState(editingCollection?.description ?? '');
  const [color, setColor] = useState(editingCollection?.color ?? '#38bdf8');
  const [icon, setIcon] = useState(editingCollection?.icon ?? 'layers');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Please enter a collection name.');
      return;
    }

    const col: Collection = {
      id: editingCollection?.id ?? createId('col'),
      name: cleanName.slice(0, 50),
      description: description.trim().slice(0, 180),
      color,
      icon,
      sortIndex: editingCollection?.sortIndex ?? existingCount,
      createdAt: editingCollection?.createdAt ?? new Date().toISOString(),
    };

    await onSave(col);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="liquid-glass-elevated fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl p-6 focus:outline-none"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-bold">
              {editingCollection ? 'Edit Collection' : 'New Collection'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="liquid-glass-pill rounded-full p-1.5 text-[var(--sd-text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="col-name-input"
                className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
              >
                Collection Name
              </label>
              <input
                id="col-name-input"
                type="text"
                autoFocus
                maxLength={50}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., Creative Studio, Finance, Morning Routine"
                className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2.5 text-sm focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
              />
              {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
            </div>

            <div>
              <label
                htmlFor="col-desc-input"
                className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
              >
                Description (Optional)
              </label>
              <input
                id="col-desc-input"
                type="text"
                maxLength={180}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Group related web apps together"
                className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2.5 text-sm focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                Color Tag
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLLECTION_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Select color ${c}`}
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full border-2 transition',
                      color === c ? 'scale-110 border-white' : 'border-transparent',
                    )}
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="h-3.5 w-3.5 text-slate-950" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                Icon
              </span>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {GLYPH_OPTIONS.slice(0, 12).map((g) => {
                  const GIcon = g.Icon;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setIcon(g.id)}
                      aria-label={g.label}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-xl border transition',
                        icon === g.id
                          ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                          : 'border-[var(--sd-glass-border)] text-[var(--sd-text-secondary)]',
                      )}
                    >
                      <GIcon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingCollection && onDelete ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(editingCollection.id);
                    onOpenChange(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="liquid-glass-pill rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white shadow-sm"
                >
                  {editingCollection ? 'Save Collection' : 'Create Collection'}
                </button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
