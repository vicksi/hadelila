import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useHadeStore } from '../store/useHadeStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useHadeStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] no-print pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold transition-all ${
            t.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : t.type === 'info'
              ? 'bg-neutral-900 text-white border-neutral-700'
              : 'bg-hade-800 text-white border-hade-600'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-200" />
          ) : t.type === 'info' ? (
            <Info className="w-5 h-5 shrink-0 text-emerald-300" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-300" />
          )}
          <span className="flex-1 leading-snug">{t.text}</span>
          <button
            onClick={() => dismissToast(t.id)}
            className="p-1 rounded-full hover:bg-white/15"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
