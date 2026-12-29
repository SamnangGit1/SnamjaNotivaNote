import React, { useState, useEffect } from 'react';
import { Loader2, AlertTriangle, StickyNote, FileText } from 'lucide-react';
import { useNotes } from './hooks/useNotes';
import { useDocuments } from './hooks/useDocuments';
import { storageService } from './services/storageService';
import { importDocxFile } from './services/docxService';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import NoteEditor from './editor/NoteEditor';
import DocumentList from './document/DocumentList';
import DocumentEditor from './document/DocumentEditor';
import ShareModal from './components/ShareModal';
import SettingsModal from './components/SettingsModal';
import PublicShareView from './components/PublicShareView';

export default function App() {
  const shareId = new URLSearchParams(window.location.search).get('share');
  const {
    notes,
    folders,
    counts,
    loading,
    error,
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    selectedNote,
    selectedNoteId,
    setSelectedNoteId,
    saveStatus,
    createNote,
    updateNote,
    deleteNote,
    restoreNote,
    duplicateNote,
    togglePinNote,
    createFolder,
    renameFolder,
    deleteFolder,
    reloadData,
  } = useNotes();

  const [theme, setTheme] = useState('light');
  const [appMode, setAppMode] = useState('note'); // 'note' | 'document'
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'editor'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const {
    documents,
    selectedDocument,
    selectedDocId,
    setSelectedDocId,
    saveStatus: docSaveStatus,
    createDocument,
    updateDocument,
    deleteDocument,
    restoreDocument,
    duplicateDocument,
    togglePinDocument,
  } = useDocuments();

  useEffect(() => {
    storageService.getPreference('theme', 'light').then((savedTheme) => {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    });
  }, []);

  if (shareId) {
    return <PublicShareView shareId={shareId} />;
  }

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    await storageService.setPreference('theme', next);
  };

  const handleSelectNote = (id) => {
    setSelectedNoteId(id);
    setMobileView('editor');
  };

  const handleCreateNote = async () => {
    await createNote();
    setMobileView('editor');
  };

  const handleSelectFilter = (filter) => {
    setActiveFilter(filter);
    setMobileSidebarOpen(false);
    setMobileView('list');
  };

  const handleImportDocx = async (file) => {
    const imported = await importDocxFile(file);
    await createDocument(imported);
    setAppMode('document');
    setMobileView('editor');
  };

  if (loading) {
    return (
      <div className="h-dvh w-screen flex flex-col items-center justify-center bg-stone-50 dark:bg-neutral-950 text-stone-500">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm font-medium">Loading your workspace...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-dvh w-screen flex flex-col items-center justify-center bg-stone-50 dark:bg-neutral-950 text-red-500 p-6 text-center">
        <AlertTriangle className="w-10 h-10 mb-3" />
        <h2 className="text-base font-semibold">Failed to load notes</h2>
        <p className="text-sm text-stone-500 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="safe-area-app h-dvh w-screen overflow-hidden flex flex-col bg-stone-50 dark:bg-neutral-950 text-stone-900 dark:text-neutral-100">
      {/* Mode Selector Bar */}
      <div className="h-9 shrink-0 px-3 bg-stone-100 dark:bg-neutral-900 border-b border-stone-200 dark:border-neutral-800 flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-600 dark:text-neutral-300">
          ស្នាមចារ Notiva
        </span>
        <div className="flex items-center gap-1 bg-stone-200/80 dark:bg-neutral-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setAppMode('note')}
            className={`px-2.5 py-0.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              appMode === 'note'
                ? 'bg-white dark:bg-neutral-700 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>Note Mode</span>
          </button>
          <button
            type="button"
            onClick={() => setAppMode('document')}
            className={`px-2.5 py-0.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              appMode === 'document'
                ? 'bg-white dark:bg-neutral-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Document Mode</span>
          </button>
        </div>
        <div className="w-20 hidden sm:block" />
      </div>

      <div className="flex-1 min-h-0 flex overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-60 shrink-0 h-full">
        <Sidebar
          activeFilter={activeFilter}
          onSelectFilter={handleSelectFilter}
          folders={folders}
          counts={counts}
          onCreateFolder={createFolder}
          onRenameFolder={renameFolder}
          onDeleteFolder={deleteFolder}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] h-full z-50">
            <Sidebar
              activeFilter={activeFilter}
              onSelectFilter={handleSelectFilter}
              folders={folders}
              counts={counts}
              onCreateFolder={createFolder}
              onRenameFolder={renameFolder}
              onDeleteFolder={deleteFolder}
              onOpenSettings={() => {
                setMobileSidebarOpen(false);
                setIsSettingsOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Middle List (Note Mode vs Document Mode) */}
      <div
        className={`${
          mobileView === 'list' ? 'flex' : 'hidden'
        } md:flex w-full md:w-80 lg:w-84 shrink-0 h-full flex-col`}
      >
        {appMode === 'note' ? (
          <NoteList
            notes={notes}
            selectedNoteId={selectedNoteId}
            onSelectNote={handleSelectNote}
            onCreateNote={handleCreateNote}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            activeFilter={activeFilter}
            folders={folders}
            onDeleteNote={deleteNote}
            onRestoreNote={restoreNote}
            onDuplicateNote={duplicateNote}
            onTogglePin={togglePinNote}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : (
          <DocumentList
            documents={documents}
            selectedDocId={selectedDocId}
            onSelectDoc={(id) => {
              setSelectedDocId(id);
              setMobileView('editor');
            }}
            onCreateDoc={async (opts) => {
              await createDocument(opts);
              setMobileView('editor');
            }}
            onImportDocx={handleImportDocx}
            onDeleteDoc={deleteDocument}
            onRestoreDoc={restoreDocument}
            onDuplicateDoc={duplicateDocument}
            onTogglePin={togglePinDocument}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        )}
      </div>

      {/* Right Editor (Note Mode vs Document Mode) */}
      <div
        className={`${
          mobileView === 'editor' ? 'flex' : 'hidden'
        } md:flex flex-1 h-full min-w-0 flex-col`}
      >
        {appMode === 'note' ? (
          <NoteEditor
            note={selectedNote}
            folders={folders}
            saveStatus={saveStatus}
            onUpdateNote={updateNote}
            onDeleteNote={deleteNote}
            onTogglePin={togglePinNote}
            onOpenShare={() => setIsShareOpen(true)}
            onBackMobile={() => setMobileView('list')}
          />
        ) : (
          <DocumentEditor
            document={selectedDocument}
            saveStatus={docSaveStatus}
            onUpdateDocument={updateDocument}
            onBackMobile={() => setMobileView('list')}
          />
        )}
      </div>
      </div>

      {/* Modals */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        note={selectedNote}
        onPublished={(shareId) => {
          if (selectedNote?.id) {
            updateNote(selectedNote.id, { shareId });
          }
        }}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        onDataChanged={reloadData}
      />
    </div>
  );
}
