import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone = {
          success: {
            border: 'border-emerald-200',
            bg: 'bg-white',
            iconColor: 'text-emerald-700',
            Icon: CheckCircle2,
          },
          error: {
            border: 'border-red-200',
            bg: 'bg-white',
            iconColor: 'text-red-700',
            Icon: XCircle,
          },
          warning: {
            border: 'border-amber-200',
            bg: 'bg-white',
            iconColor: 'text-amber-700',
            Icon: AlertTriangle,
          },
          info: {
            border: 'border-zinc-200',
            bg: 'bg-white',
            iconColor: 'text-zinc-800',
            Icon: Info,
          },
        }[toast.type];

        const Icon = tone.Icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${tone.border} ${tone.bg} p-4 shadow-lg shadow-zinc-900/5 transition-all duration-150`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${tone.iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-900 leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-zinc-400 hover:text-zinc-700 p-1 rounded-md transition-colors shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
