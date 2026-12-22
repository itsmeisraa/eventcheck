import { useState } from "react";
import { getClubColor, getClubLogo } from "../theme/colors";

interface ClubLogoProps {
  name: string;
  fallbackColor?: string;
  sizeClass?: string;
}

/** Renders a club logo from /branding/ with an automatic colored initials fallback on error. */
export function ClubLogo({ name, fallbackColor, sizeClass = "h-8 w-8" }: ClubLogoProps) {
  const [broken, setBroken] = useState(false);
  const src = getClubLogo(name);
  const color = getClubColor(name, fallbackColor);
  const initials = name.slice(0, 2).toUpperCase();

  if (!src || broken) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold text-white ${sizeClass}`}
        style={{ backgroundColor: color }}
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setBroken(true)}
      className={`shrink-0 rounded-lg bg-white object-cover ${sizeClass}`}
    />
  );
}
