import { db } from '../database/localDatabase';

function generateId(prefix = 'doc') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultSection(overrides = {}) {
  return {
    id: generateId('sec'),
    name: overrides.name || 'Section 1',
    orientation: overrides.orientation || 'portrait', // 'portrait' | 'landscape'
    margins: overrides.margins || { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 }, // mm
    columns: overrides.columns || 1, // 1 | 2 | 3
    differentFirstPage: Boolean(overrides.differentFirstPage),
    differentOddEven: Boolean(overrides.differentOddEven),
    linkToPrevious: overrides.linkToPrevious !== undefined ? Boolean(overrides.linkToPrevious) : false,
    header: overrides.header || { default: '', firstPage: '', evenPage: '' },
    footer: overrides.footer || { default: '', firstPage: '', evenPage: '' },
    pageNumberFormat: overrides.pageNumberFormat || 'arabic', // 'none' | 'arabic' | 'roman-lower' | 'roman-upper'
    pageNumberPosition: overrides.pageNumberPosition || 'footer-center', // 'footer-center' | 'footer-right' | 'header-right'
    restartPageNumber: Boolean(overrides.restartPageNumber),
    startPageNumber: overrides.startPageNumber || 1,
    content: overrides.content || '<p></p>',
  };
}

export function createBookSections() {
  return [
    createDefaultSection({
      name: 'Cover',
      pageNumberFormat: 'none',
      differentFirstPage: true,
      content: '<h1 style="text-align: center;">Book Title</h1><p style="text-align: center;">Subtitle or Author Name</p>',
    }),
    createDefaultSection({
      name: 'Introduction',
      pageNumberFormat: 'roman-lower',
      restartPageNumber: true,
      startPageNumber: 1,
      linkToPrevious: false,
      header: { default: 'Introduction', firstPage: '', evenPage: 'Introduction' },
      content: '<h1>Introduction</h1><p>Write your introduction here...</p>',
    }),
    createDefaultSection({
      name: 'Table of Contents',
      pageNumberFormat: 'roman-lower',
      linkToPrevious: true,
      header: { default: 'Table of Contents', firstPage: '', evenPage: 'Table of Contents' },
      content: '<h1>Table of Contents</h1><p>Use References → Insert Table of Contents to auto-generate from headings.</p>',
    }),
    createDefaultSection({
      name: 'Chapter 1',
      pageNumberFormat: 'arabic',
      restartPageNumber: true,
      startPageNumber: 1,
      linkToPrevious: false,
      differentFirstPage: true,
      header: { default: 'Chapter 1', firstPage: '', evenPage: 'Chapter 1' },
      content: '<h1>Chapter 1: Getting Started</h1><p>Start writing your first chapter...</p>',
    }),
    createDefaultSection({
      name: 'Appendix',
      pageNumberFormat: 'arabic',
      linkToPrevious: false,
      header: { default: 'Appendix', firstPage: '', evenPage: 'Appendix' },
      content: '<h1>Appendix</h1><p>Additional notes, references, or data...</p>',
    }),
  ];
}

export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

export function getDocumentPlainText(sections = []) {
  return sections.map((s) => stripHtml(s.content)).join(' ').trim();
}

export const documentService = {
  async getDocuments() {
    return db.documents.orderBy('updatedAt').reverse().toArray();
  },

  async getDocumentById(id) {
    return db.documents.get(id);
  },

  async createDocument(data = {}) {
    const now = Date.now();
    const sections = data.sections && data.sections.length > 0
      ? data.sections
      : data.template === 'book'
        ? createBookSections()
        : [createDefaultSection({ name: 'Section 1' })];

    const doc = {
      id: generateId('doc'),
      title: data.title ?? (data.template === 'book' ? 'Untitled Book' : 'Untitled Document'),
      sections,
      plainText: getDocumentPlainText(sections),
      folderId: data.folderId || 'folder-personal',
      isPinned: Boolean(data.isPinned),
      isDraft: data.isDraft !== undefined ? Boolean(data.isDraft) : false,
      isDeleted: false,
      deletedAt: null,
      showRuler: data.showRuler !== undefined ? Boolean(data.showRuler) : true,
      zoom: data.zoom || 100,
      createdAt: now,
      updatedAt: now,
    };
    await db.documents.add(doc);
    return doc;
  },

  async updateDocument(id, data) {
    const existing = await db.documents.get(id);
    if (!existing) throw new Error('Document not found');

    const sections = data.sections !== undefined ? data.sections : existing.sections;
    const updates = {
      ...data,
      plainText: getDocumentPlainText(sections),
      updatedAt: Date.now(),
    };

    await db.documents.update(id, updates);
    return { ...existing, ...updates };
  },

  async deleteDocument(id, permanent = false) {
    if (permanent) {
      await db.documents.delete(id);
      return true;
    }
    await db.documents.update(id, {
      isDeleted: true,
      isPinned: false,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return true;
  },

  async restoreDocument(id) {
    await db.documents.update(id, {
      isDeleted: false,
      deletedAt: null,
      updatedAt: Date.now(),
    });
    return db.documents.get(id);
  },

  async duplicateDocument(id) {
    const existing = await db.documents.get(id);
    if (!existing) throw new Error('Document not found');
    const now = Date.now();
    const copy = {
      ...existing,
      id: generateId('doc'),
      title: `${existing.title || 'Untitled Document'} (Copy)`,
      isPinned: false,
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await db.documents.add(copy);
    return copy;
  },

  async pinDocument(id, isPinned) {
    await db.documents.update(id, { isPinned: Boolean(isPinned), updatedAt: Date.now() });
    return db.documents.get(id);
  },
};
