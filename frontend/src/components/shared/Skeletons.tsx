import { Skeleton } from "@/components/ui/skeleton";

export function AlbumCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white p-3">
      <Skeleton className="aspect-square w-full rounded-lg bg-slate-200/75" />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3.5 w-4/5 bg-slate-200/75" />
        <Skeleton className="h-3 w-3/5 bg-slate-200/60" />
        <Skeleton className="h-2.5 w-1/3 bg-slate-200/50" />
      </div>
    </div>
  );
}

export function AlbumGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <AlbumCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function AlbumDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row">
          <Skeleton className="aspect-square w-full max-w-[260px] shrink-0 rounded-xl bg-slate-200/75" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-2/3 bg-slate-200/75" />
            <Skeleton className="h-4 w-1/3 bg-slate-200/60" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-6 w-16 rounded-full bg-slate-200/60" />
              <Skeleton className="h-6 w-20 rounded-full bg-slate-200/60" />
            </div>
            <Skeleton className="h-20 w-full bg-slate-200/50" />
            <div className="flex gap-3 pt-2">
              <Skeleton className="h-10 w-36 rounded-lg bg-slate-200/75" />
              <Skeleton className="h-10 w-36 rounded-lg bg-slate-200/60" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Skeleton className="h-52 rounded-2xl bg-white" />
        <Skeleton className="h-52 rounded-2xl bg-white md:col-span-2" />
      </div>
    </div>
  );
}

export function FeedItemSkeleton() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-full bg-slate-200/75" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-44 bg-slate-200/75" />
          <Skeleton className="h-2.5 w-24 bg-slate-200/50" />
        </div>
      </div>
      <div className="mt-4 flex gap-4">
        <Skeleton className="h-20 w-20 shrink-0 rounded-lg bg-slate-200/75" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2 bg-slate-200/75" />
          <Skeleton className="h-3 w-1/3 bg-slate-200/60" />
          <Skeleton className="h-10 w-full bg-slate-200/50" />
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full bg-slate-200/75" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48 bg-slate-200/75" />
            <Skeleton className="h-3.5 w-32 bg-slate-200/60" />
            <Skeleton className="h-3 w-64 bg-slate-200/50" />
          </div>
        </div>
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white" />
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
        <Skeleton className="h-4 w-48 bg-slate-200/75" />
      </div>
      <div className="divide-y divide-gray-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-4 px-4 py-3.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton key={c} className="h-4 w-full bg-slate-200/60" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}