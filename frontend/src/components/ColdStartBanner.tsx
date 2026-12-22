import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { subscribeColdStart } from "../services/apiClient";

export function ColdStartBanner() {
  const [waking, setWaking] = useState(false);

  useEffect(() => subscribeColdStart(setWaking), []);

  if (!waking) return null;

  return (
    <div
      role="status"
      className="mx-4 mt-3 flex items-center gap-3 overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#081221] px-4 py-2.5 text-sm text-slate-100 shadow-sm sm:mx-6"
    >
      <img
        src="/assets/splash-mobile.jpg"
        alt="ESTIN EventTracker loading"
        className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-cyan-400/40"
      />
      <div className="flex-1">
        <span className="font-semibold text-cyan-300">Server is waking up...</span>{" "}
        <span className="text-xs text-slate-300 sm:text-sm">
          Synchronizing ESTIN club schedules (Render free-tier cold start can take up to 30s).
        </span>
      </div>
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
    </div>
  );
}
