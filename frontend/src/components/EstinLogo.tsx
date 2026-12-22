interface EstinLogoProps {
  sizeClass?: string;
}

/** Renders the official ESTIN logo from public/branding/estin.png (no text placeholder). */
export function EstinLogo({ sizeClass = "h-9 w-9" }: EstinLogoProps) {
  return (
    <img
      src="/branding/estin.png"
      alt="ESTIN Logo"
      className={`shrink-0 rounded-xl bg-white p-1 object-contain ring-1 ring-slate-200/80 dark:ring-slate-700 ${sizeClass}`}
    />
  );
}
