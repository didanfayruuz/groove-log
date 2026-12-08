import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number | string;
  badgeText?: string;
  badgeTone?: "emerald" | "amber" | "red" | "slate";
  icon: LucideIcon;
  subtitle?: string;
}

const BADGE_STYLES: Record<NonNullable<StatCardProps["badgeTone"]>, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function StatCard({
  title,
  value,
  badgeText,
  badgeTone = "emerald",
  icon: Icon,
  subtitle,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </p>
        <div className="rounded-lg bg-slate-100 p-2 text-navy-900">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="text-2xl font-bold text-navy-900">
          {typeof value === "number" ? value.toLocaleString("id-ID") : value}
        </p>
        {badgeText && (
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${BADGE_STYLES[badgeTone]}`}
          >
            {badgeText}
          </span>
        )}
      </div>

      {subtitle && <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}