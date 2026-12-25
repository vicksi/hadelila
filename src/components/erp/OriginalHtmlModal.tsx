import React, { useEffect, useState } from 'react';
import { Code2, FileCode2, Maximize2, Minimize2, X } from 'lucide-react';
import { ErpHtmlRef } from '../../data/erpRegistry';

interface OriginalHtmlModalProps {
  open: boolean;
  title: string;
  htmlRefs: ErpHtmlRef[];
  onClose: () => void;
}

export function OriginalHtmlModal({ open, title, htmlRefs, onClose }: OriginalHtmlModalProps) {
  const [selectedFile, setSelectedFile] = useState<string>(htmlRefs[0]?.file || '');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (htmlRefs.length > 0) {
      setSelectedFile(htmlRefs[0].file);
    }
  }, [htmlRefs]);

  if (!open || htmlRefs.length === 0) return null;

  const srcUrl = `/assets/aistudio/${selectedFile}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 no-print">
      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all ${
          expanded ? 'w-full h-full' : 'w-full max-w-6xl h-[88vh]'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileCode2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                HTML Asli (Read-Only) — {title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                <Code2 className="w-3 h-3" /> /assets/aistudio/{selectedFile} · 100% file asli tidak diubah
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {htmlRefs.length > 1 && (
              <select
                value={selectedFile}
                onChange={(e) => setSelectedFile(e.target.value)}
                className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold"
              >
                {htmlRefs.map((ref) => (
                  <option key={ref.file} value={ref.file}>
                    {ref.label}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setExpanded((v) => !v)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              title={expanded ? 'Perkecil' : 'Layar Penuh'}
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sandboxed Iframe */}
        <div className="flex-1 bg-white relative">
          <iframe
            key={selectedFile}
            src={srcUrl}
            title={`Original HTML ${selectedFile}`}
            className="w-full h-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-print"
          />
        </div>
      </div>
    </div>
  );
}
