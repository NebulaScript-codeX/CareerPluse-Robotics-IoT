import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { ToastMessage } from '../types/studio';
import { cn } from '../utils/cn';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning'
            ? AlertTriangle
            : toast.type === 'error'
            ? XCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-lg bg-white border border-[#E7E7E5] px-4 py-3 shadow-lg transition-all duration-150',
              toast.type === 'success' && 'border-[#16A34A]/30',
              toast.type === 'warning' && 'border-[#F2B705]/60',
              toast.type === 'error' && 'border-[#DC2626]/30'
            )}
          >
            <Icon
              className={cn(
                'w-4 h-4 mt-0.5 shrink-0',
                toast.type === 'success' && 'text-[#16A34A]',
                toast.type === 'warning' && 'text-[#B48600]',
                toast.type === 'error' && 'text-[#DC2626]',
                toast.type === 'info' && 'text-[#171717]'
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#171717]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#686868] mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-[#686868] hover:text-[#171717] p-0.5 rounded transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
