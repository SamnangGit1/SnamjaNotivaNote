import React, { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Pin,
  ArrowUpDown,
  FileText,
  Trash2,
  RotateCcw,
  Copy,
  Menu,
  Share,
  X,
  Download,
} from 'lucide-react';
import { formatNoteDate, groupNotesByDate } from '../utils/dateUtils';

export default function NoteList({
  notes,
  selectedNoteId,
  onSelectNote,
  onCreateNote,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  activeFilter,
  folders,
  onDeleteNote,
  onRestoreNote,
  onDuplicateNote,
  onTogglePin,
  onOpenMobileSidebar,
  className = '',
}) {
  const [installEvent, setInstallEvent] = useState(null);
  const [showInstallHint, setShowInstallHint] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    try {
      return isAppleMobile && !standalone && localStorage.getItem('notiva-install-dismissed') !== '1';
    } catch {
      return isAppleMobile && !standalone;
    }
  });
  const [showInstallSteps, setShowInstallSteps] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem('notiva-install-dismissed') === '1';
    } catch {
      // Storage may be unavailable in a private browsing context.
    }
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
      if (!dismissed) setShowInstallHint(true);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setShowInstallHint(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismissInstallHint = () => {
    setShowInstallHint(false);
    try {
      localStorage.setItem('notiva-install-dismissed', '1');
      sessionStorage.setItem('notiva-install-dismissed', '1');
    } catch {
      // Dismissal remains in component state when storage is unavailable.
    }
  };

  const installApp = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const result = await installEvent.userChoice;
    if (result.outcome !== 'accepted') {
      setInstallEvent(null);
      setShowInstallHint(false);
    }
  };

  const getFilterTitle = () => {
    if (activeFilter === 'all') return 'All Notes';
    if (activeFilter === 'pinned') return 'Pinned Notes';
    if (activeFilter === 'drafts') return 'Drafts';
    if (activeFilter === 'trash') return 'Recently Deleted';
    const folder = folders.find((f) => f.id === activeFilter);
    return folder ? folder.name : 'Notes';
  };

  const groupedNotes = groupNotesByDate(notes);

  const cycleSort = () => {
    const order = ['newest', 'oldest', 'alphabetical'];
    const next = order[(order.indexOf(sortBy) + 1) % order.length];
    onSortChange(next);
  };

  return (
    <section
      className={`flex flex-col h-full bg-white dark:bg-neutral-950 border-r border-stone-200/80 dark:border-neutral-800 ${className}`}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-stone-100 dark:border-neutral-900 space-y-3">
        {showInstallHint && (
          <div className="md:hidden rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-100">
            <div className="flex items-start gap-2.5">
              {installEvent ? <Download className="mt-0.5 h-4 w-4 shrink-0" /> : <Share className="mt-0.5 h-4 w-4 shrink-0" />}
              <div className="flex-1">
                <p className="text-xs font-semibold">Install ស្នាមចារ</p>
                <p className="mt-0.5 text-xs leading-relaxed">Get faster access to your notes from your Home Screen.</p>
              </div>
              <button
                type="button"
                onClick={dismissInstallHint}
                className="rounded p-0.5 text-amber-800/70 hover:bg-amber-100 dark:text-amber-200/70 dark:hover:bg-amber-900/60"
                aria-label="Maybe later"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2 pl-6">
              {installEvent ? (
                <button type="button" onClick={installApp} className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">Install App</button>
              ) : (
                <button type="button" onClick={() => setShowInstallSteps((value) => !value)} className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                  {showInstallSteps ? 'Hide steps' : 'How to Install'}
                </button>
              )}
              <button type="button" onClick={dismissInstallHint} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-900/80 hover:bg-amber-100 dark:text-amber-100/80 dark:hover:bg-amber-900/60">Maybe Later</button>
            </div>
            {showInstallSteps && !installEvent && (
              <ol className="ml-10 mt-2 list-decimal space-y-0.5 text-xs leading-relaxed">
                <li>Open this website in Safari.</li>
                <li>Tap the Share button.</li>
                <li>Select Add to Home Screen, then tap Add.</li>
              </ol>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onOpenMobileSidebar && (
              <button
                onClick={onOpenMobileSidebar}
                className="md:hidden p-1.5 -ml-1.5 rounded-lg text-stone-600 dark:text-neutral-300 hover:bg-stone-100 dark:hover:bg-neutral-800"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-lg font-bold tracking-tight text-stone-900 dark:text-neutral-100">
              {getFilterTitle()}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={cycleSort}
              title={`Sort: ${sortBy}`}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-stone-500 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="capitalize hidden sm:inline">{sortBy}</span>
            </button>
            {activeFilter !== 'trash' && (
              <button
                onClick={() => onCreateNote()}
                title="New Note"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-neutral-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-stone-100 dark:bg-neutral-900 border border-transparent focus:border-amber-400/60 focus:bg-white dark:focus:bg-neutral-800 focus:outline-none transition-all placeholder:text-stone-400 dark:placeholder:text-neutral-500"
          />
        </div>
      </div>

      {/* Note List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center px-6">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-neutral-900 flex items-center justify-center text-stone-400 dark:text-neutral-600 mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-stone-600 dark:text-neutral-400">
              {searchQuery ? 'No matching notes found' : 'No notes here yet'}
            </p>
            <p className="text-xs text-stone-400 dark:text-neutral-500 mt-1">
              {searchQuery
                ? 'Try a different search term'
                : activeFilter === 'trash'
                ? 'Deleted notes will appear here'
                : 'Click "New" to create your first note'}
            </p>
          </div>
        ) : (
          groupedNotes.map(([groupName, groupItems]) => (
            <div key={groupName} className="space-y-1">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-neutral-500">
                {groupName}
              </div>
              {groupItems.map((note) => {
                const isSelected = note.id === selectedNoteId;
                return (
                  <div
                    key={note.id}
                    onClick={() => onSelectNote(note.id)}
                    className={`group relative flex gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-500/15 ring-1 ring-amber-400/50 shadow-xs'
                        : 'hover:bg-stone-100/80 dark:hover:bg-neutral-900/80'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {note.isPinned && (
                          <Pin className="w-3 h-3 text-amber-500 shrink-0 fill-amber-500" />
                        )}
                        <h3 className="text-sm font-semibold text-stone-900 dark:text-neutral-100 truncate">
                          {note.title || 'Untitled Note'}
                        </h3>
                        {note.isDraft && !note.isDeleted && (
                          <span className="shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-stone-200/80 dark:bg-neutral-800 text-stone-600 dark:text-neutral-400">
                            Draft
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-500 dark:text-neutral-400 line-clamp-2 mt-1 leading-relaxed">
                        {note.plainText || 'No additional text'}
                      </p>

                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[11px] text-stone-400 dark:text-neutral-500">
                          {formatNoteDate(note.updatedAt)}
                        </span>

                        {/* Quick actions on hover */}
                        <div className="hidden group-hover:flex items-center gap-1">
                          {note.isDeleted ? (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRestoreNote(note.id);
                                }}
                                title="Restore"
                                className="p-1 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-emerald-600"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteNote(note.id, true);
                                }}
                                title="Delete permanently"
                                className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-950/50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTogglePin(note.id);
                                }}
                                title={note.isPinned ? 'Unpin' : 'Pin'}
                                className="p-1 rounded-md hover:bg-stone-200 dark:hover:bg-neutral-800 text-stone-500"
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateNote(note.id);
                                }}
                                title="Duplicate"
                                className="p-1 rounded-md hover:bg-stone-200 dark:hover:bg-neutral-800 text-stone-500"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteNote(note.id, false);
                                }}
                                title="Move to Trash"
                                className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-950/50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {note.thumbnail && (
                      <img
                        src={note.thumbnail}
                        alt=""
                        className="w-14 h-14 rounded-xl object-cover shrink-0 border border-stone-200/60 dark:border-neutral-800"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
