import type { CommunityFeedTypeFilter } from "@/types/api";

interface ActivityTypeFilterProps {
  value: CommunityFeedTypeFilter;
  onChange: (next: CommunityFeedTypeFilter) => void;
}

const OPTIONS: { value: CommunityFeedTypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "review", label: "Reviews" },
  { value: "collection", label: "Collection Logs" },
];

export default function ActivityTypeFilter({
  value,
  onChange,
}: ActivityTypeFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? "bg-brand text-white"
                : "border border-gray-300 bg-white text-slate-600 hover:text-navy-900"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}