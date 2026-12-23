import { db } from '../database/localDatabase';

function generateId(prefix = 'note') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

export function extractFirstImage(html) {
  if (!html) return null;
  const match = html.match(/<img[^>]+src="([^">]+)"/i);
  return match ? match[1] : null;
}

export const noteService = {
  async getNotes() {
    return db.notes.orderBy('updatedAt').reverse().toArray();
  },

  async getNoteById(id) {
    return db.notes.get(id);
  },

  async createNote(data = {}) {
    const now = Date.now();
    const content = data.content || '';
    const note = {
      id: generateId('note'),
      title: data.title ?? '',
      content,
      plainText: stripHtml(content),
      thumbnail: extractFirstImage(content),
      folderId: data.folderId || 'folder-personal',
      isPinned: Boolean(data.isPinned),
      isDraft: data.isDraft !== undefined ? Boolean(data.isDraft) : true,
      isDeleted: false,
      deletedAt: null,
      fontFamily: data.fontFamily || 'Inter',
      createdAt: now,
      updatedAt: now,
    };
    await db.notes.add(note);
    return note;
  },

  async updateNote(id, data) {
    const existing = await db.notes.get(id);
    if (!existing) throw new Error('Note not found');

    const content = data.content !== undefined ? data.content : existing.content;
    const title = data.title !== undefined ? data.title : existing.title;
    const plainText = stripHtml(content);

    // A note is a draft if explicitly set, or if it has very little content and no title
    const isDraft =
      data.isDraft !== undefined
        ? data.isDraft
        : !title.trim() && plainText.length < 15;

    const updates = {
      ...data,
      plainText,
      thumbnail: extractFirstImage(content),
      isDraft,
      updatedAt: Date.now(),
    };

    await db.notes.update(id, updates);
    return { ...existing, ...updates };
  },

  async deleteNote(id, permanent = false) {
    if (permanent) {
      await db.attachments.where('noteId').equals(id).delete();
      await db.notes.delete(id);
      return true;
    }
    await db.notes.update(id, {
      isDeleted: true,
      isPinned: false,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return true;
  },

  async restoreNote(id) {
    await db.notes.update(id, {
      isDeleted: false,
      deletedAt: null,
      updatedAt: Date.now(),
    });
    return db.notes.get(id);
  },

  async duplicateNote(id) {
    const existing = await db.notes.get(id);
    if (!existing) throw new Error('Note not found');
    return this.createNote({
      title: existing.title ? `${existing.title} (Copy)` : 'Untitled (Copy)',
      content: existing.content,
      folderId: existing.folderId,
      isPinned: false,
      isDraft: existing.isDraft,
      fontFamily: existing.fontFamily,
    });
  },

  async pinNote(id, isPinned) {
    await db.notes.update(id, {
      isPinned: Boolean(isPinned),
      updatedAt: Date.now(),
    });
    return db.notes.get(id);
  },
};
