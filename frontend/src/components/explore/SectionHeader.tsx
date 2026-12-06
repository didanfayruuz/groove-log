import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  to?: string;
  actionLabel?: string;
}

export default function SectionHeader({
  title,
  to,
  actionLabel,
}: SectionHeaderProps) {
  const titleContent = (
    <span className="inline-flex items-center gap-1 text-xl font-bold text-navy-900">
      <span>{title}</span>
      <ChevronRight size={20} className="text-slate-600" />
    </span>
  );

  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      {to ? (
        <Link to={to} className="transition hover:text-brand">
          {titleContent}
        </Link>
      ) : (
        <h2>{titleContent}</h2>
      )}

      {to && actionLabel && (
        <Link
          to={to}
          className="text-sm font-medium text-brand transition hover:text-brand-dark"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}