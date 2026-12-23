import Dexie from 'dexie';

export const db = new Dexie('TripNoteDB');

db.version(1).stores({
  notes: 'id, folderId, isPinned, isDraft, isDeleted, updatedAt, createdAt, title',
  folders: 'id, name, createdAt',
  attachments: 'id, noteId, type, createdAt',
  preferences: 'key',
});

export async function seedInitialData() {
  if (typeof window !== 'undefined' && !localStorage.getItem('tripnote_cleared_v2')) {
    await clearAllData();
    localStorage.setItem('tripnote_cleared_v2', '1');
  }
}

export async function clearAllData() {
  await db.transaction('rw', db.notes, db.folders, db.attachments, async () => {
    await db.notes.clear();
    await db.folders.clear();
    await db.attachments.clear();
  });
}
