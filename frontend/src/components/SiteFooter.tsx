import { Link } from "react-router-dom";
import { BrandLockup } from "./EventCheckLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E8DFCB]/85 bg-[#F7F0E2] dark:border-[#232C4D] dark:bg-[#0E1529]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:gap-8 sm:px-6 sm:py-10">
        <div className="space-y-2">
          <BrandLockup showSubtitle />
          <p className="max-w-sm text-xs leading-relaxed text-[#535D7C] dark:text-[#98A3C7]">
            Free ticketing, signed QR entrance check-in, and budget tracking for ESTIN student
            clubs.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#535D7C] sm:gap-6 sm:text-sm dark:text-[#98A3C7]">
          <Link to="/events" className="transition hover:text-[#0F1B44] dark:hover:text-[#EAF0FF]">
            Events
          </Link>
          <Link to="/clubs" className="transition hover:text-[#0F1B44] dark:hover:text-[#EAF0FF]">
            Clubs
          </Link>
          <Link to="/login" className="transition hover:text-[#0F1B44] dark:hover:text-[#EAF0FF]">
            Sign in
          </Link>
          <Link
            to="/register"
            className="transition hover:text-[#0F1B44] dark:hover:text-[#EAF0FF]"
          >
            Register
          </Link>
        </nav>
      </div>
      <div className="border-t border-[#E8DFCB]/70 py-3 text-center text-[11px] text-[#535D7C] sm:py-4 sm:text-xs dark:border-[#232C4D] dark:text-[#98A3C7]">
        EventCheck for ESTIN · Amizour, Béjaïa
      </div>
    </footer>
  );
}
