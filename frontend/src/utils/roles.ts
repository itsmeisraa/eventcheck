import type { UserRole } from "../types/api";

/** Landing route for each role after sign-in or when visiting auth pages while signed in. */
export function roleHome(role: UserRole): string {
  if (role === "ORGANIZER") return "/organizer";
  if (role === "ADMIN") return "/dashboard";
  return "/tickets";
}
