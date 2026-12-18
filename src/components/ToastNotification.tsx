import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'warning' | 'info';
  message: string;
}

export interface ToastNotificationProps {
  toasts?: ToastItem[];
  onDismiss?: (id: string) => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  toasts = [],
  onDismiss = () => {}
}) => {
  useEffect(() => {
    if (toasts.length > 0) {
      const timer = setTimeout(() => {
        onDismiss(toasts[0].id);
      }, toasts[0].type === 'warning' ? 12000 : 8000);
      return () => clearTimeout(timer);
    }
  }, [toasts, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:right-5 z-50 flex flex-col gap-2 sm:max-w-md w-auto sm:w-full pointer-events-none" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start justify-between gap-3 p-4 sm:p-5 rounded-2xl min-h-[72px] shadow-xl border backdrop-blur-md animate-slide-up transition-all ${
            toast.type === 'success'
              ? 'bg-white border-emerald-200 text-slate-800'
              : toast.type === 'warning'
              ? 'bg-white border-amber-200 text-slate-800'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {toast.type === 'success' && <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />}
            {toast.type === 'warning' && <AlertCircle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="w-6 h-6 text-sky-700 shrink-0 mt-0.5" />}
            <div className="text-sm">
              <strong className="block font-bold text-slate-900 mb-0.5">
                {toast.type === 'success' ? 'Pronto, registrado ✓' : toast.type === 'warning' ? 'Atenção' : 'Para você saber'}
              </strong>
              <p className="text-[#415446] leading-relaxed text-sm font-medium">{toast.message}</p>
            </div>
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#415446] hover:text-[#122117] hover:bg-[#EFF3EB] transition shrink-0 cursor-pointer" aria-label="Fechar aviso"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      ))}
    </div>
  );
};
