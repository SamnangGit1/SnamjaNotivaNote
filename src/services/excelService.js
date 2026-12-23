import * as XLSX from 'xlsx';
import { db } from '../database/localDatabase';

function toBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') return val.trim().toLowerCase() === 'true' || val.trim() === '1';
  return false;
}

function toTimestamp(val, fallback = Date.now()) {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const num = Number(val);
    if (!Number.isNaN(num)) return num;
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

let linkedFileHandle = null;

function buildWorkbook(notes, folders, attachments) {
  const workbook = XLSX.utils.book_new();

  const notesSheet = XLSX.utils.json_to_sheet(
    notes.map((n) => ({
      id: n.id,
      title: n.title || '',
      content: n.content || '',
      plainText: n.plainText || '',
      folderId: n.folderId || '',
      isPinned: Boolean(n.isPinned),
      isDraft: Boolean(n.isDraft),
      isDeleted: Boolean(n.isDeleted),
      deletedAt: n.deletedAt ?? '',
      fontFamily: n.fontFamily || 'Inter',
      createdAt: n.createdAt ?? Date.now(),
      updatedAt: n.updatedAt ?? Date.now(),
    }))
  );
  XLSX.utils.book_append_sheet(workbook, notesSheet, 'Notes');

  const foldersSheet = XLSX.utils.json_to_sheet(
    folders.map((f) => ({
      id: f.id,
      name: f.name || '',
      color: f.color || '#f59e0b',
      createdAt: f.createdAt ?? Date.now(),
    }))
  );
  XLSX.utils.book_append_sheet(workbook, foldersSheet, 'Folders');

  const attachmentsSheet = XLSX.utils.json_to_sheet(
    attachments.map((a) => ({
      id: a.id,
      noteId: a.noteId || '',
      type: a.type || '',
      data: a.data || '',
      createdAt: a.createdAt ?? Date.now(),
    }))
  );
  XLSX.utils.book_append_sheet(workbook, attachmentsSheet, 'Attachments');

  return workbook;
}

export const excelService = {
  isLinked() {
    return Boolean(linkedFileHandle);
  },

  getLinkedFileName() {
    return linkedFileHandle?.name || null;
  },

  async connectExcelFile() {
    if (!window.showSaveFilePicker) {
      throw new Error('Direct Excel file linking requires Chrome or Edge.');
    }
    linkedFileHandle = await window.showSaveFilePicker({
      suggestedName: 'TripNote_Data.xlsx',
      types: [
        {
          description: 'Excel Workbook',
          accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
          },
        },
      ],
    });
    await this.syncToLinkedFile();
    return linkedFileHandle.name;
  },

  async syncToLinkedFile() {
    if (!linkedFileHandle) return false;
    const [notes, folders, attachments] = await Promise.all([
      db.notes.toArray(),
      db.folders.toArray(),
      db.attachments.toArray(),
    ]);
    const workbook = buildWorkbook(notes, folders, attachments);
    const data = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const writable = await linkedFileHandle.createWritable();
    await writable.write(data);
    await writable.close();
    return true;
  },

  async exportToExcel() {
    const [notes, folders, attachments] = await Promise.all([
      db.notes.toArray(),
      db.folders.toArray(),
      db.attachments.toArray(),
    ]);

    const workbook = buildWorkbook(notes, folders, attachments);
    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `TripNote_Data_${dateStr}.xlsx`);

    return {
      notesCount: notes.length,
      foldersCount: folders.length,
      attachmentsCount: attachments.length,
    };
  },

  async importFromExcel(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });

    const now = Date.now();
    let foldersToPut = [];
    let notesToPut = [];
    let attachmentsToPut = [];

    if (workbook.Sheets.Folders) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets.Folders);
      foldersToPut = rows
        .filter((r) => r.name || r.id)
        .map((r, idx) => ({
          id: String(r.id || `folder-${now}-${idx}`),
          name: String(r.name || 'Untitled Folder'),
          color: String(r.color || '#f59e0b'),
          createdAt: toTimestamp(r.createdAt, now + idx),
        }));
    }

    const notesSheetName = workbook.Sheets.Notes
      ? 'Notes'
      : workbook.SheetNames.find((name) => name !== 'Folders' && name !== 'Attachments');

    if (notesSheetName && workbook.Sheets[notesSheetName]) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[notesSheetName]);
      notesToPut = rows
        .filter((r) => r.title || r.content || r.plainText || r.id)
        .map((r, idx) => ({
          id: String(r.id || `note-${now}-${idx}`),
          title: String(r.title || 'Untitled Note'),
          content: String(r.content || (r.plainText ? `<p>${r.plainText}</p>` : '')),
          plainText: String(r.plainText || ''),
          folderId: r.folderId ? String(r.folderId) : null,
          isPinned: toBool(r.isPinned),
          isDraft: toBool(r.isDraft),
          isDeleted: toBool(r.isDeleted),
          deletedAt: r.deletedAt ? toTimestamp(r.deletedAt, null) : null,
          fontFamily: String(r.fontFamily || 'Inter'),
          createdAt: toTimestamp(r.createdAt, now + idx),
          updatedAt: toTimestamp(r.updatedAt, now + idx),
        }));
    }

    if (workbook.Sheets.Attachments) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets.Attachments);
      attachmentsToPut = rows
        .filter((r) => r.id && r.noteId)
        .map((r, idx) => ({
          id: String(r.id),
          noteId: String(r.noteId),
          type: String(r.type || 'image'),
          data: String(r.data || ''),
          createdAt: toTimestamp(r.createdAt, now + idx),
        }));
    }

    await db.transaction('rw', db.folders, db.notes, db.attachments, async () => {
      if (foldersToPut.length > 0) await db.folders.bulkPut(foldersToPut);
      if (notesToPut.length > 0) await db.notes.bulkPut(notesToPut);
      if (attachmentsToPut.length > 0) await db.attachments.bulkPut(attachmentsToPut);
    });

    return {
      notesCount: notesToPut.length,
      foldersCount: foldersToPut.length,
      attachmentsCount: attachmentsToPut.length,
    };
  },
};
