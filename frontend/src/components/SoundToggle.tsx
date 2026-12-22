import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { soundManager } from "../services/soundManager";

export function SoundToggle({ className = "" }: { className?: string }) {
  const [enabled, setEnabled] = useState(soundManager.isEnabled());

  useEffect(() => soundManager.subscribe(setEnabled), []);

  return (
    <button
      type="button"
      onClick={() => soundManager.toggle()}
      aria-label={enabled ? "Disable UI sounds" : "Enable UI sounds"}
      title={enabled ? "UI sounds ON (click to mute)" : "UI sounds OFF (click to enable)"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
    >
      {enabled ? (
        <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      ) : (
        <VolumeX className="h-4 w-4 text-slate-400" />
      )}
    </button>
  );
}
