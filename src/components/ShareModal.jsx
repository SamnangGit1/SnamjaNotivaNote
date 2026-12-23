import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {
  X,
  Link2,
  Copy,
  Check,
  Globe,
  Loader2,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileCode,
  ClipboardCopy,
  FileDown,
} from 'lucide-react';
import { sharingService } from '../services/sharingService';

function stripHtml(html = '') {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ShareModal({ isOpen, onClose, note, onPublished }) {
  const [permission, setPermission] = useState('view');
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [error, setError] = useState('');

  if (!isOpen || !note) return null;

  const rawTitle = note.title?.trim() || '';
  const title = rawTitle || 'Untitled Note';
  const plainBody = stripHtml(note.content || '');
  const fullPlainText = rawTitle ? `${rawTitle}\n\n${plainBody}`.trim() : plainBody.trim();
  const safeName = title.replace(/[^a-z0-9\u1780-\u17ff_-]/gi, '_');

  const markCopied = (key) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch {
      // Continue to the selection-based fallback used by older Safari contexts.
    }
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard access is unavailable in this browser.');
  };

  const handlePublish = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await sharingService.publishSharedNote(note, permission);
      setShareUrl(result.url);
      onPublished?.(result.shareId);
    } catch (err) {
      setError(err.message || 'Could not create public link');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await copyText(shareUrl);
      markCopied('link');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCopyPlainText = async () => {
    try {
      await copyText(fullPlainText);
      markCopied('text');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCopyRichText = async () => {
    const heading = rawTitle ? `<h1>${rawTitle}</h1>` : '';
    const html = `${heading}${note.content || ''}`;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([fullPlainText], { type: 'text/plain' }),
        }),
      ]);
    } catch {
      await copyText(fullPlainText);
    }
    markCopied('rich');
  };

  const handleExportWord = () => {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="utf-8"><title>${title}</title></head>
        <body style="font-family: Inter, 'Noto Sans Khmer', sans-serif; white-space: pre-wrap;">
          ${rawTitle ? `<h1>${rawTitle}</h1>` : ''}
          ${note.content || ''}
        </body>
      </html>`;
    downloadFile(`${safeName}.doc`, html, 'application/msword');
  };

  const handleExportPowerPoint = () => {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:p="urn:schemas-microsoft-com:office:powerpoint"
            xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="utf-8"><title>${title}</title></head>
        <body style="font-family: Inter, 'Noto Sans Khmer', sans-serif; padding: 40px;">
          <div style="border: 1px solid #e5e7eb; padding: 32px; border-radius: 12px;">
            ${rawTitle ? `<h1 style="font-size: 32px;">${rawTitle}</h1>` : ''}
            <div style="font-size: 18px; line-height: 1.6;">${note.content || ''}</div>
          </div>
        </body>
      </html>`;
    downloadFile(`${safeName}.ppt`, html, 'application/vnd.ms-powerpoint');
  };

  const handleExportTxt = () => {
    downloadFile(`${safeName}.txt`, fullPlainText, 'text/plain;charset=utf-8');
  };

  const handleExportHtml = () => {
    const heading = rawTitle ? `<h1>${rawTitle}</h1>` : '';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${heading}${note.content || ''}</body></html>`;
    downloadFile(`${safeName}.html`, html, 'text/html;charset=utf-8');
  };

  const handleExportPdf = async () => {
    setLoading(true);
    setError('');
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const objectsHtml = (note.floatingObjects || [])
      .filter((o) => o.visible !== false)
      .map((o) => {
        const baseStyle = `position:absolute;left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;z-index:${o.zIndex || 1};transform:rotate(${o.rotation || 0}deg);opacity:${o.opacity ?? 1};`;
        if (o.type === 'image') {
          return `<img src="${o.content}" style="${baseStyle}object-fit:contain;border-radius:8px;" />`;
        }
        if (o.type === 'symbol') {
          return `<div style="${baseStyle}display:flex;align-items:center;justify-content:center;font-family:'${o.fontFamily || 'Tacteing'}';color:${o.color || '#1c1917'};font-size:${Math.min(o.w, o.h) * 0.78}px;line-height:1;">${o.content}</div>`;
        }
        return `<div style="${baseStyle}border:1px solid #f59e0b;border-radius:8px;padding:8px;font-size:14px;background:#fff;">${o.content || ''}</div>`;
      })
      .join('');

    const doc = iframe.contentDocument;
    doc.open();
    doc.write(`<!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @font-face { font-family: 'Tacteing'; src: url('${window.location.origin}/fonts/Tacteing.ttf') format('truetype'); }
            * { box-sizing: border-box; }
            body { margin: 0; padding: 64px 72px; width: 794px; background: #ffffff; color: #1c1917; font-family: Inter, 'Noto Sans Khmer', sans-serif; }
            h1 { font-size: 26px; font-weight: 700; margin: 0 0 16px 0; }
            .canvas-wrap { position: relative; min-height: 500px; font-size: 15px; line-height: 1.7; }
            .pdf-content { white-space: pre-wrap; }
          </style>
        </head>
        <body>${rawTitle ? `<h1>${rawTitle}</h1>` : ''}<div class="canvas-wrap"><div class="pdf-content">${note.content || ''}</div>${objectsHtml}</div></body>
      </html>`);
    doc.close();

    try {
      await new Promise((r) => setTimeout(r, 150));
      const canvas = await html2canvas(doc.body, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        windowWidth: 794,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = (canvas.height * pageWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);
      pdf.save(`${safeName}.pdf`);
    } catch (err) {
      setError(err.message || 'Failed to export PDF');
    } finally {
      document.body.removeChild(iframe);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold">Share &amp; Export Note</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-neutral-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Section 1: Public Link */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
              Public Link (Realtime)
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPermission('view')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  permission === 'view'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600'
                    : 'border-stone-200 hover:bg-stone-50 dark:border-neutral-700 dark:hover:bg-neutral-800'
                }`}
              >
                View only
              </button>
              <button
                type="button"
                onClick={() => setPermission('edit')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  permission === 'edit'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600'
                    : 'border-stone-200 hover:bg-stone-50 dark:border-neutral-700 dark:hover:bg-neutral-800'
                }`}
              >
                Can edit
              </button>
            </div>

            <button
              type="button"
              onClick={handlePublish}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              <span>{shareUrl ? 'Update Public Link' : 'Create Public Link'}</span>
            </button>

            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}

            {shareUrl && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2 dark:border-neutral-700 dark:bg-neutral-800">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 bg-transparent text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  {copiedKey === 'link' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'link' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Section 2: Copy for Other Platforms */}
          <div className="border-t border-stone-200 pt-4 dark:border-neutral-800">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
              Copy to Paste Anywhere
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyPlainText}
                className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold hover:bg-stone-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                {copiedKey === 'text' ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <ClipboardCopy className="h-4 w-4 text-amber-500" />
                )}
                <span>{copiedKey === 'text' ? 'Copied Text!' : 'Copy Plain Text'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyRichText}
                className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold hover:bg-stone-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                {copiedKey === 'rich' ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4 text-blue-500" />
                )}
                <span>{copiedKey === 'rich' ? 'Copied Rich Text!' : 'Copy for Word / PPT'}</span>
              </button>
            </div>
          </div>

          {/* Section 3: Export Files */}
          <div className="border-t border-stone-200 pt-4 dark:border-neutral-800">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
              Export Document
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-200 p-2.5 text-xs font-semibold hover:bg-red-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                <FileDown className="h-5 w-5 text-red-500" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={handleExportWord}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-200 p-2.5 text-xs font-semibold hover:bg-blue-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                <FileText className="h-5 w-5 text-blue-600" />
                <span>Word</span>
              </button>
              <button
                type="button"
                onClick={handleExportPowerPoint}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-200 p-2.5 text-xs font-semibold hover:bg-orange-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                <Presentation className="h-5 w-5 text-orange-500" />
                <span>PowerPoint</span>
              </button>
              <button
                type="button"
                onClick={handleExportTxt}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-200 p-2.5 text-xs font-semibold hover:bg-stone-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                <FileSpreadsheet className="h-5 w-5 text-stone-600 dark:text-neutral-300" />
                <span>TXT</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
