import React, { useRef, useState } from 'react';
import { NodeSelection } from '@tiptap/pm/state';
import {
  ArrowDown,
  ArrowUp,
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
  CheckSquare,
  Quote,
  Minus,
  Undo2,
  Redo2,
  Image as ImageIcon,
  PenTool,
  Table as TableIcon,
  Plus,
  Trash2,
  Palette,
  Highlighter,
  Square,
  Type,
  Check,
} from 'lucide-react';
import { FONT_OPTIONS, FONT_SIZES, TEXT_COLORS, HIGHLIGHT_COLORS } from '../utils/fonts';

export default function EditorToolbar({ editor, onInsertImage, onOpenDrawing, onInsertTextBox, onStartDrawTextBox, onOpenSymbolPicker, onToggleLayers }) {
  const fileInputRef = useRef(null);
  const [showSymbols, setShowSymbols] = useState(false);

  if (!editor) return null;

  const btnClass = (active = false) =>
    `p-1.5 rounded-lg transition-colors shrink-0 ${
      active
        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
        : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
    }`;

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          onInsertImage(reader.result);
        };
        reader.readAsDataURL(file);
      }
    });
    e.target.value = '';
  };

  const isInTable = editor.isActive('table');
  const isInChecklist = editor.isActive('taskItem');
  const isOnImage = editor.isActive('image');
  const selectedFontSize = editor.getAttributes('textStyle').fontSize || '16px';

  const removeActiveChecklistItem = () => {
    const { $from } = editor.state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      if ($from.node(depth).type.name !== 'taskItem') continue;
      let from = $from.before(depth);
      let to = $from.after(depth);
      const parent = depth > 1 ? $from.node(depth - 1) : null;
      if (parent?.type.name === 'taskList' && parent.childCount === 1) {
        from = $from.before(depth - 1);
        to = $from.after(depth - 1);
      }
      editor.view.dispatch(editor.state.tr.delete(from, to).scrollIntoView());
      return;
    }
  };

  const moveSelectedImage = (direction) => {
    const { state, view } = editor;
    const selection = state.selection;
    if (!selection.node || selection.node.type.name !== 'image') return;

    const position = selection.from;
    const parentPosition = state.doc.resolve(position);
    const index = parentPosition.index();
    const parent = parentPosition.parent;
    const image = selection.node;
    let targetPosition;

    if (direction < 0 && index > 0) {
      targetPosition = position - parent.child(index - 1).nodeSize;
    } else if (direction > 0 && index < parent.childCount - 1) {
      targetPosition = position + parent.child(index + 1).nodeSize;
    } else {
      return;
    }

    const tr = state.tr
      .delete(position, position + image.nodeSize)
      .insert(targetPosition, image);
    tr.setSelection(NodeSelection.create(tr.doc, targetPosition));
    view.dispatch(tr.scrollIntoView());
  };

  return (
    <div className="flex flex-wrap items-center gap-1 px-4 py-2 border-b border-stone-200/80 dark:border-neutral-800 bg-stone-50/70 dark:bg-neutral-900/50 backdrop-blur-xs">
      {/* Undo / Redo */}
      <button
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        className={`${btnClass()} disabled:opacity-30`}
        title="Undo"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        className={`${btnClass()} disabled:opacity-30`}
        title="Redo"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-stone-200 dark:bg-neutral-800 mx-1" />

      {/* Heading / Paragraph */}
      <select
        value={
          editor.isActive('heading', { level: 1 })
            ? 'h1'
            : editor.isActive('heading', { level: 2 })
            ? 'h2'
            : editor.isActive('heading', { level: 3 })
            ? 'h3'
            : 'p'
        }
        onChange={(e) => {
          const val = e.target.value;
          if (val === 'p') editor.chain().focus().setParagraph().run();
          else editor.chain().focus().toggleHeading({ level: Number(val[1]) }).run();
        }}
        className="px-2 py-1 text-xs font-medium rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none"
      >
        <option value="p">Paragraph</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
        <option value="h3">Heading 3</option>
      </select>

      <select
        value={editor.getAttributes(editor.isActive('heading') ? 'heading' : 'paragraph').paragraphSpacing ?? 0}
        onChange={(e) => editor.chain().focus().setParagraphSpacing(Number(e.target.value)).run()}
        title="Paragraph spacing after each paragraph"
        aria-label="Paragraph spacing"
        className="px-2 py-1 text-xs font-medium rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none"
      >
        <option value={0}>Paragraph space: 0px</option>
        <option value={4}>Paragraph space: 4px</option>
        <option value={8}>Paragraph space: 8px</option>
        <option value={12}>Paragraph space: 12px</option>
        <option value={16}>Paragraph space: 16px</option>
        <option value={24}>Paragraph space: 24px</option>
        <option value={32}>Paragraph space: 32px</option>
      </select>

      {/* Font Family (Multilingual: English, Khmer, Chinese) */}
      <select
        value={editor.getAttributes('textStyle').fontFamily || 'Inter'}
        onChange={(e) => {
          editor.chain().focus().setFontFamily(e.target.value).run();
        }}
        title="Font Family"
        className="px-2 py-1 text-xs font-medium rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none max-w-[140px]"
      >
        {['English', 'Khmer', 'Chinese'].map((group) => (
          <optgroup key={group} label={group}>
            {FONT_OPTIONS.filter((f) => f.group === group).map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {/* Font Size */}
      <select
        value={selectedFontSize}
        onChange={(e) => {
          editor.chain().focus().setFontSize(e.target.value).run();
        }}
        title="Font Size"
        className="px-2 py-1 text-xs font-medium rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none"
      >
        {[...new Set([...FONT_SIZES, selectedFontSize])].map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-0.5 rounded-lg border border-stone-200 bg-white px-1.5 dark:border-neutral-700 dark:bg-neutral-800" title="Type a custom font size in pixels">
        <input
          key={selectedFontSize}
          type="number"
          min="6"
          max="2000"
          step="1"
          defaultValue={parseInt(selectedFontSize, 10)}
          aria-label="Custom font size in pixels"
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          onBlur={(event) => {
            const value = Number(event.currentTarget.value);
            if (Number.isFinite(value) && value >= 6 && value <= 2000) {
              editor.chain().focus().setFontSize(`${value}px`).run();
            }
          }}
          className="w-10 bg-transparent text-center text-xs text-stone-700 outline-none dark:text-neutral-200"
        />
        <span className="text-[10px] text-stone-500 dark:text-neutral-400">px</span>
      </label>

      <div className="w-px h-5 bg-stone-200 dark:bg-neutral-800 mx-1" />

      {/* Basic Formatting */}
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={btnClass(editor.isActive('bold'))}
        title="Bold"
      >
        <Bold className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={btnClass(editor.isActive('italic'))}
        title="Italic"
      >
        <Italic className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={btnClass(editor.isActive('underline'))}
        title="Underline"
      >
        <Underline className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={btnClass(editor.isActive('strike'))}
        title="Strikethrough"
      >
        <Strikethrough className="w-4 h-4" />
      </button>

      {/* Text Color */}
      <div className="relative flex items-center">
        <Palette className="w-3.5 h-3.5 text-stone-400 mr-0.5 pointer-events-none" />
        <select
          value={editor.getAttributes('textStyle').color || 'inherit'}
          onChange={(e) => {
            if (e.target.value === 'inherit') editor.chain().focus().unsetColor().run();
            else editor.chain().focus().setColor(e.target.value).run();
          }}
          title="Text Color"
          className="px-1.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none"
        >
          {TEXT_COLORS.map((c) => (
            <option key={c.name} value={c.value}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Highlight Color */}
      <div className="relative flex items-center">
        <Highlighter className="w-3.5 h-3.5 text-stone-400 mr-0.5 pointer-events-none" />
        <select
          value={editor.getAttributes('highlight').color || ''}
          onChange={(e) => {
            if (!e.target.value) editor.chain().focus().unsetHighlight().run();
            else editor.chain().focus().setHighlight({ color: e.target.value }).run();
          }}
          title="Highlight"
          className="px-1.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-neutral-200 focus:outline-none"
        >
          {HIGHLIGHT_COLORS.map((c) => (
            <option key={c.name} value={c.value}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="w-px h-5 bg-stone-200 dark:bg-neutral-800 mx-1" />

      {/* Alignment */}
      <button
        onClick={() =>
          editor.isActive({ textAlign: 'left' })
            ? editor.chain().focus().unsetTextAlign().run()
            : editor.chain().focus().setTextAlign('left').run()
        }
        className={btnClass(editor.isActive({ textAlign: 'left' }))}
        title="Align Left"
      >
        <AlignLeft className="w-4 h-4" />
      </button>
      <button
        onClick={() =>
          editor.isActive({ textAlign: 'center' })
            ? editor.chain().focus().unsetTextAlign().run()
            : editor.chain().focus().setTextAlign('center').run()
        }
        className={btnClass(editor.isActive({ textAlign: 'center' }))}
        title="Align Center"
      >
        <AlignCenter className="w-4 h-4" />
      </button>
      <button
        onClick={() =>
          editor.isActive({ textAlign: 'right' })
            ? editor.chain().focus().unsetTextAlign().run()
            : editor.chain().focus().setTextAlign('right').run()
        }
        className={btnClass(editor.isActive({ textAlign: 'right' }))}
        title="Align Right"
      >
        <AlignRight className="w-4 h-4" />
      </button>
      <button
        onClick={() =>
          editor.isActive({ textAlign: 'justify' })
            ? editor.chain().focus().unsetTextAlign().run()
            : editor.chain().focus().setTextAlign('justify').run()
        }
        className={btnClass(editor.isActive({ textAlign: 'justify' }))}
        title="Justify"
      >
        <AlignJustify className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-stone-200 dark:bg-neutral-800 mx-1" />

      {/* Lists & Blocks */}
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={btnClass(editor.isActive('bulletList'))}
        title="Bullet List"
      >
        <List className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={btnClass(editor.isActive('orderedList'))}
        title="Numbered List"
      >
        <ListOrdered className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        className={btnClass(editor.isActive('taskList'))}
        title="Checklist"
      >
        <CheckSquare className="w-4 h-4" />
      </button>
      {isInChecklist && (
        <button
          onMouseDown={(event) => event.preventDefault()}
          onClick={removeActiveChecklistItem}
          className={`${btnClass()} text-red-600 dark:text-red-400`}
          title="Remove checklist item"
          aria-label="Remove checklist item"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
      <button
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={btnClass(editor.isActive('blockquote'))}
        title="Blockquote"
      >
        <Quote className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className={btnClass()}
        title="Divider"
      >
        <Minus className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-stone-200 dark:bg-neutral-800 mx-1" />

      {/* Media & Table */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className={btnClass()}
        title="Insert Image"
      >
        <ImageIcon className="w-4 h-4" />
      </button>
      {isOnImage && (
        <>
          <button
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => moveSelectedImage(-1)}
            className={btnClass()}
            title="Move image up"
            aria-label="Move image up"
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-xs">Move up</span>
          </button>
          <button
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => moveSelectedImage(1)}
            className={btnClass()}
            title="Move image down"
            aria-label="Move image down"
          >
            <ArrowDown className="w-4 h-4" />
            <span className="text-xs">Move down</span>
          </button>
          <label className="sr-only" htmlFor="note-image-layout">
            Image layout
          </label>
          <select
            id="note-image-layout"
            value={editor.getAttributes('image').layout || 'inline'}
            onChange={(event) =>
              editor
                .chain()
                .focus()
                .updateAttributes('image', { layout: event.target.value })
                .run()
            }
            className="max-w-44 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
            title="Image layout"
          >
            <option value="inline">In line with text</option>
            <option value="wrap-left">Wrap text left</option>
            <option value="wrap-right">Wrap text right</option>
          </select>
          <button
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor.chain().deleteSelection().run()}
            className={`${btnClass()} text-red-600 dark:text-red-400`}
            title="Remove image"
            aria-label="Remove image"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </>
      )}
      <button onClick={onOpenDrawing} className={btnClass()} title="Draw">
        <PenTool className="w-4 h-4" />
      </button>
      <div className="relative">
        <button
          onClick={() => onOpenSymbolPicker?.()}
          className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${showSymbols ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'text-stone-600 hover:bg-stone-100 dark:text-neutral-400 dark:hover:bg-neutral-800'}`}
          title="Insert symbols"
          aria-label="Insert symbols"
          aria-expanded={showSymbols}
        >
          <Check className="w-4 h-4" />
          <span>Symbol</span>
        </button>
        {showSymbols && (
          <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-2.5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-neutral-400">
              Tacteing / Khmer &amp; Symbols
            </div>
            <div className="grid grid-cols-8 gap-1">
            {['៙', '៚', '។', '៕', '៖', 'ៗ', '៘', '៛', '❦', '❧', '❖', '✦', '✧', '❀', '✿', '❁', '✓', '☑', '□', '•', '—', '–', '─', '━', '★', '☆', '→', '←', '©', '®', '§', '¶'].map((symbol) => (
              <button
                key={symbol}
                type="button"
                onClick={() => {
                  editor.chain().focus().insertContent(symbol).run();
                  setShowSymbols(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-md text-lg text-stone-700 hover:bg-amber-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                aria-label={`Insert ${symbol}`}
                title={`Insert ${symbol}`}
              >
                {symbol}
              </button>
            ))}
            </div>
          </div>
        )}
      </div>
      <button
        onClick={onInsertTextBox}
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-600 transition-colors hover:bg-stone-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
        title="Insert text box"
        aria-label="Insert text box"
      >
        <Type className="w-4 h-4" />
        <span>Text box</span>
      </button>
      <button
        onClick={onStartDrawTextBox}
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-600 transition-colors hover:bg-stone-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
        title="Draw text box: drag on the note"
        aria-label="Draw text box"
      >
        <Square className="w-4 h-4" />
        <span>Draw box</span>
      </button>
      <button
        onClick={() =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
        className={btnClass(isInTable)}
        title="Insert Table"
      >
        <TableIcon className="w-4 h-4" />
      </button>

      {/* Contextual Table Controls */}
      {isInTable && (
        <div className="flex items-center gap-1 ml-1 pl-2 border-l border-stone-200 dark:border-neutral-700">
          <button
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="px-1.5 py-1 text-[11px] font-medium rounded bg-stone-200/70 dark:bg-neutral-800 hover:bg-stone-300 dark:hover:bg-neutral-700 flex items-center gap-0.5"
            title="Add Row"
          >
            <Plus className="w-3 h-3" /> Row
          </button>
          <button
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="px-1.5 py-1 text-[11px] font-medium rounded bg-stone-200/70 dark:bg-neutral-800 hover:bg-stone-300 dark:hover:bg-neutral-700 flex items-center gap-0.5"
            title="Add Column"
          >
            <Plus className="w-3 h-3" /> Col
          </button>
          <button
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="px-1.5 py-1 text-[11px] font-medium rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            title="Delete Row"
          >
            -Row
          </button>
          <button
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="px-1.5 py-1 text-[11px] font-medium rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            title="Delete Column"
          >
            -Col
          </button>
          <button
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="p-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            title="Delete Table"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
