import Dexie from 'dexie';

export const db = new Dexie('TripNoteDB');

db.version(1).stores({
  notes: 'id, folderId, isPinned, isDraft, isDeleted, updatedAt, createdAt, title',
  folders: 'id, name, createdAt',
  attachments: 'id, noteId, type, createdAt',
  preferences: 'key',
});

db.version(2).stores({
  notes: 'id, folderId, isPinned, isDraft, isDeleted, updatedAt, createdAt, title',
  documents: 'id, folderId, isPinned, isDraft, isDeleted, updatedAt, createdAt, title',
  folders: 'id, name, createdAt',
  attachments: 'id, noteId, type, createdAt',
  preferences: 'key',
});

export async function seedInitialData() {
  if (typeof window === 'undefined') return;
  let hasSeeded;
  try {
    hasSeeded = localStorage.getItem('tripnote_cleared_v2');
  } catch {
    // Safari private browsing can deny localStorage. Keep the IndexedDB data and
    // allow the app to continue instead of treating storage denial as a load error.
    return;
  }
  if (!hasSeeded) {
    await clearAllData();
    try {
      localStorage.setItem('tripnote_cleared_v2', '1');
    } catch {
      // The clear marker is only a one-time migration guard, not app storage.
    }
  }
}

export async function clearAllData() {
  await db.transaction('rw', db.notes, db.folders, db.attachments, async () => {
    await db.notes.clear();
    await db.folders.clear();
    await db.attachments.clear();
  });
}
