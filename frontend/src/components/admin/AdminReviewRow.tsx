import { Link } from "react-router-dom";
import type { AdminReviewItem } from "@/features/admin/adminApi";
import StarRating from "@/components/shared/StarRating";

export default function AdminReviewRow({ item }: { item: AdminReviewItem }) {
  const isHidden = item.moderationStatus === "hidden";

  return (
    <tr className="hover:bg-slate-50/60">
      <td className="px-5 py-3.5">
        <p className="font-semibold text-navy-900">
          @{item.author.username}{" "}
          <span className="font-normal text-slate-500">pada</span>{" "}
          {item.album.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
          {item.body || "Memberikan rating tanpa ulasan teks."}
        </p>
      </td>

      <td className="px-4 py-3.5">
        <div className="flex items-center gap-1.5">
          <StarRating value={item.rating} size={14} />
          <span className="text-xs font-semibold text-navy-900">
            {item.rating.toFixed(1)}
          </span>
        </div>
      </td>

      <td className="px-4 py-3.5">
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            isHidden
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {isHidden ? "Hidden" : "Published"}
        </span>
      </td>

      <td className="px-4 py-3.5 text-xs text-slate-500">
        {new Date(item.createdAt).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}
      </td>

      <td className="px-5 py-3.5 text-right">
        <Link
          to={`/admin/reviews/${item.id}`}
          className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
        >
          Detail
        </Link>
      </td>
    </tr>
  );
}