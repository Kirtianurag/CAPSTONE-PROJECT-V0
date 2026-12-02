import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const FeedbackContext = createContext(null);

const TOAST_STYLES = {
  success: {
    wrap: 'bg-white border-emerald-200 text-slate-900 shadow-lg shadow-emerald-900/5',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600'
  },
  error: {
    wrap: 'bg-white border-red-200 text-slate-900 shadow-lg shadow-red-900/5',
    icon: AlertCircle,
    iconColor: 'text-red-600'
  },
  warning: {
    wrap: 'bg-white border-amber-200 text-slate-900 shadow-lg shadow-amber-900/5',
    icon: AlertTriangle,
    iconColor: 'text-amber-600'
  },
  info: {
    wrap: 'bg-white border-blue-200 text-slate-900 shadow-lg shadow-blue-900/5',
    icon: Info,
    iconColor: 'text-blue-600'
  }
};

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const resolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-3), { id, message: String(message), type }]);
    if (duration > 0) {
      setTimeout(() => dismissToast(id), duration);
    }
    return id;
  }, [dismissToast]);

  const confirmAction = useCallback((options = {}) => {
    const opts = typeof options === 'string' ? { message: options } : options;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setConfirmState({
        title: opts.title || 'Confirm Action',
        message: opts.message || 'Are you sure you want to proceed?',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        tone: opts.tone || 'danger'
      });
    });
  }, []);

  const handleConfirmChoice = (accepted) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setConfirmState(null);
    if (resolve) resolve(accepted);
  };

  const apiValue = {
    showToast,
    success: (msg, dur) => showToast(msg, 'success', dur),
    error: (msg, dur) => showToast(msg, 'error', dur),
    warning: (msg, dur) => showToast(msg, 'warning', dur),
    info: (msg, dur) => showToast(msg, 'info', dur),
    confirm: confirmAction
  };

  return (
    <FeedbackContext.Provider value={apiValue}>
      {children}

      {/* Top-right Toast Stack */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => {
            const meta = TOAST_STYLES[t.type] || TOAST_STYLES.info;
            const Icon = meta.icon;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl border ${meta.wrap}`}
              >
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${meta.iconColor}`} />
                <p className="text-xs font-semibold text-slate-800 leading-relaxed flex-1">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* In-App Confirmation Dialog */}
      <AnimatePresence>
        {confirmState && (
          <div
            className="fixed inset-0 z-[10000] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => handleConfirmChoice(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  confirmState.tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                }`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900">{confirmState.title}</h3>
                  <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">{confirmState.message}</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleConfirmChoice(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                >
                  {confirmState.cancelText}
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmChoice(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shadow-xs transition-colors ${
                    confirmState.tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {confirmState.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    return {
      showToast: () => {},
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
      confirm: async (msg) => window.confirm(typeof msg === 'string' ? msg : msg?.message || 'Confirm?')
    };
  }
  return ctx;
}
