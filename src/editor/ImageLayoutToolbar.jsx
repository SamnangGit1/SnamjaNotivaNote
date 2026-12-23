import React, { useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  LayoutGrid,
  Trash2,
  RotateCcw,
  Square,
  WrapText,
  Layers,
  Image as ImageIcon,
  Type,
  Sparkles,
} from 'lucide-react';

const LAYOUT_OPTIONS = [
  {
    id: 'inline',
    label: 'Inline with Text',
    description: 'Image behaves like a text character.',
    icon: ImageIcon,
  },
  {
    id: 'square',
    label: 'Square',
    description: 'Text wraps around the image.',
    icon: WrapText,
  },
  {
    id: 'tight',
    label: 'Tight',
    description: 'Text wraps closely around the image.',
    icon: LayoutGrid,
  },
  {
    id: 'top-bottom',
    label: 'Top and Bottom',
    description: 'Text appears above and below the image.',
    icon: Square,
  },
  {
    id: 'behind',
    label: 'Behind Text',
    description: 'Image appears behind text.',
    icon: Layers,
  },
  {
    id: 'in-front',
    label: 'In Front of Text',
    description: 'Image floats above the text.',
    icon: Layers,
  },
];

export default function ImageLayoutToolbar({ editor }) {
  const [showPopover, setShowPopover] = useState(false);
  const [showCrop, setShowCrop] = useState(false);
  const replaceRef = useRef(null);

  if (!editor || !editor.isActive('image')) return null;

  const attrs = editor.getAttributes('image');
  const currentLayout = attrs.layout || 'inline';
  const currentAlignment = attrs.alignment || 'left';
  const currentWidth = attrs.width || '';
  const currentHeight = attrs.height || '';
  const currentBorder = attrs.borderWidth || 0;
  const currentRadius = attrs.borderRadius ?? 8;

  const updateImage = (nextAttrs) => {
    editor.chain().focus().updateAttributes('image', nextAttrs).run();
  };

  return (
    <div className="image-layout-toolbar sticky top-0 z-30 mx-auto my-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-200 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/95">
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowPopover((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/25 dark:text-amber-400"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>Layout Options</span>
        </button>

        {showPopover && (
          <div className="absolute left-0 top-full z-40 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-3 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-neutral-400">
              With Text Wrapping
            </div>
            <div className="grid grid-cols-3 gap-2">
              {LAYOUT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = currentLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.description}
                    onClick={() => {
                      updateImage({ layout: opt.id });
                      setShowPopover(false);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-center transition ${
                      active
                        ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-stone-200 hover:bg-stone-100 dark:border-neutral-700 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[10px] font-medium leading-tight">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 border-t border-stone-200 pt-2.5 dark:border-neutral-700">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700 dark:text-neutral-300">
                <input
                  type="radio"
                  name="imgPosMode"
                  checked={positionMode === 'move-with-text'}
                  onChange={() => setPositionMode('move-with-text')}
                  className="accent-amber-500"
                />
                <span>Move with text</span>
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-xs text-stone-700 dark:text-neutral-300">
                <input
                  type="radio"
                  name="imgPosMode"
                  checked={positionMode === 'fix-position'}
                  onChange={() => setPositionMode('fix-position')}
                  className="accent-amber-500"
                />
                <span>Fix position on page</span>
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="h-4 w-px bg-stone-200 dark:bg-neutral-700" />

      <button
        type="button"
        title="Align Left"
        onClick={() => updateImage({ alignment: 'left' })}
        className={`rounded-md p-1.5 ${
          currentAlignment === 'left'
            ? 'bg-amber-500/15 text-amber-600'
            : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
        }`}
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Align Center"
        onClick={() => updateImage({ alignment: 'center' })}
        className={`rounded-md p-1.5 ${
          currentAlignment === 'center'
            ? 'bg-amber-500/15 text-amber-600'
            : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
        }`}
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Align Right"
        onClick={() => updateImage({ alignment: 'right' })}
        className={`rounded-md p-1.5 ${
          currentAlignment === 'right'
            ? 'bg-amber-500/15 text-amber-600'
            : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
        }`}
      >
        <AlignRight className="h-3.5 w-3.5" />
      </button>

      <div className="h-4 w-px bg-stone-200 dark:bg-neutral-700" />

      <label className="flex items-center gap-1 text-xs text-stone-500 dark:text-neutral-400">
        <span>W:</span>
        <input
          type="number"
          min={40}
          max={1200}
          placeholder="auto"
          value={currentWidth}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            updateImage({ width: Number.isNaN(val) ? null : val });
          }}
          className="w-14 rounded border border-stone-200 bg-transparent px-1.5 py-0.5 text-xs dark:border-neutral-700"
        />
      </label>

      <label className="flex items-center gap-1 text-xs text-stone-500 dark:text-neutral-400">
        <span>H:</span>
        <input type="number" min={30} max={1200} placeholder="auto" value={currentHeight}
          onChange={(e) => { const value = parseInt(e.target.value, 10); updateImage({ height: Number.isNaN(value) ? null : value }); }}
          className="w-14 rounded border border-stone-200 bg-transparent px-1.5 py-0.5 text-xs dark:border-neutral-700" />
      </label>

      <input ref={replaceRef} type="file" accept="image/*" className="hidden" onChange={(event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => updateImage({ src: reader.result });
        reader.readAsDataURL(file);
        event.target.value = '';
      }} />
      <button type="button" title="Replace image" onClick={() => replaceRef.current?.click()} className="rounded-md px-2 py-1 text-xs text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800">Replace</button>
      <button type="button" title="Crop image" onClick={() => setShowCrop(v => !v)} className="rounded-md px-2 py-1 text-xs text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800">Crop</button>
      {showCrop && <label className="flex items-center gap-1 text-xs text-stone-500" title="Adjust visible crop">
        Crop <input aria-label="Crop amount" type="range" min="0" max="35" value={attrs.crop || 0} onChange={e => updateImage({ crop: Number(e.target.value) })} />
      </label>}

      <button
        type="button"
        title="Toggle Border"
        onClick={() => updateImage({ borderWidth: currentBorder > 0 ? 0 : 2 })}
        className={`rounded-md px-2 py-1 text-xs font-medium ${
          currentBorder > 0
            ? 'bg-amber-500/15 text-amber-600'
            : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
        }`}
      >
        Border
      </button>

      <button
        type="button"
        title="Toggle Corner Radius"
        onClick={() =>
          updateImage({ borderRadius: currentRadius === 0 ? 12 : 0 })
        }
        className={`rounded-md px-2 py-1 text-xs font-medium ${
          currentRadius > 0
            ? 'bg-amber-500/15 text-amber-600'
            : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
        }`}
      >
        Rounded
      </button>

      <button
        type="button"
        title="Insert Movable Text Box"
        onClick={() => {
          editor
            .chain()
            .focus()
            .insertContent(
              '<p style="border: 1.5px dashed #f59e0b; padding: 8px 12px; border-radius: 8px; display: inline-block; background: rgba(245, 158, 11, 0.06);">Text Box (ប្រអប់អក្សរ)</p>',
            )
            .run();
        }}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <Type className="h-3.5 w-3.5" />
        <span>Text Box</span>
      </button>

      <div className="relative">
        <button
          type="button"
          title="Khmer & Techteang Symbols"
          onClick={() => setShowSymbols((v) => !v)}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>៙</span>
        </button>
        {showSymbols && (
          <div className="absolute right-0 top-full z-40 mt-2 w-52 rounded-xl border border-stone-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-neutral-400">
              Khmer / Techteang Symbols
            </div>
            <div className="grid grid-cols-6 gap-1">
              {KHMER_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().insertContent(sym).run();
                    setShowSymbols(false);
                  }}
                  className="rounded p-1.5 text-sm font-medium hover:bg-amber-500/15 hover:text-amber-600"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        title="Reset Size"
        onClick={() => updateImage({ width: null, height: null })}
        className="rounded-md p-1.5 text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        title="Delete Image"
        onClick={() => editor.chain().focus().deleteSelection().run()}
        className="rounded-md p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
