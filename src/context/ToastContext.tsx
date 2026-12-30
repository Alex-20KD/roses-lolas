import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'border-[#bfe6cf] bg-white/95 text-[#1e7a45]',
  error: 'border-[#f3c4d0] bg-white/95 text-brand',
  info: 'border-line bg-white/95 text-wine',
};

const TONE_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = Date.now() + Math.random();
    setCurrent({ id, message, tone });
    timerRef.current = window.setTimeout(() => {
      setCurrent((c) => (c && c.id === id ? null : c));
    }, 3400);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);
  const Icon = current ? TONE_ICON[current.tone] : Info;

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[130] flex justify-center px-4 lg:bottom-8"
        aria-live="polite"
        role="status"
      >
        {current && (
          <div
            key={current.id}
            className={`animate-fade-up pointer-events-none flex max-w-md items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-medium shadow-[0_20px_45px_-20px_rgba(109,22,51,0.55)] backdrop-blur ${TONE_STYLES[current.tone]}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{current.message}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider');
  return ctx;
}
