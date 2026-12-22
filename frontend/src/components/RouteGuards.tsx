import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types/api";
import { PageSkeleton } from "./LoadingSkeleton";

/** UX-only route guard. Backend RBAC enforces all real security rules. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="p-6">
        <PageSkeleton />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="p-6">
        <PageSkeleton />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (!roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-card dark:bg-surface-dark">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Access restricted</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your role (<span className="font-semibold">{user.role}</span>) cannot open this page.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
