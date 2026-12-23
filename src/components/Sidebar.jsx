import React, { useState } from 'react';
import {
  FileText,
  Pin,
  FileEdit,
  Trash2,
  Folder,
  FolderPlus,
  Settings,
  Check,
  X,
  Pencil,
} from 'lucide-react';

export default function Sidebar({
  activeFilter,
  onSelectFilter,
  folders,
  counts,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onOpenSettings,
  className = '',
}) {
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setIsCreatingFolder(false);
  };

  const handleRenameSubmit = async (e, id) => {
    e.preventDefault();
    if (!editingName.trim()) return;
    await onRenameFolder(id, editingName.trim());
    setEditingFolderId(null);
  };

  const navItems = [
    { id: 'all', label: 'All Notes', icon: FileText, count: counts.all },
    { id: 'pinned', label: 'Pinned', icon: Pin, count: counts.pinned },
    { id: 'drafts', label: 'Drafts', icon: FileEdit, count: counts.drafts },
    { id: 'trash', label: 'Recently Deleted', icon: Trash2, count: counts.trash },
  ];

  return (
    <aside
      className={`flex flex-col h-full bg-stone-100/80 dark:bg-neutral-900/90 border-r border-stone-200/80 dark:border-neutral-800 select-none ${className}`}
    >
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-stone-200/60 dark:border-neutral-800/80">
        <img
          src="/logo%20(2).png"
          alt=""
          className="w-9 h-9 rounded-xl shadow-sm shrink-0"
        />
        <div className="min-w-0">
          <h1 className="text-sm font-bold tracking-tight text-stone-900 dark:text-neutral-100">
            ស្នាមចារ
          </h1>
          <p className="text-[11px] text-stone-500 dark:text-neutral-400">Notiva Notes</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectFilter(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-200/60 dark:hover:bg-neutral-800/70 hover:text-stone-900 dark:hover:text-neutral-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'text-stone-400 dark:text-neutral-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Folders Section */}
        <div>
          <div className="flex items-center justify-between px-3 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-neutral-500">
              Folders
            </span>
            <button
              onClick={() => setIsCreatingFolder(true)}
              title="Create Folder"
              className="p-1 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-stone-200/60 dark:hover:bg-neutral-800 transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {isCreatingFolder && (
            <form onSubmit={handleCreateSubmit} className="px-2 mb-2 flex items-center gap-1">
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="flex-1 min-w-0 px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-stone-300 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
              <button
                type="submit"
                className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingFolder(false)}
                className="p-1 text-stone-400 hover:text-stone-600 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            {folders.map((folder) => {
              const isActive = activeFilter === folder.id;
              const isEditing = editingFolderId === folder.id;

              if (isEditing) {
                return (
                  <form
                    key={folder.id}
                    onSubmit={(e) => handleRenameSubmit(e, folder.id)}
                    className="px-2 py-1 flex items-center gap-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-amber-400 focus:outline-none"
                    />
                    <button type="submit" className="p-1 text-emerald-600">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingFolderId(null)}
                      className="p-1 text-stone-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={folder.id}
                  className={`group flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-200/60 dark:hover:bg-neutral-800/70 hover:text-stone-900 dark:hover:text-neutral-200'
                  }`}
                  onClick={() => onSelectFilter(folder.id)}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Folder className="w-4 h-4 shrink-0 text-amber-500" />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <div className="hidden group-hover:flex items-center gap-0.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(folder.id);
                        setEditingName(folder.name);
                      }}
                      title="Rename folder"
                      className="p-1 rounded hover:bg-stone-300/60 dark:hover:bg-neutral-700 text-stone-500"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    {folder.id !== 'folder-personal' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFolder(folder.id);
                        }}
                        title="Delete folder"
                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/50 text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Settings */}
      <div className="p-2.5 border-t border-stone-200/60 dark:border-neutral-800/80">
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-stone-600 dark:text-neutral-400 hover:bg-stone-200/60 dark:hover:bg-neutral-800/70 hover:text-stone-900 dark:hover:text-neutral-200 transition-colors"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <p className="px-3 pt-2 text-[10px] leading-relaxed text-stone-400 dark:text-neutral-500">
          © {new Date().getFullYear()} Mr. Samnang Form
          <span className="block">CEO, VSTechGroup</span>
        </p>
      </div>
    </aside>
  );
}
