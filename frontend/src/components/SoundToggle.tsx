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
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DFCB] bg-[#FFFFFF] text-[#5D6485] transition hover:border-[#1F2A7A]/35 hover:text-[#141A45] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A0]/40 dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#98A3C7] dark:hover:border-[#8FA2FF]/40 dark:hover:text-[#EAF0FF] ${className}`}
    >
      {enabled ? (
        <Volume2 className="h-4 w-4 text-[#0B8F78] dark:text-[#2DD4B5]" />
      ) : (
        <VolumeX className="h-4 w-4" />
      )}
    </button>
  );
}
