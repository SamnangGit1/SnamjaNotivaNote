import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import FontFamily from '@tiptap/extension-font-family';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import {
  ChevronLeft,
  Pin,
  Share2,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Folder,
  FileText,
} from 'lucide-react';
import { FontSizeExtension } from './FontSizeExtension';
import { ParagraphSpacingExtension } from './ParagraphSpacingExtension';
import EditorToolbar from './EditorToolbar';
import DrawingModal from './DrawingModal';
import ImageLayoutToolbar from './ImageLayoutToolbar';
import SymbolPickerModal from './SymbolPickerModal';
import FloatingCanvasLayer from './FloatingCanvasLayer';
import LayersPanel from './LayersPanel';
import { sharingService } from '../services/sharingService';
import { TextBoxExtension } from './TextBoxExtension';

const DraggableResizableImage = Image.extend({
  inline() {
    return true;
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      layout: {
        default: 'inline',
        parseHTML: (element) => element.getAttribute('data-layout') || 'inline',
        renderHTML: (attributes) => ({
          'data-layout': attributes.layout || 'inline',
        }),
      },
      alignment: {
        default: 'left',
        parseHTML: (element) => element.getAttribute('data-alignment') || 'left',
        renderHTML: (attributes) => ({
          'data-alignment': attributes.alignment || 'left',
        }),
      },
      width: {
        default: null,
        parseHTML: (element) => {
          const w = element.getAttribute('width') || element.style.width;
          return w ? parseInt(w, 10) || null : null;
        },
        renderHTML: (attributes) =>
          attributes.width ? { width: attributes.width } : {},
      },
      height: {
        default: null,
        parseHTML: (element) => {
          const h = element.getAttribute('height') || element.style.height;
          return h ? parseInt(h, 10) || null : null;
        },
        renderHTML: (attributes) =>
          attributes.height ? { height: attributes.height } : {},
      },
      borderRadius: {
        default: 8,
        parseHTML: (element) =>
          parseInt(element.getAttribute('data-radius') || '8', 10),
        renderHTML: (attributes) => ({
          'data-radius': attributes.borderRadius ?? 8,
        }),
      },
      borderWidth: {
        default: 0,
        parseHTML: (element) =>
          parseInt(element.getAttribute('data-border') || '0', 10),
        renderHTML: (attributes) => ({
          'data-border': attributes.borderWidth ?? 0,
        }),
      },
      offsetX: { default: 0, parseHTML: e => Number(e.getAttribute('data-offset-x') || 0), renderHTML: a => ({ 'data-offset-x': a.offsetX || 0 }) },
      offsetY: { default: 0, parseHTML: e => Number(e.getAttribute('data-offset-y') || 0), renderHTML: a => ({ 'data-offset-y': a.offsetY || 0 }) },
      crop: { default: 0, parseHTML: e => Number(e.getAttribute('data-crop') || 0), renderHTML: a => ({ 'data-crop': a.crop || 0 }) },
    };
  },

  addNodeView() {
    const createNodeView = this.parent?.();
    if (!createNodeView) return null;

    return (options) => {
      const nodeView = createNodeView(options);
      const imageElement = nodeView.dom.querySelector('img');
      if (imageElement) {
        imageElement.draggable = true;
        imageElement.style.cursor = 'grab';
      }
      const container = nodeView.dom;
      const updateLayout = () => {
        const layout = imageElement?.getAttribute('data-layout') || 'inline';
        const alignment = imageElement?.getAttribute('data-alignment') || 'left';
        const radius = imageElement?.getAttribute('data-radius') || '8';
        const border = imageElement?.getAttribute('data-border') || '0';
        const offsetX = Number(imageElement?.getAttribute('data-offset-x') || 0);
        const offsetY = Number(imageElement?.getAttribute('data-offset-y') || 0);
        const crop = Number(imageElement?.getAttribute('data-crop') || 0);

        container.dataset.imageLayout = layout;
        container.dataset.imageAlignment = alignment;
        if (imageElement) {
          imageElement.draggable = false;
          imageElement.style.touchAction = layout === 'behind' || layout === 'in-front' ? 'none' : '';
          imageElement.style.cursor = layout === 'behind' || layout === 'in-front' ? 'move' : 'grab';
        }

        if (imageElement) {
          imageElement.style.borderRadius = `${radius}px`;
          imageElement.style.border =
            Number(border) > 0 ? `${border}px solid #f59e0b` : 'none';
          imageElement.style.clipPath = crop > 0 ? `inset(${crop}% round ${radius}px)` : '';
        }

        if (layout === 'square' || layout === 'tight') {
          container.style.float = alignment === 'right' ? 'right' : 'left';
          container.style.display = 'inline-block';
          container.style.margin =
            alignment === 'right'
              ? '0.35rem 0 0.65rem 1rem'
              : '0.35rem 1rem 0.65rem 0';
          container.style.zIndex = '1';
          if (layout === 'tight' && imageElement) imageElement.style.shapeOutside = 'margin-box';
          else if (imageElement) imageElement.style.shapeOutside = '';
        } else if (layout === 'top-bottom') {
          container.style.float = 'none';
          container.style.display = 'block';
          container.style.textAlign = alignment;
          container.style.margin = '0.75rem 0';
          container.style.zIndex = '1';
        } else if (layout === 'inline') {
          container.style.float = 'none';
          container.style.display = 'inline-block';
          container.style.position = 'static';
          container.style.textAlign = alignment;
          container.style.margin = '0.25rem';
          container.style.zIndex = '1';
        } else if (layout === 'behind') {
          container.style.float = 'none';
          container.style.position = 'absolute';
          container.style.left = `${offsetX}px`;
          container.style.top = `${offsetY}px`;
          container.style.zIndex = '0';
          container.style.opacity = '0.45';
          container.style.margin = '0';
        } else if (layout === 'in-front') {
          container.style.float = 'none';
          container.style.position = 'absolute';
          container.style.left = `${offsetX}px`;
          container.style.top = `${offsetY}px`;
          container.style.zIndex = '20';
          container.style.opacity = '1';
          container.style.margin = '0.25rem';
        } else {
          container.style.float = 'none';
          container.style.display = 'inline-block';
          container.style.position = 'static';
          container.style.left = '';
          container.style.top = '';
          container.style.opacity = '1';
          container.style.margin = '0.25rem 0.25rem';
        }
      };
      updateLayout();
      let drag = null;
      const onPointerDown = (event) => {
        const layout = imageElement?.getAttribute('data-layout') || 'inline';
        if (!['behind', 'in-front'].includes(layout) || event.target.closest('[data-resize-handle]')) return;
        event.preventDefault();
        drag = { x: event.clientX, y: event.clientY, left: Number(imageElement.getAttribute('data-offset-x') || 0), top: Number(imageElement.getAttribute('data-offset-y') || 0) };
        imageElement.setPointerCapture?.(event.pointerId);
      };
      const onPointerMove = (event) => {
        if (!drag) return;
        const pos = options.getPos();
        if (typeof pos === 'number') {
          const currentNode = options.view.state.doc.nodeAt(pos);
          if (currentNode) options.view.dispatch(options.view.state.tr.setNodeMarkup(pos, undefined, {
            ...currentNode.attrs,
            offsetX: drag.left + event.clientX - drag.x,
            offsetY: drag.top + event.clientY - drag.y,
          }));
        }
      };
      const onPointerUp = () => { drag = null; };
      imageElement?.addEventListener('pointerdown', onPointerDown);
      imageElement?.addEventListener('pointermove', onPointerMove);
      imageElement?.addEventListener('pointerup', onPointerUp);
      const layoutObserver = new MutationObserver(updateLayout);
      if (imageElement) {
        layoutObserver.observe(imageElement, {
          attributes: true,
          attributeFilter: [
            'data-layout',
            'data-alignment',
            'data-radius',
            'data-border',
            'data-offset-x', 'data-offset-y', 'data-crop',
          ],
        });
      }
      const destroy = nodeView.destroy?.bind(nodeView);
      nodeView.destroy = () => {
        layoutObserver.disconnect();
        imageElement?.removeEventListener('pointerdown', onPointerDown);
        imageElement?.removeEventListener('pointermove', onPointerMove);
        imageElement?.removeEventListener('pointerup', onPointerUp);
        destroy?.();
      };
      return nodeView;
    };
  },
});

export default function NoteEditor({
  note,
  folders,
  saveStatus,
  onUpdateNote,
  onDeleteNote,
  onTogglePin,
  onOpenShare,
  onBackMobile,
}) {
  const [title, setTitle] = useState('');
  const [isDrawingOpen, setIsDrawingOpen] = useState(false);
  const [isSymbolModalOpen, setIsSymbolModalOpen] = useState(false);
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);
  const [floatingObjects, setFloatingObjects] = useState(
    () => note?.floatingObjects || [],
  );
  const [selectedFloatingId, setSelectedFloatingId] = useState(null);

  useEffect(() => {
    setFloatingObjects(note?.floatingObjects || []);
    setSelectedFloatingId(null);
  }, [note?.id]);

  useEffect(() => {
    if (!note?.shareId) return;
    const timer = setInterval(() => {
      if (document.activeElement?.closest('.ProseMirror')) return;
      sharingService
        .fetchSharedNote(note.shareId)
        .then((remote) => {
          if (!remote) return;
          const remoteTime = new Date(remote.updated_at).getTime();
          const localTime = note?.updatedAt
            ? new Date(note.updatedAt).getTime()
            : 0;
          if (remoteTime <= localTime) return;
          const remoteObjs = remote.floating_objects || [];
          setFloatingObjects(remoteObjs);
          onUpdateNote(note.id, {
            title: remote.title,
            content: remote.content,
            floatingObjects: remoteObjs,
          });
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [note?.shareId, note?.id, note?.updatedAt]);

  useEffect(() => {
    if (!note?.shareId) return;
    const syncTimer = setTimeout(() => {
      sharingService
        .updateSharedNote(note.shareId, {
          title: note.title || '',
          content: note.content || '',
          floating_objects: floatingObjects || [],
        })
        .catch(() => {});
    }, 800);
    return () => clearTimeout(syncTimer);
  }, [note?.shareId, note?.title, note?.content, floatingObjects]);

  const updateFloatingObjects = (updater) => {
    const next =
      typeof updater === 'function' ? updater(floatingObjects) : updater;
    setFloatingObjects(next);
    if (note?.id) {
      onUpdateNote(note.id, { floatingObjects: next });
    }
  };
  const [isTextBoxDrawing, setIsTextBoxDrawing] = useState(false);
  const [textBoxDraft, setTextBoxDraft] = useState(null);
  const saveTimerRef = useRef(null);
  const currentNoteIdRef = useRef(null);
  const textBoxDrawStartRef = useRef(null);

  const editor = useEditor({
    parseOptions: { preserveWhitespace: 'full' },
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      FontFamily,
      FontSizeExtension,
      ParagraphSpacingExtension,
      TextBoxExtension,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      DraggableResizableImage.configure({
        inline: true,
        allowBase64: true,
        resize: {
          enabled: true,
          alwaysPreserveAspectRatio: true,
        },
      }),
      Placeholder.configure({
        placeholder: 'Start writing in English, ភាសាខ្មែរ, or 中文...',
      }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'prose prose-stone dark:prose-invert max-w-none focus:outline-none',
      },
      handlePaste: (view, event) => {
        const items = Array.from(event.clipboardData?.items || []);
        const imageItem = items.find((item) => item.type.startsWith('image/'));
        if (imageItem) {
          event.preventDefault();
          const file = imageItem.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              view.dispatch(
                view.state.tr.replaceSelectionWith(
                  view.state.schema.nodes.image.create({ src: reader.result })
                )
              );
            };
            reader.readAsDataURL(file);
          }
          return true;
        }
        return false;
      },
      handleKeyDown: (view, event) => {
        if (event.key !== 'Tab') return false;
        const { state, dispatch } = view;
        const { $from } = state.selection;
        for (let d = $from.depth; d > 0; d--) {
          const name = $from.node(d).type.name;
          if (
            name === 'bulletList' ||
            name === 'orderedList' ||
            name === 'taskList' ||
            name === 'table'
          ) {
            return false;
          }
        }
        event.preventDefault();
        if (event.shiftKey) {
          const lineStart = $from.start();
          const textBefore = state.doc.textBetween(lineStart, $from.pos, '\n');
          const match = textBefore.match(/^(\t|[\u00A0 ]{1,4})/);
          if (match) {
            dispatch(state.tr.delete(lineStart, lineStart + match[0].length));
          }
        } else {
          dispatch(state.tr.insertText('\u00A0\u00A0\u00A0\u00A0'));
        }
        return true;
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files || []);
        const imageFile = files.find((f) => f.type.startsWith('image/'));
        if (imageFile) {
          event.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            view.dispatch(
              view.state.tr.replaceSelectionWith(
                view.state.schema.nodes.image.create({ src: reader.result })
              )
            );
          };
          reader.readAsDataURL(imageFile);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (!currentNoteIdRef.current) return;
      const html = ed.getHTML();
      scheduleSave(currentNoteIdRef.current, { content: html });
    },
  });

  const scheduleSave = useCallback(
    (noteId, data) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        onUpdateNote(noteId, data);
      }, 400);
    },
    [onUpdateNote]
  );

  // Sync note into editor when selectedNote changes
  useEffect(() => {
    if (!note) {
      currentNoteIdRef.current = null;
      setTitle('');
      editor?.commands.setContent('');
      return;
    }

    if (currentNoteIdRef.current !== note.id) {
      currentNoteIdRef.current = note.id;
      setTitle(note.title || '');
      if (editor && editor.getHTML() !== (note.content || '')) {
        editor.commands.setContent(note.content || '', false, {
          preserveWhitespace: 'full',
        });
      }
    }
  }, [note, editor]);

  const handleTitleChange = (e) => {
    const val = e.target.value;
    setTitle(val);
    if (note) {
      scheduleSave(note.id, { title: val });
    }
  };

  const handleOpenShare = () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    onUpdateNote(note.id, {
      title,
      content: editor?.getHTML() || note.content || '',
    });
    onOpenShare();
  };

  const handleInsertImage = (dataUrl) => {
    const maxZ = Math.max(0, ...floatingObjects.map((o) => o.zIndex || 1));
    const newImg = {
      id: `img-${Date.now()}`,
      type: 'image',
      content: dataUrl,
      x: 80,
      y: 120,
      w: 220,
      h: 220,
      rotation: 0,
      zIndex: Math.max(10, maxZ + 1),
      wrapMode: 'in-front',
      positionMode: 'fix-position',
      locked: false,
      visible: true,
    };
    updateFloatingObjects((prev) => [...prev, newImg]);
    setSelectedFloatingId(newImg.id);
  };

  const handleInsertTextBox = () => {
    editor?.chain().focus().insertTextBox().run();
  };

  const handleTextBoxPointerDown = (event) => {
    if (!isTextBoxDrawing || !editor?.view.dom.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = {
      clientX: event.clientX,
      clientY: event.clientY,
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };
    textBoxDrawStartRef.current = point;
    setTextBoxDraft({ left: point.x, top: point.y, width: 1, height: 1 });
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleTextBoxPointerMove = (event) => {
    const start = textBoxDrawStartRef.current;
    if (!isTextBoxDrawing || !start) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    setTextBoxDraft({
      left: Math.min(start.x, x),
      top: Math.min(start.y, y),
      width: Math.max(1, Math.abs(x - start.x)),
      height: Math.max(1, Math.abs(y - start.y)),
    });
  };

  const handleTextBoxPointerUp = (event) => {
    const start = textBoxDrawStartRef.current;
    if (!isTextBoxDrawing || !start || !editor) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const width = Math.max(120, Math.abs(event.clientX - start.clientX));
    const height = Math.max(64, Math.abs(event.clientY - start.clientY));
    const target = editor.view.posAtCoords({ left: start.clientX, top: start.clientY });
    textBoxDrawStartRef.current = null;
    setTextBoxDraft(null);
    setIsTextBoxDrawing(false);
    if (!target) return;
    const safeWidth = Math.min(width, Math.max(120, bounds.width));
    editor
      .chain()
      .focus()
      .setTextSelection(target.pos)
      .insertTextBox({ width: safeWidth, height })
      .run();
  };

  if (!note) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-neutral-950 text-center p-8">
        <div className="w-16 h-16 rounded-3xl bg-stone-100 dark:bg-neutral-900 flex items-center justify-center text-stone-400 dark:text-neutral-600 mb-4">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-base font-semibold text-stone-700 dark:text-neutral-300">
          Select a note to view or edit
        </h3>
        <p className="text-sm text-stone-400 dark:text-neutral-500 mt-1 max-w-xs">
          Choose a note from the list or create a new one to start writing.
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-950 min-w-0">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-2.5 border-b border-stone-100 dark:border-neutral-900">
        <div className="flex items-center gap-2 min-w-0">
          {onBackMobile && (
            <button
              onClick={onBackMobile}
              className="md:hidden flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-medium text-sm -ml-1 pr-2 py-1"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Notes</span>
            </button>
          )}

          {/* Folder Selector */}
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-neutral-400 bg-stone-100 dark:bg-neutral-900 px-2.5 py-1 rounded-lg">
            <Folder className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={note.folderId || 'folder-personal'}
              onChange={(e) => onUpdateNote(note.id, { folderId: e.target.value })}
              className="bg-transparent focus:outline-none cursor-pointer font-medium"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id} className="dark:bg-neutral-900">
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* Save Status */}
          <div className="hidden sm:flex items-center gap-1 text-xs text-stone-400 dark:text-neutral-500 ml-2">
            {saveStatus === 'saving' && (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                <span>Saving...</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Saved</span>
              </>
            )}
            {saveStatus === 'error' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                <span>Error saving</span>
              </>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onTogglePin(note.id)}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
            className={`p-2 rounded-xl transition-colors ${
              note.isPinned
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-neutral-900'
            }`}
          >
            <Pin className={`w-4 h-4 ${note.isPinned ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={handleOpenShare}
            title="Share & Export"
            className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-neutral-900 transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDeleteNote(note.id, note.isDeleted)}
            title={note.isDeleted ? 'Delete permanently' : 'Move to Trash'}
            className="p-2 rounded-xl text-stone-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Rich Text Toolbar */}
      <div className="flex items-center justify-end border-b border-stone-200 bg-stone-50/70 px-3 py-1 dark:border-neutral-800 dark:bg-neutral-900/70">
        <button
          type="button"
          onClick={() => setShowToolbar((v) => !v)}
          className="rounded-md px-2 py-0.5 text-[11px] font-medium text-stone-500 hover:bg-stone-200/60 dark:text-neutral-400 dark:hover:bg-neutral-800"
        >
          {showToolbar ? 'Hide Toolbar ▲' : 'Show Toolbar ▼'}
        </button>
      </div>
      {showToolbar && (
      <EditorToolbar
        editor={editor}
        onInsertImage={handleInsertImage}
        onOpenDrawing={() => setIsDrawingOpen(true)}
        onOpenSymbolPicker={() => setIsSymbolModalOpen(true)}
        onToggleLayers={() => setIsLayersOpen((v) => !v)}
        onInsertTextBox={handleInsertTextBox}
        onStartDrawTextBox={() => setIsTextBoxDrawing(true)}
      />
      )}

      {/* Editor Content Area */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-6">
        <div
          className={`relative max-w-3xl mx-auto ${isTextBoxDrawing ? 'cursor-crosshair select-none' : ''}`}
          onPointerDownCapture={handleTextBoxPointerDown}
          onPointerMoveCapture={handleTextBoxPointerMove}
          onPointerUpCapture={handleTextBoxPointerUp}
          onPointerCancelCapture={handleTextBoxPointerUp}
          onKeyDownCapture={(event) => {
            if (isTextBoxDrawing && event.key === 'Escape') {
              event.preventDefault();
              textBoxDrawStartRef.current = null;
              setTextBoxDraft(null);
              setIsTextBoxDrawing(false);
            }
          }}
        >
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="Note Title"
            className="w-full text-2xl sm:text-3xl font-bold tracking-tight bg-transparent text-stone-900 dark:text-neutral-100 placeholder:text-stone-300 dark:placeholder:text-neutral-700 focus:outline-none mb-4"
          />

          <ImageLayoutToolbar editor={editor} />
          <div className="relative flex flex-1">
            <div className="relative flex-1">
              <EditorContent editor={editor} />
              <FloatingCanvasLayer
                objects={floatingObjects}
                selectedId={selectedFloatingId}
                onSelect={setSelectedFloatingId}
                onChangeObjects={updateFloatingObjects}
              />
            </div>
            <LayersPanel
              isOpen={isLayersOpen}
              onClose={() => setIsLayersOpen(false)}
              objects={floatingObjects}
              selectedId={selectedFloatingId}
              onSelect={setSelectedFloatingId}
              onChangeObjects={setFloatingObjects}
            />
          </div>
          {isTextBoxDrawing && !textBoxDraft && (
            <div className="pointer-events-none fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
              Drag on the note to draw a text box · Esc to cancel
            </div>
          )}
          {textBoxDraft && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-40 rounded-lg border-2 border-dashed border-amber-500 bg-amber-100/20"
              style={{
                left: textBoxDraft.left,
                top: textBoxDraft.top,
                width: textBoxDraft.width,
                height: textBoxDraft.height,
              }}
            />
          )}
        </div>
      </div>

      {/* Drawing Modal */}
      <DrawingModal
        isOpen={isDrawingOpen}
        onClose={() => setIsDrawingOpen(false)}
        onSave={handleInsertImage}
      />

      <SymbolPickerModal
        isOpen={isSymbolModalOpen}
        onClose={() => setIsSymbolModalOpen(false)}
        onInsertText={({ char, fontFamily }) => {
          editor
            ?.chain()
            .focus()
            .insertContent(`<span style="font-family: '${fontFamily}', sans-serif;">${char}</span>`)
            .run();
        }}
        onInsertObject={({ char, fontFamily, color, opacity }) => {
          const maxZ = Math.max(0, ...floatingObjects.map((o) => o.zIndex || 1));
          const newObj = {
            id: `sym-${Date.now()}`,
            type: 'symbol',
            content: char,
            fontFamily,
            color,
            opacity,
            x: 80,
            y: 80,
            w: 72,
            h: 72,
            rotation: 0,
            zIndex: Math.max(10, maxZ + 1),
            locked: false,
            visible: true,
          };
          updateFloatingObjects((prev) => [...prev, newObj]);
          setSelectedFloatingId(newObj.id);
        }}
      />
    </main>
  );
}
