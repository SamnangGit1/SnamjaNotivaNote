import React, { useEffect, useState } from 'react';
import { Loader2, Eye } from 'lucide-react';
import { sharingService } from '../services/sharingService';
import NoteEditor from '../editor/NoteEditor';

export default function PublicShareView({ shareId }) {
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved');

  useEffect(() => {
    let active = true;
    const load = () => {
      sharingService
        .fetchSharedNote(shareId)
        .then((data) => {
          if (!active) return;
          if (!data) setError('Shared note not found');
          else {
            setNote((prev) => {
              if (prev && prev.updated_at === data.updated_at) return prev;
              return data;
            });
          }
        })
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load shared note');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    load();
    const timer = setInterval(load, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [shareId]);

  const handleUpdateSharedNote = async (_id, patch) => {
    setSaveStatus('saving');
    setNote((prev) => {
      const updated = {
        ...prev,
        ...patch,
        floating_objects: patch.floatingObjects ?? prev.floating_objects,
      };
      sharingService
        .updateSharedNote(shareId, {
          title: updated.title,
          content: updated.content,
          floating_objects: updated.floating_objects || [],
        })
        .then(() => setSaveStatus('saved'))
        .catch(() => setSaveStatus('error'));
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-stone-50 dark:bg-neutral-950">
        <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-stone-50 p-6 text-center dark:bg-neutral-950">
        <p className="text-sm font-semibold text-red-500">{error}</p>
      </div>
    );
  }

  if (note.permission === 'edit') {
    const editorNote = {
      id: note.share_id,
      title: note.title,
      content: note.content,
      floatingObjects: note.floating_objects || [],
      folderId: 'shared',
      updatedAt: note.updated_at,
    };

    return (
      <div className="h-screen w-screen overflow-hidden bg-stone-50 dark:bg-neutral-950">
        <NoteEditor
          note={editorNote}
          folders={[{ id: 'shared', name: 'Shared Note' }]}
          saveStatus={saveStatus}
          onUpdateNote={handleUpdateSharedNote}
          onDeleteNote={() => {}}
          onTogglePin={() => {}}
          onOpenShare={() => {}}
          onBackToList={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-8 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3 dark:border-neutral-800">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600">
            <Eye className="h-3.5 w-3.5" />
            View Only
          </span>
        </div>

        <h1 className="mb-4 text-2xl font-bold">{note.title}</h1>

        <div className="relative min-h-[360px]">
          <div
            style={{ whiteSpace: 'pre-wrap' }}
            className="prose prose-stone max-w-none text-sm dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: note.content }}
          />

          {(note.floating_objects || []).map((obj) => (
            <div
              key={obj.id}
              style={{
                left: obj.x,
                top: obj.y,
                width: obj.w,
                height: obj.h,
                zIndex: obj.zIndex || 1,
                transform: `rotate(${obj.rotation || 0}deg)`,
                opacity: obj.opacity ?? 1,
              }}
              className="pointer-events-none absolute"
            >
              {obj.type === 'image' ? (
                <img
                  src={obj.content}
                  alt=""
                  className="h-full w-full rounded-lg object-contain"
                />
              ) : obj.type === 'symbol' ? (
                <div
                  style={{
                    fontFamily: `'${obj.fontFamily || 'Tacteing'}'`,
                    color: obj.color || '#1c1917',
                    fontSize: `${Math.min(obj.w, obj.h) * 0.78}px`,
                  }}
                  className="flex h-full w-full items-center justify-center leading-none"
                >
                  {obj.content}
                </div>
              ) : (
                <div className="h-full w-full rounded-lg border border-amber-500/70 bg-white/90 p-2 text-sm">
                  {obj.content}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
