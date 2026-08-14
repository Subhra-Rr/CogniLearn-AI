import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  Flame,
  Sparkles,
  X,
  AlertTriangle,
} from 'lucide-react';
import { ToastItem, ToastType } from '../types';

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, 'id'>) => string;
  success: (title: string, message?: string, action?: ToastItem['action']) => string;
  error: (title: string, message?: string) => string;
  info: (title: string, message?: string) => string;
  warning: (title: string, message?: string) => string;
  streak: (streakCount: number, message?: string) => string;
  ai: (title: string, message?: string) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newToast: ToastItem = { ...toast, id };

      // Tactile haptic feedback for notifications
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          if (toast.type === 'streak' || toast.type === 'gemini') {
            navigator.vibrate([25, 40, 25]);
          } else if (toast.type === 'success') {
            navigator.vibrate(30);
          } else if (toast.type === 'error') {
            navigator.vibrate([40, 60, 40]);
          }
        } catch {
          // Ignore
        }
      }

      setToasts((prev) => [newToast, ...prev.slice(0, 4)]); // Keep max 5 toasts

      const duration = toast.durationMs ?? (toast.type === 'streak' ? 5000 : 4000);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }

      return id;
    },
    [dismissToast]
  );

  const success = useCallback(
    (title: string, message?: string, action?: ToastItem['action']) =>
      showToast({ title, message, type: 'success', action }),
    [showToast]
  );

  const error = useCallback(
    (title: string, message?: string) => showToast({ title, message, type: 'error' }),
    [showToast]
  );

  const info = useCallback(
    (title: string, message?: string) => showToast({ title, message, type: 'info' }),
    [showToast]
  );

  const warning = useCallback(
    (title: string, message?: string) => showToast({ title, message, type: 'warning' }),
    [showToast]
  );

  const streak = useCallback(
    (streakCount: number, message?: string) =>
      showToast({
        title: `🔥 ${streakCount}-Day Study Streak Active!`,
        message: message || `Awesome momentum! You earned +50 XP and kept your consecutive streak burning!`,
        type: 'streak',
        durationMs: 5000,
      }),
    [showToast]
  );

  const ai = useCallback(
    (title: string, message?: string) =>
      showToast({
        title,
        message,
        type: 'gemini',
        durationMs: 4500,
      }),
    [showToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        success,
        error,
        info,
        warning,
        streak,
        ai,
        dismissToast,
      }}
    >
      {children}
      {/* Toast Notification Container (Mobile-first, bottom-anchored, safe area padding) */}
      <div
        id="toast-notification-viewport"
        aria-live="polite"
        className="fixed z-50 bottom-4 right-4 left-4 sm:left-auto sm:w-96 flex flex-col gap-2.5 pointer-events-none pb-[env(safe-area-inset-bottom)]"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            id={`toast-${toast.id}`}
            className={`pointer-events-auto rounded-2xl p-4 shadow-2xl border backdrop-blur-md flex items-start gap-3 transition-all duration-200 animate-in slide-in-from-bottom-3 fade-in ${
              toast.type === 'success'
                ? 'bg-slate-900/95 border-emerald-500/40 text-slate-100 shadow-emerald-950/40'
                : toast.type === 'error'
                ? 'bg-slate-900/95 border-rose-500/40 text-slate-100 shadow-rose-950/40'
                : toast.type === 'warning'
                ? 'bg-slate-900/95 border-amber-500/40 text-slate-100 shadow-amber-950/40'
                : toast.type === 'streak'
                ? 'bg-gradient-to-r from-slate-900 to-amber-950/90 border-amber-500/50 text-slate-100 shadow-amber-900/50'
                : toast.type === 'gemini'
                ? 'bg-gradient-to-r from-slate-900 to-indigo-950/90 border-indigo-500/50 text-slate-100 shadow-indigo-900/50'
                : 'bg-slate-900/95 border-slate-700/80 text-slate-100'
            }`}
          >
            {/* Icon */}
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}
              {toast.type === 'error' && (
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                  <AlertCircle className="w-4 h-4" />
                </div>
              )}
              {toast.type === 'warning' && (
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              )}
              {toast.type === 'streak' && (
                <div className="w-8 h-8 rounded-xl bg-amber-500/25 text-amber-400 flex items-center justify-center border border-amber-500/40 animate-pulse">
                  <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                </div>
              )}
              {toast.type === 'gemini' && (
                <div className="w-8 h-8 rounded-xl bg-indigo-500/25 text-indigo-300 flex items-center justify-center border border-indigo-500/40">
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                </div>
              )}
              {toast.type === 'info' && (
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-500/30">
                  <Info className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-1">
              <div className="text-xs font-bold text-slate-100 tracking-tight leading-snug">
                {toast.title}
              </div>
              {toast.message && (
                <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed break-words">
                  {toast.message}
                </div>
              )}

              {/* Action Button */}
              {toast.action && (
                <button
                  onClick={() => {
                    toast.action?.onClick();
                    dismissToast(toast.id);
                  }}
                  className="mt-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 underline underline-offset-2 transition active:scale-95"
                >
                  {toast.action.label}
                </button>
              )}
            </div>

            {/* Close Button */}
            <button
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition shrink-0 min-h-[32px] min-w-[32px] flex items-center justify-center"
              aria-label="Dismiss Notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
