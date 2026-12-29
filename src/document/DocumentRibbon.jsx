import React, { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Table,
  Image as ImageIcon,
  FilePlus,
  Scissors,
  Columns,
  BookOpen,
  Search,
  ZoomIn,
  ZoomOut,
  Ruler,
  Download,
  FileDown,
  Highlighter,
  Hash,
  Heading1,
  Heading2,
  Heading3,
  Sparkles,
} from 'lucide-react';
import { FONT_OPTIONS } from '../utils/fonts';

const TABS = ['Home', 'Insert', 'Layout', 'References', 'Review', 'View'];

export default function DocumentRibbon({
  editor,
  activeSection,
  onUpdateSection,
  onInsertPageBreak,
  onAddSectionBreak,
  onInsertToc,
  onOpenFindReplace,
  onOpenSymbolPicker,
  onOpenHeaderFooter,
  wordCount,
  charCount,
  pageCount,
  sectionCount,
  zoom,
  onChangeZoom,
  showRuler,
  onToggleRuler,
  onExportDocx,
  onExportPdf,
  spellcheck,
  onToggleSpellcheck,
}) {
  const [activeTab, setActiveTab] = useState('Home');
  const imageInputRef = useRef(null);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor.chain().focus().setImage({ src: reader.result }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const btnCls = (active = false) =>
    `px-2 py-1 rounded text-xs flex items-center gap-1 transition ${
      active
        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-medium'
        : 'text-stone-700 dark:text-neutral-200 hover:bg-stone-100 dark:hover:bg-neutral-800'
    }`;

  return (
    <div className="bg-white dark:bg-neutral-900 border-b border-stone-200 dark:border-neutral-800 select-none">
      {/* Ribbon Tabs */}
      <div className="flex items-center gap-1 px-3 pt-1.5 border-b border-stone-100 dark:border-neutral-800 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-t-md transition whitespace-nowrap ${
              activeTab === tab
                ? 'bg-stone-100 dark:bg-neutral-800 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-neutral-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Ribbon Content */}
      <div className="px-3 py-2 flex flex-wrap items-center gap-2 min-h-[44px] bg-stone-50/70 dark:bg-neutral-900/60">
        {activeTab === 'Home' && (
          <>
            <select
              value={editor?.getAttributes('textStyle')?.fontFamily || 'Inter'}
              onChange={(e) => editor?.chain().focus().setFontFamily(e.target.value).run()}
              className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              title="Font Family"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>

            <select
              value={editor?.getAttributes('textStyle')?.fontSize || '16px'}
              onChange={(e) => editor?.chain().focus().setFontSize(e.target.value).run()}
              className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              title="Font Size"
            >
              {['12px', '14px', '16px', '18px', '20px', '24px', '28px', '36px'].map((sz) => (
                <option key={sz} value={sz}>
                  {parseInt(sz, 10)}pt
                </option>
              ))}
            </select>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={btnCls(editor?.isActive('bold'))} title="Bold">
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={btnCls(editor?.isActive('italic'))} title="Italic">
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleUnderline().run()} className={btnCls(editor?.isActive('underline'))} title="Underline">
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleStrike().run()} className={btnCls(editor?.isActive('strike'))} title="Strikethrough">
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHighlight({ color: '#fef08a' }).run()} className={btnCls(editor?.isActive('highlight'))} title="Highlight">
              <Highlighter className="w-3.5 h-3.5" />
            </button>

            <input
              type="color"
              onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
              className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              title="Text Color"
            />

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} className={btnCls(editor?.isActive('heading', { level: 1 }))} title="Heading 1">
              <Heading1 className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={btnCls(editor?.isActive('heading', { level: 2 }))} title="Heading 2">
              <Heading2 className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} className={btnCls(editor?.isActive('heading', { level: 3 }))} title="Heading 3">
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={() => editor?.chain().focus().setTextAlign('left').run()} className={btnCls(editor?.isActive({ textAlign: 'left' }))} title="Align Left">
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().setTextAlign('center').run()} className={btnCls(editor?.isActive({ textAlign: 'center' }))} title="Align Center">
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().setTextAlign('right').run()} className={btnCls(editor?.isActive({ textAlign: 'right' }))} title="Align Right">
              <AlignRight className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().setTextAlign('justify').run()} className={btnCls(editor?.isActive({ textAlign: 'justify' }))} title="Justify">
              <AlignJustify className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={btnCls(editor?.isActive('bulletList'))} title="Bullet List">
              <List className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={btnCls(editor?.isActive('orderedList'))} title="Numbered List">
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            <button type="button" onClick={onOpenFindReplace} className={btnCls()} title="Find & Replace">
              <Search className="w-3.5 h-3.5" />
              <span>Find & Replace</span>
            </button>
            <button type="button" onClick={onOpenSymbolPicker} className={btnCls()} title="Insert Symbol">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Symbol</span>
            </button>
          </>
        )}

        {activeTab === 'Insert' && (
          <>
            <button type="button" onClick={onInsertPageBreak} className={btnCls()}>
              <Scissors className="w-3.5 h-3.5" />
              <span>Page Break</span>
            </button>
            <button type="button" onClick={onAddSectionBreak} className={btnCls()}>
              <FilePlus className="w-3.5 h-3.5" />
              <span>Section Break (Next Page)</span>
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              className={btnCls()}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Table (3×3)</span>
            </button>
            {editor?.isActive('table') && (
              <div className="flex items-center gap-1 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                  className={btnCls()}
                  title="Add Row"
                >
                  <span>+Row</span>
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteRow().run()}
                  className={btnCls()}
                  title="Delete Row"
                >
                  <span>-Row</span>
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().addColumnAfter().run()}
                  className={btnCls()}
                  title="Add Column"
                >
                  <span>+Col</span>
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteColumn().run()}
                  className={btnCls()}
                  title="Delete Column"
                >
                  <span>-Col</span>
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteTable().run()}
                  className="px-2 py-1 rounded text-xs text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 font-medium"
                  title="Delete Table"
                >
                  <span>Del Table</span>
                </button>
              </div>
            )}
            <button type="button" onClick={() => imageInputRef.current?.click()} className={btnCls()}>
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Image</span>
            </button>
            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={onOpenHeaderFooter} className={btnCls()}>
              <span>Header & Footer</span>
            </button>

            <div className="flex items-center gap-1.5 text-xs">
              <Hash className="w-3.5 h-3.5 text-stone-500" />
              <span>Page #:</span>
              <select
                value={activeSection?.pageNumberFormat || 'arabic'}
                onChange={(e) => onUpdateSection({ pageNumberFormat: e.target.value })}
                className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              >
                <option value="none">None (Cover)</option>
                <option value="arabic">1, 2, 3 (Arabic)</option>
                <option value="roman-lower">i, ii, iii (Roman)</option>
                <option value="roman-upper">I, II, III (Roman)</option>
              </select>
              <select
                value={activeSection?.pageNumberPosition || 'footer-center'}
                onChange={(e) => onUpdateSection({ pageNumberPosition: e.target.value })}
                className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
                title="Page Number Position (Left / Center / Right)"
              >
                <option value="header-left">Header Left</option>
                <option value="header-center">Header Center</option>
                <option value="header-right">Header Right</option>
                <option value="footer-left">Footer Left</option>
                <option value="footer-center">Footer Center</option>
                <option value="footer-right">Footer Right</option>
              </select>
            </div>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activeSection?.restartPageNumber)}
                onChange={(e) =>
                  onUpdateSection({
                    restartPageNumber: e.target.checked,
                    startPageNumber: activeSection?.startPageNumber || 1,
                  })
                }
              />
              <span>Restart</span>
            </label>
            {activeSection?.restartPageNumber && (
              <input
                type="number"
                min={1}
                value={activeSection?.startPageNumber || 1}
                onChange={(e) =>
                  onUpdateSection({
                    startPageNumber: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
                className="w-14 text-xs px-1.5 py-0.5 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
                title="Custom starting page number"
              />
            )}
          </>
        )}

        {activeTab === 'Layout' && (
          <>
            <div className="flex items-center gap-1.5 text-xs">
              <span>Orientation:</span>
              <select
                value={activeSection?.orientation || 'portrait'}
                onChange={(e) => onUpdateSection({ orientation: e.target.value })}
                className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              >
                <option value="portrait">Portrait (A4)</option>
                <option value="landscape">Landscape (A4)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span>Margins:</span>
              <select
                value={activeSection?.margins?.left || 25.4}
                onChange={(e) => {
                  const m = parseFloat(e.target.value);
                  onUpdateSection({ margins: { top: m, right: m, bottom: m, left: m } });
                }}
                className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              >
                <option value={25.4}>Normal (25.4mm)</option>
                <option value={12.7}>Narrow (12.7mm)</option>
                <option value={38.1}>Wide (38.1mm)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Columns className="w-3.5 h-3.5 text-stone-500" />
              <span>Columns:</span>
              <select
                value={activeSection?.columns || 1}
                onChange={(e) => onUpdateSection({ columns: Number(e.target.value) })}
                className="text-xs px-2 py-1 rounded border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              >
                <option value={1}>1 Column</option>
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
              </select>
            </div>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activeSection?.differentFirstPage)}
                onChange={(e) => onUpdateSection({ differentFirstPage: e.target.checked })}
              />
              <span>Different First Page</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activeSection?.differentOddEven)}
                onChange={(e) => onUpdateSection({ differentOddEven: e.target.checked })}
              />
              <span>Different Odd & Even</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activeSection?.linkToPrevious)}
                onChange={(e) => onUpdateSection({ linkToPrevious: e.target.checked })}
              />
              <span>Link to Previous</span>
            </label>
          </>
        )}

        {activeTab === 'References' && (
          <>
            <button type="button" onClick={onInsertToc} className={btnCls()}>
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              <span>Insert Table of Contents</span>
            </button>
            <button type="button" onClick={onAddSectionBreak} className={btnCls()}>
              <FilePlus className="w-3.5 h-3.5" />
              <span>Add Chapter / Appendix Section</span>
            </button>
          </>
        )}

        {activeTab === 'Review' && (
          <>
            <div className="flex items-center gap-3 text-xs text-stone-600 dark:text-neutral-300 px-2">
              <span><strong>{wordCount}</strong> words</span>
              <span><strong>{charCount}</strong> characters</span>
              <span><strong>{pageCount}</strong> pages</span>
              <span><strong>{sectionCount}</strong> sections</span>
            </div>
            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />
            <button type="button" onClick={onOpenFindReplace} className={btnCls()}>
              <Search className="w-3.5 h-3.5" />
              <span>Find & Replace</span>
            </button>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input type="checkbox" checked={spellcheck} onChange={onToggleSpellcheck} />
              <span>Spellcheck</span>
            </label>
          </>
        )}

        {activeTab === 'View' && (
          <>
            <button type="button" onClick={() => onChangeZoom(Math.max(50, zoom - 10))} className={btnCls()} title="Zoom Out">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-medium w-10 text-center">{zoom}%</span>
            <button type="button" onClick={() => onChangeZoom(Math.min(150, zoom + 10))} className={btnCls()} title="Zoom In">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={onToggleRuler} className={btnCls(showRuler)}>
              <Ruler className="w-3.5 h-3.5" />
              <span>Ruler</span>
            </button>

            <div className="h-4 w-px bg-stone-300 dark:bg-neutral-700" />

            <button type="button" onClick={onExportDocx} className={btnCls()}>
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Export DOCX</span>
            </button>
            <button type="button" onClick={onExportPdf} className={btnCls()}>
              <FileDown className="w-3.5 h-3.5 text-red-600" />
              <span>Export PDF</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
