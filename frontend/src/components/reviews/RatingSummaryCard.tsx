import StarRating from "@/components/shared/StarRating";
import type { RatingBreakdownItem } from "@/types/api";

interface RatingSummaryCardProps {
  averageRating: number | null;
  reviewCount: number;
  ratingBreakdown: RatingBreakdownItem[];
}

export default function RatingSummaryCard({
  averageRating,
  reviewCount,
  ratingBreakdown,
}: RatingSummaryCardProps) {
  // Aturan pengelompokan 10 bucket (0.5..5.0) ke 5 bintang bulat:
  // Math.ceil(rating): 0.5 & 1.0 -> 1★, 1.5 & 2.0 -> 2★, ..., 4.5 & 5.0 -> 5★
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const item of ratingBreakdown) {
    const bucket = Math.min(5, Math.max(1, Math.ceil(item.rating)));
    counts[bucket] = (counts[bucket] ?? 0) + item.count;
  }

  const maxCount = Math.max(...Object.values(counts), 1);

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-navy-900">Rating Summary</h2>
        <span className="text-xs text-slate-600">Published only</span>
      </div>

      {reviewCount > 0 && averageRating != null ? (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-3xl font-bold text-navy-900">
            {averageRating.toFixed(1)}
          </span>
          <div>
            <StarRating value={averageRating} size={16} />
            <p className="mt-0.5 text-xs text-slate-600">({reviewCount})</p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm font-medium text-slate-600">No ratings yet</p>
      )}

      <div className="mt-4 space-y-2">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = counts[star] ?? 0;
          const widthPct =
            reviewCount > 0 ? Math.round((count / maxCount) * 100) : 0;

          return (
            <div key={star} className="flex items-center gap-2.5 text-xs">
              <span className="w-6 shrink-0 font-medium text-navy-900">
                {star}★
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-gold transition-all"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <span className="w-6 shrink-0 text-right tabular-nums text-slate-600">
                {count}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}