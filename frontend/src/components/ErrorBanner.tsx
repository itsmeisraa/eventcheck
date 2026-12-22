import { AlertCircle, RefreshCw } from "lucide-react";

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D6423A]/35 bg-[#D6423A]/8 px-4 py-3 text-sm text-[#141A45] dark:border-[#F06C65]/40 dark:bg-[#F06C65]/10 dark:text-[#EAF0FF]"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6423A] dark:text-[#F06C65]" />
        <span className="font-medium leading-snug">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6423A]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#D6423A] transition hover:bg-[#D6423A]/5 dark:border-[#F06C65]/40 dark:bg-[#131A33] dark:text-[#F06C65]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
