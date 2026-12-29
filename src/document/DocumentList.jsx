import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  FileText,
  BookOpen,
  Upload,
  Pin,
  Trash2,
  Copy,
  RotateCcw,
  Menu,
} from 'lucide-react';
import { formatNoteDate } from '../utils/dateUtils';

export default function DocumentList({
  documents,
  selectedDocId,
  onSelectDoc,
  onCreateDoc,
  onImportDocx,
  onDeleteDoc,
  onRestoreDoc,
  onDuplicateDoc,
  onTogglePin,
  onOpenMobileSidebar,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showTrash, setShowTrash] = useState(false);

  const filteredDocs = useMemo(() => {
    return documents
      .filter((d) => (showTrash ? d.isDeleted : !d.isDeleted))
      .filter((d) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (d.title || '').toLowerCase().includes(q) ||
          (d.plainText || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [documents, showTrash, searchQuery]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file && onImportDocx) {
      await onImportDocx(file);
    }
    e.target.value = '';
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-neutral-900 border-r border-stone-200 dark:border-neutral-800">
      {/* Header */}
      <div className="p-3 border-b border-stone-200 dark:border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {onOpenMobileSidebar && (
              <button
                type="button"
                onClick={onOpenMobileSidebar}
                className="md:hidden p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-neutral-800"
                title="Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-sm font-semibold text-stone-800 dark:text-neutral-100">
              {showTrash ? 'Document Trash' : 'Documents'}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowTrash((v) => !v)}
              className={`p-1.5 rounded-lg text-xs transition ${
                showTrash
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                  : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-neutral-800'
              }`}
              title={showTrash ? 'Back to Documents' : 'View Trash'}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <label
              className="p-1.5 rounded-lg text-stone-600 dark:text-neutral-300 hover:bg-stone-100 dark:hover:bg-neutral-800 cursor-pointer"
              title="Import DOCX"
            >
              <Upload className="w-4 h-4" />
              <input type="file" accept=".docx" onChange={handleFileChange} className="hidden" />
            </label>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-stone-100 dark:bg-neutral-800 border border-transparent focus:border-blue-500 outline-none"
          />
        </div>

        {/* Create buttons */}
        {!showTrash && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onCreateDoc({ template: 'blank' })}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Doc</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateDoc({ template: 'book' })}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-stone-700 dark:text-neutral-200 text-xs font-medium transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-500" />
              <span>Book</span>
            </button>
          </div>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredDocs.length === 0 ? (
          <div className="text-center py-10 px-4 text-xs text-stone-400">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>{showTrash ? 'Trash is empty' : 'No documents yet. Click "New Doc" or "Book" to start.'}</p>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const isSelected = doc.id === selectedDocId;
            return (
              <div
                key={doc.id}
                onClick={() => onSelectDoc(doc.id)}
                className={`group p-2.5 rounded-xl cursor-pointer transition border ${
                  isSelected
                    ? 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                    : 'bg-transparent border-transparent hover:bg-stone-50 dark:hover:bg-neutral-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {doc.isPinned && <Pin className="w-3 h-3 text-blue-500 shrink-0" />}
                      <h3 className="text-xs font-semibold text-stone-800 dark:text-neutral-100 truncate">
                        {doc.title || 'Untitled Document'}
                      </h3>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                      {doc.plainText || 'Empty document'}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-stone-400">
                      <span>{doc.sections?.length || 1} sec</span>
                      <span>•</span>
                      <span>{formatNoteDate(doc.updatedAt)}</span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {showTrash ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onRestoreDoc(doc.id)}
                          className="p-1 rounded hover:bg-stone-200 dark:hover:bg-neutral-700 text-stone-500"
                          title="Restore"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDoc(doc.id, true)}
                          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-500"
                          title="Delete permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onTogglePin(doc.id)}
                          className="p-1 rounded hover:bg-stone-200 dark:hover:bg-neutral-700 text-stone-500"
                          title={doc.isPinned ? 'Unpin' : 'Pin'}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateDoc(doc.id)}
                          className="p-1 rounded hover:bg-stone-200 dark:hover:bg-neutral-700 text-stone-500"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDoc(doc.id, false)}
                          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-500"
                          title="Move to trash"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
