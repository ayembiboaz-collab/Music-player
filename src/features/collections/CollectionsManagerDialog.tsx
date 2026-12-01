import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { FolderPlus, Pencil, Trash2, X } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Button } from '../../components/ui/Button';
import { GLYPH_KEYS, GLYPH_REGISTRY } from '../../components/ui/GlyphLibrary';
import { ICON_COLOR_PRESETS } from '../../utils/metadata';
import { cn } from '../../utils/cn';

export const CollectionsManagerDialog: React.FC = () => {
  const {
    isCollectionsDialogOpen,
    setIsCollectionsDialogOpen,
    collections,
    websites,
    createCollection,
    updateCollection,
    deleteCollection,
  } = useWorkspace();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Folder');
  const [color, setColor] = useState('#0EA5E9');
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setIcon('Folder');
    setColor('#0EA5E9');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a collection name.');
      return;
    }
    setError('');

    if (editingId) {
      await updateCollection(editingId, {
        name: trimmed,
        description: description.trim(),
        icon,
        color,
      });
    } else {
      await createCollection({
        name: trimmed,
        description: description.trim(),
        icon,
        color,
      });
    }
    resetForm();
  };

  return (
    <Dialog.Root
      open={isCollectionsDialogOpen}
      onOpenChange={(open) => {
        setIsCollectionsDialogOpen(open);
        if (!open) resetForm();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-xl max-h-[88dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-6 sm:p-7 focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <FolderPlus className="w-5 h-5" />
              </div>
              <div>
                <Dialog.Title className="text-lg font-bold text-slate-900 dark:text-white">
                  Spaces & Collections
                </Dialog.Title>
                <Dialog.Description className="text-xs text-slate-500 dark:text-slate-400">
                  Organize saved websites into themed workspaces and folders
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close collections dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4 rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {editingId ? 'Edit Collection' : 'New Collection'}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="collection-name-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Collection Name
                </label>
                <input
                  id="collection-name-input"
                  type="text"
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Media Lounge, AI Studio, Work"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>
              <div>
                <label
                  htmlFor="collection-desc-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Description (Optional)
                </label>
                <input
                  id="collection-desc-input"
                  type="text"
                  maxLength={200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional note about this space"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>
            </div>

            {/* Color & Icon Pickers */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {ICON_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.accent}
                    type="button"
                    onClick={() => setColor(preset.accent)}
                    aria-label={`Color ${preset.name}`}
                    className={cn(
                      'w-6 h-6 rounded-full transition-transform',
                      color === preset.accent && 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110',
                    )}
                    style={{ backgroundColor: preset.accent }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {GLYPH_KEYS.slice(0, 8).map((key) => {
                  const IconComp = GLYPH_REGISTRY[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setIcon(key)}
                      aria-label={`Icon ${key}`}
                      className={cn(
                        'w-8 h-8 rounded-xl flex items-center justify-center transition-colors',
                        icon === key
                          ? 'bg-accent text-white'
                          : 'bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-900/10',
                      )}
                    >
                      <IconComp className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <div className="flex items-center justify-end gap-2">
              {editingId && (
                <Button variant="subtle" size="sm" onClick={resetForm}>
                  Cancel Edit
                </Button>
              )}
              <Button type="submit" variant="primary" size="sm">
                {editingId ? 'Save Changes' : 'Create Collection'}
              </Button>
            </div>
          </form>

          {/* Existing Collections List */}
          <div className="mt-5 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Saved Collections ({collections.length})
            </div>
            {collections.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No collections created yet. Use the form above to add one.
              </p>
            ) : (
              collections.map((col) => {
                const ColIcon = GLYPH_REGISTRY[col.icon] ?? GLYPH_REGISTRY.Folder;
                const count = websites.filter((w) => w.collectionIds.includes(col.id)).length;
                return (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/65 dark:bg-slate-900/55 border border-slate-200/60 dark:border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: col.color }}
                      >
                        <ColIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {col.name}{' '}
                          <span className="text-xs font-normal text-slate-500">({count})</span>
                        </div>
                        {col.description && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {col.description}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${col.name}`}
                        onClick={() => {
                          setEditingId(col.id);
                          setName(col.name);
                          setDescription(col.description);
                          setIcon(col.icon);
                          setColor(col.color);
                        }}
                        className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${col.name}`}
                        onClick={() => void deleteCollection(col.id)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
