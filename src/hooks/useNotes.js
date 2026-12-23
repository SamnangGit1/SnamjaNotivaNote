import { useState, useEffect, useCallback, useMemo } from 'react';
import { seedInitialData } from '../database/localDatabase';
import { noteService } from '../services/noteService';
import { folderService } from '../services/folderService';

export function useNotes() {
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'pinned' | 'drafts' | 'trash' | folderId
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'alphabetical'
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saving' | 'saved' | 'error'

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      await seedInitialData();
      const [allNotes, allFolders] = await Promise.all([
        noteService.getNotes(),
        folderService.getFolders(),
      ]);
      setNotes(allNotes);
      setFolders(allFolders);
      if (allNotes.length > 0 && !selectedNoteId) {
        const firstActive = allNotes.find((n) => !n.isDeleted);
        if (firstActive) setSelectedNoteId(firstActive.id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createNote = useCallback(async (folderIdOverride = null) => {
    const targetFolder =
      folderIdOverride ||
      (!['all', 'pinned', 'drafts', 'trash'].includes(activeFilter) ? activeFilter : 'folder-personal');

    const newNote = await noteService.createNote({
      title: '',
      content: '',
      folderId: targetFolder,
      isDraft: true,
    });
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    if (activeFilter === 'trash') setActiveFilter('all');
    return newNote;
  }, [activeFilter]);

  const updateNote = useCallback(async (id, data) => {
    setSaveStatus('saving');
    try {
      const updated = await noteService.updateNote(id, data);
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
      setSaveStatus('saved');
      return updated;
    } catch (err) {
      setSaveStatus('error');
      throw err;
    }
  }, []);

  const deleteNote = useCallback(async (id, permanent = false) => {
    await noteService.deleteNote(id, permanent);
    if (permanent) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } else {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isDeleted: true, isPinned: false, deletedAt: Date.now() } : n))
      );
    }
    if (selectedNoteId === id) {
      setSelectedNoteId(null);
    }
  }, [selectedNoteId]);

  const restoreNote = useCallback(async (id) => {
    const restored = await noteService.restoreNote(id);
    setNotes((prev) => prev.map((n) => (n.id === id ? restored : n)));
    return restored;
  }, []);

  const duplicateNote = useCallback(async (id) => {
    const copy = await noteService.duplicateNote(id);
    setNotes((prev) => [copy, ...prev]);
    setSelectedNoteId(copy.id);
    return copy;
  }, []);

  const togglePinNote = useCallback(async (id) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const updated = await noteService.pinNote(id, !note.isPinned);
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
  }, [notes]);

  const createFolder = useCallback(async (name, color) => {
    const folder = await folderService.createFolder({ name, color });
    setFolders((prev) => [...prev, folder]);
    return folder;
  }, []);

  const renameFolder = useCallback(async (id, name) => {
    const updated = await folderService.updateFolder(id, { name });
    setFolders((prev) => prev.map((f) => (f.id === id ? updated : f)));
  }, []);

  const deleteFolder = useCallback(async (id) => {
    await folderService.deleteFolder(id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setNotes((prev) => prev.map((n) => (n.folderId === id ? { ...n, folderId: 'folder-personal' } : n)));
    if (activeFilter === id) setActiveFilter('all');
  }, [activeFilter]);

  const filteredNotes = useMemo(() => {
    let list = notes.filter((note) => {
      if (activeFilter === 'trash') return note.isDeleted;
      if (note.isDeleted) return false;
      if (activeFilter === 'pinned') return note.isPinned;
      if (activeFilter === 'drafts') return note.isDraft;
      if (activeFilter !== 'all') return note.folderId === activeFilter;
      return true;
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (n) =>
          (n.title && n.title.toLowerCase().includes(q)) ||
          (n.plainText && n.plainText.toLowerCase().includes(q))
      );
    }

    list = [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned && activeFilter !== 'trash') {
        return a.isPinned ? -1 : 1;
      }
      if (sortBy === 'oldest') return a.updatedAt - b.updatedAt;
      if (sortBy === 'alphabetical') {
        return (a.title || 'Untitled').localeCompare(b.title || 'Untitled');
      }
      return b.updatedAt - a.updatedAt;
    });

    return list;
  }, [notes, activeFilter, searchQuery, sortBy]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  const counts = useMemo(() => {
    const active = notes.filter((n) => !n.isDeleted);
    return {
      all: active.length,
      pinned: active.filter((n) => n.isPinned).length,
      drafts: active.filter((n) => n.isDraft).length,
      trash: notes.filter((n) => n.isDeleted).length,
    };
  }, [notes]);

  return {
    notes: filteredNotes,
    allNotes: notes,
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
    reloadData: loadData,
  };
}
