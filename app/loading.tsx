/**
 * Route-level loading UI for the marketplace listing page.
 * Shown by Next.js App Router while app/page.tsx is fetching data.
 * Mirrors the exact layout: header + category bar + sidebar + 9-card grid.
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header skeleton ─────────────────────────────────────────────── */}
      <div className="bg-white/95 border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4 animate-pulse">
            {/* Logo */}
            <div className="w-32 h-8 bg-gray-200 rounded-lg flex-shrink-0" />
            {/* Search bar */}
            <div className="hidden md:block flex-1 max-w-3xl h-10 bg-gray-200 rounded-xl" />
            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="hidden sm:block w-32 h-10 bg-gray-200 rounded-xl" />
              <div className="w-20 h-10 bg-gray-200 rounded-xl" />
            </div>
          </div>
          {/* Mobile search */}
          <div className="md:hidden pb-3 pt-1 animate-pulse">
            <div className="h-10 bg-gray-200 rounded-xl w-full" />
          </div>
        </div>
      </div>

      {/* ── Category filters skeleton ────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-3 overflow-hidden animate-pulse">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex-shrink-0 w-24 h-8 bg-gray-200 rounded-full" />
          ))}
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Sidebar skeleton */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse space-y-5">
              {/* Title */}
              <div className="h-5 bg-gray-200 rounded w-20" />
              {/* 8 filter rows */}
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-3.5 bg-gray-200 rounded w-24" />
                  <div className="h-9 bg-gray-200 rounded-lg w-full" />
                </div>
              ))}
              {/* Apply button */}
              <div className="h-10 bg-gray-200 rounded-xl w-full" />
            </div>
          </aside>

          {/* Grid area */}
          <main className="flex-1">
            {/* Results header skeleton */}
            <div className="flex items-center justify-between mb-6 animate-pulse flex-wrap gap-4">
              <div className="space-y-2">
                <div className="h-7 bg-gray-200 rounded w-36" />
                <div className="h-4 bg-gray-200 rounded w-28" />
              </div>
              <div className="h-10 bg-gray-200 rounded-lg w-40" />
            </div>

            {/* 9-card grid skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 9 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse"
                >
                  {/* Image placeholder — matches aspect-[4/3] */}
                  <div className="aspect-[4/3] bg-gray-200" />
                  {/* Content */}
                  <div className="p-4 space-y-3">
                    <div className="h-7 bg-gray-200 rounded w-28" />
                    <div className="h-5 bg-gray-200 rounded w-40" />
                    <div className="h-4 bg-gray-200 rounded w-32" />
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
