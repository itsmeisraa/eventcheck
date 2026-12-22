export function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading content">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="ec-skeleton h-7 w-48 rounded-lg" />
          <div className="ec-skeleton h-4 w-72 rounded-md" />
        </div>
        <div className="ec-skeleton h-9 w-28 rounded-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="space-y-3 rounded-[14px] border border-[#E8DFCB] bg-white p-5 dark:border-[#232C4D] dark:bg-[#131A33]"
          >
            <div className="ec-skeleton h-4 w-24 rounded-md" />
            <div className="ec-skeleton h-6 w-3/4 rounded-md" />
            <div className="ec-skeleton h-4 w-1/2 rounded-md" />
            <div className="ec-skeleton mt-4 h-2 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
