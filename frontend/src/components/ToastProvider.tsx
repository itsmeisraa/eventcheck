import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void;
  toast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
let toastSeq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, kind: ToastKind = "info") => {
      const id = toastSeq++;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismiss(id), 3600);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify, toast: notify }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[min(92vw,360px)] flex-col gap-2"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const tone =
              toast.kind === "success"
                ? "border-[#0B8F78]/30 bg-white text-[#141A45] dark:border-[#2DD4B5]/40 dark:bg-[#131A33] dark:text-[#EAF0FF]"
                : toast.kind === "error"
                  ? "border-[#D6423A]/40 bg-white text-[#141A45] dark:border-[#F06C65]/50 dark:bg-[#131A33] dark:text-[#EAF0FF]"
                  : toast.kind === "warning"
                    ? "border-[#D98A0B]/40 bg-white text-[#141A45] dark:border-[#F0A935]/50 dark:bg-[#131A33] dark:text-[#EAF0FF]"
                    : "border-[#E8DFCB] bg-white text-[#141A45] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF]";

            const Icon =
              toast.kind === "success"
                ? CheckCircle2
                : toast.kind === "error"
                  ? XCircle
                  : toast.kind === "warning"
                    ? AlertTriangle
                    : Info;

            const iconColor =
              toast.kind === "success"
                ? "text-[#0B8F78] dark:text-[#2DD4B5]"
                : toast.kind === "error"
                  ? "text-[#D6423A] dark:text-[#F06C65]"
                  : toast.kind === "warning"
                    ? "text-[#D98A0B] dark:text-[#F0A935]"
                    : "text-[#1F2A7A] dark:text-[#8FA2FF]";

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-[14px] border px-4 py-3 shadow-lg ${tone}`}
              >
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                <span className="flex-1 text-sm font-medium leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="rounded-md p-0.5 text-[#5D6485] hover:bg-[#F4ECDC] dark:text-[#98A3C7] dark:hover:bg-[#1C2545]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) return { notify: () => {}, toast: () => {} };
  return ctx;
}
