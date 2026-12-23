import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUpToLine,
  ArrowUp,
  ArrowDown,
  ArrowDownToLine,
  Copy,
  Lock,
  Unlock,
  FlipHorizontal,
  Trash2,
  RotateCw,
  LayoutGrid,
  Check,
} from 'lucide-react';

const WRAP_MODES = [
  { id: 'inline', label: 'In Line with Text' },
  { id: 'square', label: 'Square' },
  { id: 'tight', label: 'Tight' },
  { id: 'through', label: 'Through' },
  { id: 'top-bottom', label: 'Top and Bottom' },
  { id: 'behind', label: 'Behind Text' },
  { id: 'in-front', label: 'In Front of Text' },
];

export default function FloatingCanvasLayer({
  objects,
  selectedId,
  onSelect,
  onChangeObjects,
}) {
  const containerRef = useRef(null);
  const [snapLines, setSnapLines] = useState({ x: null, y: null });
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);

  const selectedObj = objects.find((o) => o.id === selectedId);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedObj || selectedObj.locked) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateObj(selectedObj.id, { x: selectedObj.x - step });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateObj(selectedObj.id, { x: selectedObj.x + step });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateObj(selectedObj.id, { y: selectedObj.y - step });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateObj(selectedObj.id, { y: selectedObj.y + step });
      } else if ((e.ctrlKey || e.metaKey) && e.key === ']') {
        e.preventDefault();
        bringForward(selectedObj.id);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '[') {
        e.preventDefault();
        sendBackward(selectedObj.id);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateObj(selectedObj.id);
      } else if (e.key === 'Delete') {
        e.preventDefault();
        deleteObj(selectedObj.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const updateObj = (id, patch) => {
    onChangeObjects(
      objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    );
  };

  const duplicateObj = (id) => {
    const src = objects.find((o) => o.id === id);
    if (!src) return;
    const maxZ = Math.max(0, ...objects.map((o) => o.zIndex || 1));
    const copy = {
      ...src,
      id: `obj-${Date.now()}`,
      x: src.x + 20,
      y: src.y + 20,
      zIndex: maxZ + 1,
    };
    onChangeObjects([...objects, copy]);
    onSelect(copy.id);
  };

  const deleteObj = (id) => {
    onChangeObjects(objects.filter((o) => o.id !== id));
    if (selectedId === id) onSelect(null);
  };

  const bringToFront = (id) => {
    const maxZ = Math.max(1, ...objects.map((o) => o.zIndex || 1));
    updateObj(id, { zIndex: maxZ + 1 });
  };

  const bringForward = (id) => {
    const obj = objects.find((o) => o.id === id);
    if (obj) updateObj(id, { zIndex: (obj.zIndex || 1) + 1 });
  };

  const sendBackward = (id) => {
    const obj = objects.find((o) => o.id === id);
    if (obj) updateObj(id, { zIndex: Math.max(0, (obj.zIndex || 1) - 1) });
  };

  const sendToBack = (id) => {
    updateObj(id, { zIndex: 0 });
  };

  const startDrag = (e, obj) => {
    if (obj.locked) return;
    e.stopPropagation();
    onSelect(obj.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = obj.x;
    const origY = obj.y;
    const rect = containerRef.current?.getBoundingClientRect();

    let rafId = null;
    let latestEv = null;

    const applyMove = () => {
      rafId = null;
      if (!latestEv) return;
      let nextX = origX + (latestEv.clientX - startX);
      let nextY = origY + (latestEv.clientY - startY);
      let snapX = null;
      let snapY = null;

      if (rect) {
        const centerX = rect.width / 2 - obj.w / 2;
        if (Math.abs(nextX - centerX) < 8) {
          nextX = centerX;
          snapX = rect.width / 2;
        }
      }
      setSnapLines({ x: snapX, y: snapY });
      updateObj(obj.id, { x: Math.round(nextX), y: Math.round(nextY) });
    };

    const onMove = (ev) => {
      latestEv = ev;
      if (rafId === null) {
        rafId = requestAnimationFrame(applyMove);
      }
    };

    const onUp = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      setSnapLines({ x: null, y: null });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startResize = (e, obj, dir) => {
    if (obj.locked) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
    const ratio = orig.w / Math.max(1, orig.h);

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, w, h } = orig;

      if (dir.includes('e')) w = Math.max(32, orig.w + dx);
      if (dir.includes('s')) h = Math.max(32, orig.h + dy);
      if (dir.includes('w')) {
        w = Math.max(32, orig.w - dx);
        x = orig.x + (orig.w - w);
      }
      if (dir.includes('n')) {
        h = Math.max(32, orig.h - dy);
        y = orig.y + (orig.h - h);
      }
      if (dir.length === 2 && !ev.shiftKey) {
        h = Math.round(w / ratio);
      }

      updateObj(obj.id, {
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(w),
        h: Math.round(h),
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRotate = (e, obj) => {
    if (obj.locked) return;
    e.stopPropagation();
    const rect = e.currentTarget.parentElement.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const onMove = (ev) => {
      const angle =
        (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      updateObj(obj.id, { rotation: Math.round(angle) });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (objects.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-visible"
    >
      {snapLines.x !== null && (
        <div
          style={{ left: snapLines.x }}
          className="absolute top-0 bottom-0 w-px bg-amber-500/70"
        />
      )}

      {objects
        .filter((o) => o.visible !== false)
        .map((obj) => {
          const isSelected = obj.id === selectedId;
          return (
            <div
              key={obj.id}
              onPointerDown={(e) => startDrag(e, obj)}
              style={{
                left: obj.x,
                top: obj.y,
                width: obj.w,
                height: obj.h,
                zIndex: obj.zIndex || 1,
                transform: `rotate(${obj.rotation || 0}deg) scaleX(${obj.flipX ? -1 : 1})`,
                opacity: obj.opacity ?? 1,
              }}
              className={`pointer-events-auto absolute select-none touch-none ${
                obj.locked ? 'cursor-not-allowed' : 'cursor-move'
              } ${isSelected ? 'ring-2 ring-amber-500' : ''}`}
            >
              {isSelected && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute -top-11 left-0 z-50 flex items-center gap-0.5 rounded-xl border border-stone-200 bg-white px-1.5 py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <button
                    type="button"
                    title="Bring to Front"
                    onClick={() => bringToFront(obj.id)}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <ArrowUpToLine className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Bring Forward (Ctrl+])"
                    onClick={() => bringForward(obj.id)}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Send Backward (Ctrl+[)"
                    onClick={() => sendBackward(obj.id)}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Send to Back"
                    onClick={() => sendToBack(obj.id)}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                  </button>
                  <div className="mx-0.5 h-3.5 w-px bg-stone-200 dark:bg-neutral-700" />
                  <button
                    type="button"
                    title="Flip Horizontal"
                    onClick={() => updateObj(obj.id, { flipX: !obj.flipX })}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <FlipHorizontal className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Duplicate (Ctrl+D)"
                    onClick={() => duplicateObj(obj.id)}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={obj.locked ? 'Unlock' : 'Lock'}
                    onClick={() => updateObj(obj.id, { locked: !obj.locked })}
                    className="rounded p-1 hover:bg-stone-100 dark:hover:bg-neutral-800"
                  >
                    {obj.locked ? (
                      <Lock className="h-3.5 w-3.5 text-amber-500" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => deleteObj(obj.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  {(obj.type === 'image' || obj.type === 'symbol') && (
                    <>
                      <div className="mx-0.5 h-3.5 w-px bg-stone-200 dark:bg-neutral-700" />
                      <div className="relative">
                        <button
                          type="button"
                          title="Layout Options"
                          onClick={() => setShowLayoutMenu((v) => !v)}
                          className="flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold text-amber-600 hover:bg-amber-500/10"
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>Layout</span>
                        </button>
                        {showLayoutMenu && (
                          <div className="absolute left-0 top-full z-50 mt-2 w-60 rounded-xl border border-stone-200 bg-white p-2.5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                              Layout Options
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {WRAP_MODES.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    updateObj(obj.id, {
                                      wrapMode: m.id,
                                      zIndex: m.id === 'behind' ? 0 : Math.max(1, obj.zIndex || 1),
                                    });
                                    setShowLayoutMenu(false);
                                  }}
                                  className={`rounded-lg px-2 py-1 text-left text-[11px] font-medium ${
                                    (obj.wrapMode || 'in-front') === m.id
                                      ? 'bg-amber-500/15 text-amber-600'
                                      : 'hover:bg-stone-100 dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  <div className="mx-0.5 h-3.5 w-px bg-stone-200 dark:bg-neutral-700" />
                  <button
                    type="button"
                    title="Done"
                    onClick={() => {
                      setShowLayoutMenu(false);
                      onSelect(null);
                    }}
                    className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {obj.type === 'image' ? (
                <img
                  src={obj.content}
                  alt="Movable"
                  draggable={false}
                  className="h-full w-full rounded-lg object-contain pointer-events-none"
                />
              ) : obj.type === 'symbol' ? (
                <div
                  style={{
                    fontFamily: `'${obj.fontFamily || 'Tacteing'}'`,
                    color: obj.color || '#1c1917',
                    fontSize: `${Math.min(obj.w, obj.h) * 0.78}px`,
                  }}
                  className="flex h-full w-full items-center justify-center leading-none"
                >
                  {obj.content}
                </div>
              ) : (
                <textarea
                  value={obj.content || ''}
                  onChange={(e) =>
                    updateObj(obj.id, { content: e.target.value })
                  }
                  placeholder="Type here..."
                  style={{ fontFamily: obj.fontFamily || 'Inter, sans-serif' }}
                  className="h-full w-full resize-none rounded-lg border border-amber-500/70 bg-white/90 p-2 text-sm text-stone-900 outline-none dark:bg-neutral-900/90 dark:text-neutral-100"
                />
              )}

              {isSelected && !obj.locked && (
                <>
                  {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((dir) => {
                    const pos = {
                      nw: '-top-1.5 -left-1.5 cursor-nwse-resize',
                      n: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                      ne: '-top-1.5 -right-1.5 cursor-nesw-resize',
                      e: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize',
                      se: '-bottom-1.5 -right-1.5 cursor-nwse-resize',
                      s: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                      sw: '-bottom-1.5 -left-1.5 cursor-nesw-resize',
                      w: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize',
                    }[dir];
                    return (
                      <div
                        key={dir}
                        onPointerDown={(e) => startResize(e, obj, dir)}
                        className={`absolute h-3 w-3 rounded-full border-2 border-white bg-amber-500 shadow ${pos}`}
                      />
                    );
                  })}
                  <div
                    onPointerDown={(e) => startRotate(e, obj)}
                    title="Rotate"
                    className="absolute -bottom-7 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full bg-white text-amber-600 shadow ring-1 ring-stone-300"
                  >
                    <RotateCw className="h-3 w-3" />
                  </div>
                </>
              )}
            </div>
          );
        })}
    </div>
  );
}
