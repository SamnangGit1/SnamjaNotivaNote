import { db } from '../database/localDatabase';

export const storageService = {
  async getPreference(key, defaultValue = null) {
    const record = await db.preferences.get(key);
    return record ? record.value : defaultValue;
  },

  async setPreference(key, value) {
    await db.preferences.put({ key, value });
    return value;
  },

  async saveAttachment(noteId, type, dataUrl, name = '') {
    const attachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      noteId,
      type, // 'image' | 'drawing'
      dataUrl,
      name,
      createdAt: Date.now(),
    };
    await db.attachments.add(attachment);
    return attachment;
  },

  async getAttachmentsByNote(noteId) {
    return db.attachments.where('noteId').equals(noteId).toArray();
  },

  async deleteAttachment(id) {
    await db.attachments.delete(id);
    return true;
  },
};
