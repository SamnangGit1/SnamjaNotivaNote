import React from 'react';
import { Eye, EyeOff, Lock, Unlock, Layers, X } from 'lucide-react';

export default function LayersPanel({
  isOpen,
  onClose,
  objects,
  selectedId,
  onSelect,
  onChangeObjects,
}) {
  if (!isOpen) return null;

  const sorted = [...objects].sort(
    (a, b) => (b.zIndex || 1) - (a.zIndex || 1),
  );

  const toggleProp = (id, prop) => {
    onChangeObjects(
      objects.map((o) =>
        o.id === id
          ? { ...o, [prop]: prop === 'visible' ? o.visible === false : !o[prop] }
          : o,
      ),
    );
  };

  return (
    <div className="w-60 shrink-0 border-l border-stone-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500">
          <Layers className="h-3.5 w-3.5 text-amber-500" />
          <span>Layers</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-neutral-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-stone-400">
          No floating objects yet. Insert a Symbol object or Text Box.
        </p>
      ) : (
        <div className="space-y-1">
          {sorted.map((obj) => {
            const active = obj.id === selectedId;
            return (
              <div
                key={obj.id}
                onClick={() => onSelect(obj.id)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs ${
                  active
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'hover:bg-stone-100 dark:hover:bg-neutral-800'
                }`}
              >
                <span className="truncate font-medium">
                  {obj.type === 'symbol'
                    ? `Symbol: ${obj.content}`
                    : `Text Box: ${obj.content || 'Empty'}`}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleProp(obj.id, 'visible');
                    }}
                    className="rounded p-0.5 hover:bg-stone-200 dark:hover:bg-neutral-700"
                  >
                    {obj.visible === false ? (
                      <EyeOff className="h-3.5 w-3.5 text-stone-400" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleProp(obj.id, 'locked');
                    }}
                    className="rounded p-0.5 hover:bg-stone-200 dark:hover:bg-neutral-700"
                  >
                    {obj.locked ? (
                      <Lock className="h-3.5 w-3.5 text-amber-500" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
