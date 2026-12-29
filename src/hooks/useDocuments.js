import { useState, useEffect, useCallback } from 'react';
import { documentService } from '../services/documentService';

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saving' | 'saved' | 'error'

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const allDocs = await documentService.getDocuments();
      setDocuments(allDocs);
      if (allDocs.length > 0 && !selectedDocId) {
        const firstActive = allDocs.find((d) => !d.isDeleted);
        if (firstActive) setSelectedDocId(firstActive.id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const createDocument = useCallback(async (options = {}) => {
    const newDoc = await documentService.createDocument(options);
    setDocuments((prev) => [newDoc, ...prev]);
    setSelectedDocId(newDoc.id);
    return newDoc;
  }, []);

  const updateDocument = useCallback(async (id, data) => {
    setSaveStatus('saving');
    try {
      const updated = await documentService.updateDocument(id, data);
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      setSaveStatus('saved');
      return updated;
    } catch (err) {
      setSaveStatus('error');
      throw err;
    }
  }, []);

  const deleteDocument = useCallback(async (id, permanent = false) => {
    await documentService.deleteDocument(id, permanent);
    if (permanent) {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } else {
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, isDeleted: true, isPinned: false, deletedAt: Date.now() } : d))
      );
    }
    if (selectedDocId === id) {
      setSelectedDocId(null);
    }
  }, [selectedDocId]);

  const restoreDocument = useCallback(async (id) => {
    const restored = await documentService.restoreDocument(id);
    setDocuments((prev) => prev.map((d) => (d.id === id ? restored : d)));
    return restored;
  }, []);

  const duplicateDocument = useCallback(async (id) => {
    const copy = await documentService.duplicateDocument(id);
    setDocuments((prev) => [copy, ...prev]);
    setSelectedDocId(copy.id);
    return copy;
  }, []);

  const togglePinDocument = useCallback(async (id) => {
    const doc = documents.find((d) => d.id === id);
    if (!doc) return;
    const updated = await documentService.pinDocument(id, !doc.isPinned);
    setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
  }, [documents]);

  const selectedDocument = documents.find((d) => d.id === selectedDocId) || null;

  return {
    documents,
    loading,
    selectedDocument,
    selectedDocId,
    setSelectedDocId,
    saveStatus,
    createDocument,
    updateDocument,
    deleteDocument,
    restoreDocument,
    duplicateDocument,
    togglePinDocument,
    reloadDocuments: loadDocuments,
  };
}
