import { db } from '../database/localDatabase';

function generateId() {
  return `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const folderService = {
  async getFolders() {
    return db.folders.orderBy('createdAt').toArray();
  },

  async createFolder(data) {
    const folder = {
      id: generateId(),
      name: data.name?.trim() || 'New Folder',
      color: data.color || '#f59e0b',
      createdAt: Date.now(),
    };
    await db.folders.add(folder);
    return folder;
  },

  async updateFolder(id, data) {
    await db.folders.update(id, data);
    return db.folders.get(id);
  },

  async deleteFolder(id) {
    // Move notes in this folder to default 'folder-personal' or null
    await db.notes.where('folderId').equals(id).modify({ folderId: 'folder-personal' });
    await db.folders.delete(id);
    return true;
  },
};
