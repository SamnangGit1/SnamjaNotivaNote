import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import FontFamily from '@tiptap/extension-font-family';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import {
  FileText,
  Download,
  FileDown,
  ChevronLeft,
  Check,
  Loader2,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import { FontSizeExtension } from '../editor/FontSizeExtension';
import SymbolPickerModal from '../editor/SymbolPickerModal';
import DocumentRibbon from './DocumentRibbon';
import { createDefaultSection, getDocumentPlainText } from '../services/documentService';
import { buildRenderedPages } from '../utils/pageNumberUtils';
import { exportDocumentToDocx, exportPagesToPdf } from '../services/docxService';

export default function DocumentEditor({
  document: doc,
  saveStatus,
  onUpdateDocument,
  onBackMobile,
}) {
  const [title, setTitle] = useState(doc?.title || '');
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [zoom, setZoom] = useState(doc?.zoom || 100);
  const [showRuler, setShowRuler] = useState(doc?.showRuler !== undefined ? doc.showRuler : true);
  const [spellcheck, setSpellcheck] = useState(true);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showHeaderFooterModal, setShowHeaderFooterModal] = useState(false);
  const [showSymbolPicker, setShowSymbolPicker] = useState(false);
  const [exporting, setExporting] = useState(false);

  const pageRefs = useRef([]);
  const saveTimerRef = useRef(null);

  const sections = doc?.sections || [];
  const safeSectionIndex = Math.min(activeSectionIndex, Math.max(0, sections.length - 1));
  const activeSection = sections[safeSectionIndex] || null;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      FontFamily,
      FontSizeExtension,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({ inline: false, allowBase64: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: 'Start writing your document...' }),
    ],
    content: activeSection?.content || '<p></p>',
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[200px]',
        spellcheck: spellcheck ? 'true' : 'false',
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (!doc || !activeSection) return;
      const html = ed.getHTML();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const nextSections = sections.map((s, idx) =>
          idx === safeSectionIndex ? { ...s, content: html } : s
        );
        onUpdateDocument(doc.id, { sections: nextSections });
      }, 450);
    },
  });

  useEffect(() => {
    setTitle(doc?.title || '');
    setActiveSectionIndex(0);
  }, [doc?.id]);

  useEffect(() => {
    if (editor && activeSection) {
      const current = editor.getHTML();
      if (current !== activeSection.content) {
        editor.commands.setContent(activeSection.content || '<p></p>', false);
      }
    }
  }, [doc?.id, safeSectionIndex, editor]);

  const renderedPages = useMemo(() => buildRenderedPages(sections), [sections]);

  const plainText = useMemo(() => getDocumentPlainText(sections), [sections]);
  const wordCount = useMemo(() => (plainText ? plainText.split(/\s+/).filter(Boolean).length : 0), [plainText]);
  const charCount = plainText.length;

  if (!doc) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center bg-stone-100 dark:bg-neutral-950 text-stone-400 p-6">
        <FileText className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm font-medium">Select or create a document to start writing</p>
      </div>
    );
  }

  const updateActiveSection = (patch) => {
    const nextSections = sections.map((s, idx) =>
      idx === safeSectionIndex ? { ...s, ...patch } : s
    );
    onUpdateDocument(doc.id, { sections: nextSections });
  };

  const handleInsertPageBreak = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertContent('<div data-page-break="true" class="my-4 border-t-2 border-dashed border-blue-300 text-center text-[10px] text-blue-500 select-none py-0.5">— Page Break —</div><p></p>')
      .run();
  };

  const handleAddSectionBreak = () => {
    const newSec = createDefaultSection({
      name: `Section ${sections.length + 1}`,
      linkToPrevious: false,
    });
    const nextSections = [...sections, newSec];
    onUpdateDocument(doc.id, { sections: nextSections });
    setActiveSectionIndex(nextSections.length - 1);
  };

  const handleDeleteSection = (idx) => {
    if (sections.length <= 1) return;
    const nextSections = sections.filter((_, i) => i !== idx);
    onUpdateDocument(doc.id, { sections: nextSections });
    setActiveSectionIndex(Math.max(0, idx - 1));
  };

  const handleInsertToc = () => {
    if (!editor) return;
    const headings = [];
    sections.forEach((sec) => {
      const parsed = new DOMParser().parseFromString(sec.content || '', 'text/html');
      parsed.querySelectorAll('h1, h2, h3').forEach((h) => {
        if (h.textContent?.trim()) {
          headings.push({ level: h.tagName, text: h.textContent.trim(), section: sec.name });
        }
      });
    });
    const tocHtml =
      headings.length > 0
        ? `<h2>Table of Contents</h2><ul>${headings
            .map((h) => `<li><strong>${h.text}</strong> <span style="color:#888">(${h.section})</span></li>`)
            .join('')}</ul><p></p>`
        : '<h2>Table of Contents</h2><p>No headings found yet. Add H1/H2/H3 headings first.</p>';
    editor.chain().focus().insertContent(tocHtml).run();
  };

  const handleReplaceAll = () => {
    if (!findText) return;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'g');
    const nextSections = sections.map((s) => ({
      ...s,
      content: (s.content || '').replace(regex, replaceText),
    }));
    onUpdateDocument(doc.id, { sections: nextSections });
    if (editor && nextSections[safeSectionIndex]) {
      editor.commands.setContent(nextSections[safeSectionIndex].content, false);
    }
  };

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      await exportDocumentToDocx(doc);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const validPages = pageRefs.current.filter(Boolean);
      await exportPagesToPdf(validPages, doc.title);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-stone-200/70 dark:bg-neutral-950 min-w-0">
      {/* Top Document Bar */}
      <div className="px-3 py-2 bg-white dark:bg-neutral-900 border-b border-stone-200 dark:border-neutral-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="md:hidden p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-neutral-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              onUpdateDocument(doc.id, { title: e.target.value });
            }}
            placeholder="Document Title"
            className="text-sm font-semibold bg-transparent outline-none text-stone-900 dark:text-neutral-100 min-w-0 flex-1"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-stone-400 flex items-center gap-1">
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
                <span>Saved</span>
              </>
            )}
          </span>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportDocx}
            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1 transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">DOCX</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportPdf}
            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-900 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-white text-xs font-medium flex items-center gap-1 transition disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {/* Word-like Ribbon */}
      <DocumentRibbon
        editor={editor}
        activeSection={activeSection}
        onUpdateSection={updateActiveSection}
        onInsertPageBreak={handleInsertPageBreak}
        onAddSectionBreak={handleAddSectionBreak}
        onInsertToc={handleInsertToc}
        onOpenFindReplace={() => setShowFindReplace((v) => !v)}
        onOpenSymbolPicker={() => setShowSymbolPicker(true)}
        onOpenHeaderFooter={() => setShowHeaderFooterModal(true)}
        wordCount={wordCount}
        charCount={charCount}
        pageCount={renderedPages.length}
        sectionCount={sections.length}
        zoom={zoom}
        onChangeZoom={setZoom}
        showRuler={showRuler}
        onToggleRuler={() => setShowRuler((v) => !v)}
        onExportDocx={handleExportDocx}
        onExportPdf={handleExportPdf}
        spellcheck={spellcheck}
        onToggleSpellcheck={() => setSpellcheck((v) => !v)}
      />

      {/* Section Tabs */}
      <div className="px-3 py-1.5 bg-stone-100 dark:bg-neutral-900/80 border-b border-stone-200 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[11px] font-medium text-stone-500 mr-1">Sections:</span>
        {sections.map((sec, idx) => (
          <div
            key={sec.id}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs cursor-pointer transition ${
              idx === safeSectionIndex
                ? 'bg-blue-600 text-white font-medium'
                : 'bg-white dark:bg-neutral-800 text-stone-700 dark:text-neutral-300 hover:bg-stone-200/70'
            }`}
            onClick={() => setActiveSectionIndex(idx)}
          >
            <span>{sec.name}</span>
            {sections.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteSection(idx);
                }}
                className="opacity-70 hover:opacity-100"
                title="Remove section"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={handleAddSectionBreak}
          className="px-2 py-1 rounded-md text-xs bg-white dark:bg-neutral-800 hover:bg-stone-200/70 text-stone-600 dark:text-neutral-300 flex items-center gap-1"
        >
          <Plus className="w-3 h-3" />
          <span>Section</span>
        </button>
      </div>

      {/* Find & Replace Bar */}
      {showFindReplace && (
        <div className="px-4 py-2 bg-amber-50 dark:bg-neutral-900 border-b border-amber-200 dark:border-neutral-700 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="Find..."
            className="px-2 py-1 rounded border border-stone-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replace with..."
            className="px-2 py-1 rounded border border-stone-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"
          />
          <button
            type="button"
            onClick={handleReplaceAll}
            className="px-3 py-1 rounded bg-blue-600 text-white font-medium hover:bg-blue-700"
          >
            Replace All
          </button>
          <button
            type="button"
            onClick={() => setShowFindReplace(false)}
            className="p-1 text-stone-500 hover:text-stone-800 ml-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Optional Ruler */}
      {showRuler && (
        <div className="h-5 bg-stone-100 dark:bg-neutral-900 border-b border-stone-200 dark:border-neutral-800 flex items-center justify-center text-[9px] text-stone-400 select-none">
          <span>| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 cm</span>
        </div>
      )}

      {/* Multi-Page A4 Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center gap-6">
        <div
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
          className="flex flex-col items-center gap-6 w-full"
        >
          {/* All Sections as Stacked A4 Papers */}
          {sections.map((sec, idx) => {
            const isActive = idx === safeSectionIndex;
            const pageInfo = renderedPages.find((p) => p.sectionIndex === idx);
            const pageNum = pageInfo?.formattedNumber || '';
            const pos = sec.pageNumberPosition || 'footer-center';
            const headerText = pageInfo?.headerText ?? sec.header?.default ?? '';
            const footerText = pageInfo?.footerText ?? sec.footer?.default ?? '';

            return (
              <div
                key={sec.id}
                onClick={() => {
                  if (!isActive) setActiveSectionIndex(idx);
                }}
                className={`bg-white text-stone-900 shadow-lg border transition-all flex flex-col justify-between ${
                  isActive
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-stone-300 opacity-95 hover:opacity-100 cursor-pointer'
                }`}
                style={{
                  width: sec.orientation === 'landscape' ? '297mm' : '210mm',
                  minHeight: sec.orientation === 'landscape' ? '210mm' : '297mm',
                  paddingTop: `${sec.margins?.top || 25.4}mm`,
                  paddingRight: `${sec.margins?.right || 25.4}mm`,
                  paddingBottom: `${sec.margins?.bottom || 25.4}mm`,
                  paddingLeft: `${sec.margins?.left || 25.4}mm`,
                }}
              >
                {/* Header (Left / Center / Right) */}
                <div className="text-[11px] text-stone-400 border-b border-stone-100 pb-1.5 mb-4 grid grid-cols-3 items-center">
                  <span className="text-left">
                    {pos === 'header-left' ? pageNum : sec.name}
                  </span>
                  <span className="text-center">
                    {pos === 'header-center' ? pageNum : headerText}
                  </span>
                  <span className="text-right">
                    {pos === 'header-right' ? pageNum : ''}
                  </span>
                </div>

                {/* Body Content with Columns */}
                <div className="flex-1" style={{ columnCount: sec.columns || 1, columnGap: '8mm' }}>
                  {isActive ? (
                    <EditorContent editor={editor} />
                  ) : (
                    <div
                      className="prose prose-sm sm:prose-base max-w-none"
                      dangerouslySetInnerHTML={{ __html: sec.content || '<p></p>' }}
                    />
                  )}
                </div>

                {/* Footer (Left / Center / Right) */}
                <div
                  style={{ transform: 'translateY(10px)' }}
                  className="text-[11px] text-stone-400 border-t border-stone-100 pt-2 mt-auto grid grid-cols-3 items-center"
                >
                  <span className="text-left">
                    {pos === 'footer-left' ? pageNum : footerText}
                  </span>
                  <span className="text-center">
                    {pos === 'footer-center' ? pageNum : ''}
                  </span>
                  <span className="text-right">
                    {pos === 'footer-right' ? pageNum : ''}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Hidden/Print-Ready Rendered Pages for PDF Export */}
          <div className="sr-only" aria-hidden="true">
            {renderedPages.map((page, idx) => (
              <div
                key={page.key}
                ref={(el) => {
                  pageRefs.current[idx] = el;
                }}
                data-orientation={page.section.orientation}
                style={{
                  width: page.section.orientation === 'landscape' ? '297mm' : '210mm',
                  height: page.section.orientation === 'landscape' ? '210mm' : '297mm',
                  paddingTop: `${page.section.margins?.top || 25.4}mm`,
                  paddingRight: `${page.section.margins?.right || 25.4}mm`,
                  paddingBottom: `${page.section.margins?.bottom || 25.4}mm`,
                  paddingLeft: `${page.section.margins?.left || 25.4}mm`,
                  backgroundColor: '#ffffff',
                  color: '#111827',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ fontSize: 11, color: '#6b7280', textAlign: 'right' }}>{page.headerText}</div>
                <div
                  style={{ flex: 1, columnCount: page.section.columns || 1, columnGap: '8mm' }}
                  dangerouslySetInnerHTML={{ __html: page.html }}
                />
                <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{page.footerText}</span>
                  <span>{page.formattedNumber}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Status & Zoom Bar (Word-like) */}
      <div className="h-7 shrink-0 px-3 bg-white dark:bg-neutral-900 border-t border-stone-200 dark:border-neutral-800 flex items-center justify-between text-[11px] text-stone-500">
        <div className="flex items-center gap-3">
          <span>Page {safeSectionIndex + 1} of {renderedPages.length}</span>
          <span>{wordCount} words</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="px-1.5 py-0.5 rounded hover:bg-stone-100 dark:hover:bg-neutral-800 font-medium"
            title="Zoom Out"
          >
            −
          </button>
          <span className="w-9 text-center font-medium">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(150, z + 10))}
            className="px-1.5 py-0.5 rounded hover:bg-stone-100 dark:hover:bg-neutral-800 font-medium"
            title="Zoom In"
          >
            +
          </button>
        </div>
      </div>

      {/* Symbol Picker Modal */}
      <SymbolPickerModal
        isOpen={showSymbolPicker}
        onClose={() => setShowSymbolPicker(false)}
        onInsertSymbol={(sym) => {
          editor?.chain().focus().insertContent(sym).run();
        }}
      />

      {/* Header & Footer Modal */}
      {showHeaderFooterModal && activeSection && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-xl w-full max-w-md p-4 space-y-3 border border-stone-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Header & Footer — {activeSection.name}</h3>
              <button type="button" onClick={() => setShowHeaderFooterModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="block">
                <span className="text-stone-500">Default Header</span>
                <input
                  type="text"
                  value={activeSection.header?.default || ''}
                  onChange={(e) =>
                    updateActiveSection({ header: { ...activeSection.header, default: e.target.value } })
                  }
                  className="mt-1 w-full px-2.5 py-1.5 rounded border border-stone-300 dark:border-neutral-700 bg-transparent"
                />
              </label>
              <label className="block">
                <span className="text-stone-500">Default Footer</span>
                <input
                  type="text"
                  value={activeSection.footer?.default || ''}
                  onChange={(e) =>
                    updateActiveSection({ footer: { ...activeSection.footer, default: e.target.value } })
                  }
                  className="mt-1 w-full px-2.5 py-1.5 rounded border border-stone-300 dark:border-neutral-700 bg-transparent"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowHeaderFooterModal(false)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
