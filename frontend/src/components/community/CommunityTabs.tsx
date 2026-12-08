import type { CommunityFeedTab } from "@/types/api";

interface CommunityTabsProps {
  activeTab: CommunityFeedTab;
  onChange: (tab: CommunityFeedTab) => void;
}

const TABS: { value: CommunityFeedTab; label: string }[] = [
  { value: "for_you", label: "For you" },
  { value: "following", label: "Following" },
];

export default function CommunityTabs({
  activeTab,
  onChange,
}: CommunityTabsProps) {
  return (
    <div className="grid grid-cols-2 border-b border-gray-300 bg-white rounded-t-xl">
      {TABS.map((t) => {
        const active = activeTab === t.value;
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={`relative py-3.5 text-center text-sm transition ${
              active
                ? "font-bold text-navy-900"
                : "font-medium text-slate-600 hover:text-navy-900"
            }`}
          >
            {t.label}
            {active && (
              <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-brand" />
            )}
          </button>
        );
      })}
    </div>
  );
}