import { ErrorState } from "@/components/shared/States";
import CuratorRow from "@/components/community/CuratorRow";
import { CuratorsSidebarSkeleton } from "@/components/community/FeedItemSkeleton";
import type { TopCuratorItem } from "@/types/api";

interface TopCuratorsCardProps {
  curators: TopCuratorItem[];
  isLoading: boolean;
  isError: boolean;
  currentUserId?: string;
  followPending: boolean;
  onRetry: () => void;
  onToggleFollow: (curator: TopCuratorItem) => void;
}

export default function TopCuratorsCard({
  curators,
  isLoading,
  isError,
  currentUserId,
  followPending,
  onRetry,
  onToggleFollow,
}: TopCuratorsCardProps) {
  if (isLoading) return <CuratorsSidebarSkeleton />;

  if (isError) {
    return (
      <div className="rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
        <ErrorState message="Failed to load curators." onRetry={onRetry} />
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-navy-900">
        Top Curators to Follow
      </h2>

      {curators.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">No curators to show yet.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {curators.slice(0, 6).map((c) => (
            <CuratorRow
              key={c.id}
              curator={c}
              isOwn={Boolean(currentUserId && c.id === currentUserId)}
              isPending={followPending}
              onToggleFollow={onToggleFollow}
            />
          ))}
        </div>
      )}
    </section>
  );
}