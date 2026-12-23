import React, { useState, useEffect, useMemo } from 'react';
import { X, Upload, Search } from 'lucide-react';

const BUNDLED_FONTS = [
  'Tacteing',
  'Inter',
  'Noto Sans Khmer',
  'Noto Serif Khmer',
  'Khmer OS',
  'Battambang',
  'Moul',
  'Bokor',
  'Koulen',
  'Siemreap',
  'Hanuman',
];

const SUBSETS = [
  { id: 'tacteing', label: 'Basic Latin', start: 0x0021, end: 0x00ff },
  { id: 'khmer', label: 'Khmer (U+1780–U+17FF)', start: 0x1780, end: 0x17ff },
  { id: 'khmer-symbols', label: 'Khmer Symbols (U+19E0–U+19FF)', start: 0x19e0, end: 0x19ff },
  { id: 'punctuation', label: 'General Punctuation (U+2000–U+206F)', start: 0x2010, end: 0x204f },
  { id: 'currency', label: 'Currency Symbols (U+20A0–U+20CF)', start: 0x20a0, end: 0x20bf },
  { id: 'arrows', label: 'Arrows (U+2190–U+21FF)', start: 0x2190, end: 0x21ff },
  { id: 'math', label: 'Mathematical Operators (U+2200–U+22FF)', start: 0x2200, end: 0x225f },
  { id: 'geometric', label: 'Geometric Shapes (U+25A0–U+25FF)', start: 0x25a0, end: 0x25ff },
  { id: 'dingbats', label: 'Dingbats (U+2700–U+27BF)', start: 0x2700, end: 0x276f },
];

const SPECIAL_CHARACTERS = [
  { char: '—', name: 'Em Dash', shortcut: 'Alt+0151' },
  { char: '–', name: 'En Dash', shortcut: 'Alt+0150' },
  { char: '©', name: 'Copyright', shortcut: 'Alt+0169' },
  { char: '®', name: 'Registered', shortcut: 'Alt+0174' },
  { char: '™', name: 'Trademark', shortcut: 'Alt+0153' },
  { char: '§', name: 'Section', shortcut: 'Alt+0167' },
  { char: '¶', name: 'Paragraph', shortcut: 'Alt+0182' },
  { char: '…', name: 'Ellipsis', shortcut: 'Alt+0133' },
  { char: '•', name: 'Bullet', shortcut: 'Alt+0149' },
  { char: '៛', name: 'Khmer Riel', shortcut: 'U+17DB' },
  { char: '៙', name: 'Khmer Phnek Muan', shortcut: 'U+17D9' },
  { char: '៚', name: 'Khmer Koomoot', shortcut: 'U+17DA' },
];

const RECENT_KEY = 'notiva_recent_symbols_v1';

export default function SymbolPickerModal({
  isOpen,
  onClose,
  onInsertText,
  onInsertObject,
}) {
  const [tab, setTab] = useState('symbols');
  const [font, setFont] = useState('Tacteing');
  const [fontSearch, setFontSearch] = useState('');
  const [customFonts, setCustomFonts] = useState([]);
  const [subsetId, setSubsetId] = useState('tacteing');
  const [selectedChar, setSelectedChar] = useState('A');
  const [insertMode, setInsertMode] = useState('object'); // 'text' | 'object'
  const [color, setColor] = useState('#1c1917');
  const [opacity, setOpacity] = useState(1);
  const [recent, setRecent] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (font === 'Tacteing') {
      setSubsetId('tacteing');
    } else if (font.toLowerCase().includes('khmer')) {
      setSubsetId('khmer');
    }
  }, [font]);

  const allFonts = useMemo(() => {
    const list = [...BUNDLED_FONTS, ...customFonts];
    if (!fontSearch.trim()) return list;
    const q = fontSearch.toLowerCase();
    return list.filter((f) => f.toLowerCase().includes(q));
  }, [fontSearch, customFonts]);

  const glyphs = useMemo(() => {
    const subset = SUBSETS.find((s) => s.id === subsetId) || SUBSETS[0];
    const chars = [];
    for (let cp = subset.start; cp <= subset.end; cp++) {
      chars.push({
        char: String.fromCodePoint(cp),
        code: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      });
    }
    return chars;
  }, [subsetId]);

  if (!isOpen) return null;

  const handleUploadFont = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
    const url = URL.createObjectURL(file);
    const face = new FontFace(name, `url(${url})`);
    await face.load();
    document.fonts.add(face);
    setCustomFonts((prev) => (prev.includes(name) ? prev : [...prev, name]));
    setFont(name);
  };

  const recordRecent = (char) => {
    const next = [char, ...recent.filter((c) => c !== char)].slice(0, 16);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  };

  const handleInsert = (charToInsert = selectedChar) => {
    if (!charToInsert) return;
    recordRecent(charToInsert);
    if (insertMode === 'object') {
      onInsertObject({
        char: charToInsert,
        fontFamily: font,
        color,
        opacity,
      });
    } else {
      onInsertText({
        char: charToInsert,
        fontFamily: font,
      });
    }
    onClose();
  };

  const selectedCode = selectedChar
    ? `U+${selectedChar.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Symbol Picker"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-neutral-800">
          <h2 className="text-sm font-bold text-stone-800 dark:text-neutral-100">
            Insert Symbol
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close symbol dialog"
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-neutral-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-stone-200 px-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => setTab('symbols')}
            className={`border-b-2 px-3 py-2 text-xs font-semibold ${
              tab === 'symbols'
                ? 'border-amber-500 text-amber-600'
                : 'border-transparent text-stone-500'
            }`}
          >
            Symbols
          </button>
          <button
            type="button"
            onClick={() => setTab('special')}
            className={`border-b-2 px-3 py-2 text-xs font-semibold ${
              tab === 'special'
                ? 'border-amber-500 text-amber-600'
                : 'border-transparent text-stone-500'
            }`}
          >
            Special Characters
          </button>
        </div>

        {tab === 'symbols' ? (
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  Font
                </label>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Filter font..."
                      value={fontSearch}
                      onChange={(e) => setFontSearch(e.target.value)}
                      className="mb-1 w-full rounded-lg border border-stone-200 bg-transparent py-1 pl-7 pr-2 text-xs dark:border-neutral-700"
                    />
                    <select
                      value={font}
                      onChange={(e) => setFont(e.target.value)}
                      className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
                    >
                      {allFonts.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label
                    title="Upload .ttf / .otf font"
                    className="flex cursor-pointer items-center justify-center self-end rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs hover:bg-stone-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept=".ttf,.otf,.woff,.woff2"
                      onChange={handleUploadFont}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  Subset
                </label>
                <select
                  value={subsetId}
                  onChange={(e) => setSubsetId(e.target.value)}
                  className="mt-7 w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
                >
                  {SUBSETS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid max-h-52 grid-cols-8 gap-1 overflow-y-auto rounded-xl border border-stone-200 p-2 sm:grid-cols-10 dark:border-neutral-800">
              {glyphs.map((g) => {
                const active = selectedChar === g.char;
                return (
                  <button
                    key={g.code}
                    type="button"
                    title={g.code}
                    onClick={() => setSelectedChar(g.char)}
                    onDoubleClick={() => handleInsert(g.char)}
                    style={{ fontFamily: `'${font}', sans-serif` }}
                    className={`flex h-9 items-center justify-center rounded-lg text-lg transition ${
                      active
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'hover:bg-stone-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {g.char}
                  </button>
                );
              })}
            </div>

            {recent.length > 0 && (
              <div>
                <div className="mb-1 text-[11px] font-semibold text-stone-500">
                  Recently used symbols
                </div>
                <div className="flex flex-wrap gap-1">
                  {recent.map((c, idx) => (
                    <button
                      key={`${c}-${idx}`}
                      type="button"
                      onClick={() => setSelectedChar(c)}
                      onDoubleClick={() => handleInsert(c)}
                      style={{ fontFamily: `'${font}', sans-serif` }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-base hover:bg-amber-500/15 dark:border-neutral-700"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-50 p-2.5 dark:bg-neutral-800/60">
              <div className="flex items-center gap-3">
                <div
                  style={{ fontFamily: `'${font}', sans-serif` }}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-2xl dark:border-neutral-700 dark:bg-neutral-900"
                >
                  {selectedChar}
                </div>
                <div className="text-xs text-stone-500">
                  <div className="font-semibold text-stone-800 dark:text-neutral-200">
                    {selectedCode}
                  </div>
                  <div>{font}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-stone-500">Insert as:</span>
                <button
                  type="button"
                  onClick={() => setInsertMode('text')}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    insertMode === 'text'
                      ? 'bg-amber-500 text-white'
                      : 'bg-white text-stone-600 dark:bg-neutral-800 dark:text-neutral-300'
                  }`}
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setInsertMode('object')}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    insertMode === 'object'
                      ? 'bg-amber-500 text-white'
                      : 'bg-white text-stone-600 dark:bg-neutral-800 dark:text-neutral-300'
                  }`}
                >
                  Movable object
                </button>
                {insertMode === 'object' && (
                  <>
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      title="Symbol color"
                      className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <input
                      type="range"
                      min="0.2"
                      max="1"
                      step="0.1"
                      value={opacity}
                      onChange={(e) => setOpacity(parseFloat(e.target.value))}
                      title="Opacity"
                      className="w-16 accent-amber-500"
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4">
            <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-neutral-800 dark:border-neutral-800">
              {SPECIAL_CHARACTERS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleInsert(item.char)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-stone-50 dark:hover:bg-neutral-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center text-base font-semibold">
                      {item.char}
                    </span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <span className="text-stone-400">{item.shortcut}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-stone-200 px-4 py-3 dark:border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => handleInsert()}
            className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
          >
            Insert
          </button>
        </div>
      </div>
    </div>
  );
}
