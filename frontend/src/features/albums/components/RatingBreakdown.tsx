import { Star } from "lucide-react";
import type { RatingBreakdownItem } from "@/types/api";

interface RatingBreakdownProps {
  averageRating: number | null;
  reviewCount: number;
  breakdown: RatingBreakdownItem[];
}

export default function RatingBreakdown({
  averageRating,
  reviewCount,
  breakdown,
}: RatingBreakdownProps) {
  const maxCount = Math.max(...breakdown.map((b) => b.count), 1);

  return (
    <section
      aria-labelledby="rating-breakdown-heading"
      className="rounded-xl border border-gray-200 bg-gray-50/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Star size={22} className="fill-amber-400 text-amber-400" aria-hidden="true" />
          <div>
            <h2 id="rating-breakdown-heading" className="sr-only">
              Rating summary and distribution
            </h2>
            <p className="text-2xl font-bold leading-none text-amber-500">
              {averageRating !== null ? averageRating.toFixed(1) : "—"}
            </p>
          </div>
          <p className="text-xs text-slate-500">
            {reviewCount > 0
              ? `Average of ${reviewCount} published ${reviewCount === 1 ? "review" : "reviews"}`
              : "No ratings yet"}
          </p>
        </div>
      </div>

      {reviewCount > 0 && breakdown.length > 0 && (
        <dl
          aria-label="Rating distribution"
          className="mt-3 grid grid-cols-10 items-end gap-1.5 pt-2"
        >
          {breakdown.map((item) => {
            const pct = Math.round((item.count / maxCount) * 100);
            return (
              <div key={item.rating} className="flex flex-col items-center gap-1">
                <dd
                  className="flex h-10 w-full items-end overflow-hidden rounded-sm bg-gray-200/80"
                  title={`${item.rating} stars: ${item.count} reviews`}
                >
                  <div
                    className="w-full rounded-sm bg-amber-400 transition-all"
                    style={{ height: `${item.count > 0 ? Math.max(pct, 12) : 0}%` }}
                  />
                </dd>
                <dt className="text-[10px] font-medium text-slate-500">{item.rating}</dt>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
