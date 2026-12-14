import type { ModerationAction, ModerationLogItem } from "@/types/api";
import { EmptyState } from "@/components/shared/States";

const ACTION_LABELS: Record<ModerationAction, { label: string; dot: string }> = {
  "user.status_change": { label: "Ubah status user", dot: "bg-amber-500" },
  "user.role_change": { label: "Ubah role user", dot: "bg-indigo-500" },
  "review.hide": { label: "Sembunyikan review", dot: "bg-red-500" },
  "review.restore": { label: "Pulihkan review", dot: "bg-emerald-500" },
  "catalog.create": { label: "Tambah album katalog", dot: "bg-emerald-500" },
  "catalog.update": { label: "Edit album katalog", dot: "bg-amber-500" },
  "catalog.delete": { label: "Hapus album katalog", dot: "bg-red-500" },
  "report.resolve": { label: "Resolve report", dot: "bg-emerald-500" },
  "report.dismiss": { label: "Dismiss report", dot: "bg-slate-400" },
  "comment.hide": { label: "Sembunyikan komentar", dot: "bg-red-500" },
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ModerationLogList({ items }: { items: ModerationLogItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Belum ada aktivitas moderasi"
        description="Log tindakan admin akan muncul di sini."
      />
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {items.map((item) => {
        const meta = ACTION_LABELS[item.action] ?? {
          label: item.action,
          dot: "bg-slate-400",
        };
        return (
          <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-navy-900">
                <span className="font-semibold">@{item.actor.username}</span> · {meta.label}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">{item.reason}</p>
            </div>
            <span className="shrink-0 text-[11px] text-slate-400">
              {formatShortDate(item.createdAt)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}