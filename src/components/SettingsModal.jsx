import React, { useRef, useState } from 'react';
import { X, Sun, Moon, Database, Download, Upload, Trash2 } from 'lucide-react';
import { excelService } from '../services/excelService';
import { clearAllData } from '../database/localDatabase';

export default function SettingsModal({ isOpen, onClose, theme, onToggleTheme, onDataChanged }) {
  const fileInputRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [linkedName, setLinkedName] = useState(() => excelService.getLinkedFileName());

  if (!isOpen) return null;

  const handleLinkExcel = async () => {
    try {
      const name = await excelService.connectExcelFile();
      setLinkedName(name);
      setStatusMsg(`Linked "${name}" — changes will sync to this Excel file.`);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusMsg(`Link failed: ${err.message}`);
      }
    }
  };

  const handleExportExcel = async () => {
    try {
      const res = await excelService.exportToExcel();
      setStatusMsg(`Exported ${res.notesCount} notes and ${res.foldersCount} folders to Excel.`);
    } catch (err) {
      setStatusMsg(`Export failed: ${err.message}`);
    }
  };

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await excelService.importFromExcel(file);
      await onDataChanged?.();
      setStatusMsg(`Imported ${res.notesCount} notes and ${res.foldersCount} folders from Excel.`);
    } catch (err) {
      setStatusMsg(`Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleClearAll = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    try {
      await clearAllData();
      await onDataChanged?.();
      setConfirmClear(false);
      setStatusMsg('All local notes, folders, and attachments have been cleared.');
    } catch (err) {
      setStatusMsg(`Clear failed: ${err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-neutral-800 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 dark:border-neutral-800">
          <h3 className="text-base font-semibold text-stone-900 dark:text-neutral-100">
            Settings
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Appearance */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-900 dark:text-neutral-100">
                Appearance
              </p>
              <p className="text-xs text-stone-500 dark:text-neutral-400">
                Switch between light and dark mode
              </p>
            </div>
            <button
              onClick={onToggleTheme}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-neutral-800 hover:bg-stone-200 dark:hover:bg-neutral-700 text-sm font-medium text-stone-800 dark:text-neutral-200 transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Moon className="w-4 h-4 text-amber-400" />
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>Light</span>
                </>
              )}
            </button>
          </div>

          {/* Excel Backup & Restore */}
          <div className="space-y-2.5 pt-2 border-t border-stone-100 dark:border-neutral-800">
            <div>
              <p className="text-sm font-medium text-stone-900 dark:text-neutral-100">
                Excel Data (.xlsx)
              </p>
              <p className="text-xs text-stone-500 dark:text-neutral-400">
                Export or import your private notes and folders using Excel
              </p>
            </div>

            <button
              onClick={handleLinkExcel}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{linkedName ? `Linked: ${linkedName}` : 'Link Excel File (Auto-Save)'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportExcel}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Excel</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-stone-100 dark:bg-neutral-800 hover:bg-stone-200 dark:hover:bg-neutral-700 text-stone-800 dark:text-neutral-200 text-xs font-medium transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                className="hidden"
              />
            </div>

            <button
              onClick={handleClearAll}
              onMouseLeave={() => setConfirmClear(false)}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                confirmClear
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-600 dark:text-red-400'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmClear ? 'Click again to confirm Clear All' : 'Clear All Data'}</span>
            </button>

            {statusMsg && (
              <p className="text-xs text-stone-600 dark:text-neutral-300 bg-stone-100 dark:bg-neutral-800 px-3 py-2 rounded-lg">
                {statusMsg}
              </p>
            )}
          </div>

          {/* Storage Info */}
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-neutral-950 border border-stone-200/80 dark:border-neutral-800 flex items-start gap-3">
            <Database className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-stone-700 dark:text-neutral-300">
                Local IndexedDB Storage Active
              </p>
              <p className="text-xs text-stone-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                All notes, folders, images, and drawings are automatically saved locally in your
                browser using Dexie.js.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
