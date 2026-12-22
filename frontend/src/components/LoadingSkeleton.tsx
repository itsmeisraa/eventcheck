export function SkeletonCard({ className = "h-36" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 ${className}`}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SkeletonCard className="h-24" />
        <SkeletonCard className="h-24" />
        <SkeletonCard className="h-24" />
        <SkeletonCard className="h-24" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard className="h-52" />
        <SkeletonCard className="h-52" />
        <SkeletonCard className="h-52" />
      </div>
    </div>
  );
}
