import React, { useState, useEffect } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useNotes } from './hooks/useNotes';
import { storageService } from './services/storageService';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import NoteEditor from './editor/NoteEditor';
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
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'editor'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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
    <div className="safe-area-app h-dvh w-screen overflow-hidden flex bg-stone-50 dark:bg-neutral-950 text-stone-900 dark:text-neutral-100">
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

      {/* Middle Note List */}
      <div
        className={`${
          mobileView === 'list' ? 'flex' : 'hidden'
        } md:flex w-full md:w-80 lg:w-84 shrink-0 h-full flex-col`}
      >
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
      </div>

      {/* Right Rich Text Editor */}
      <div
        className={`${
          mobileView === 'editor' ? 'flex' : 'hidden'
        } md:flex flex-1 h-full min-w-0 flex-col`}
      >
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
