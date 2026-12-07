interface Props {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

// Tampilkan maksimal 5 nomor di sekitar halaman aktif
function getPages(page: number, total: number): number[] {
  const start = Math.max(1, Math.min(page - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export default function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  const base =
    "h-9 min-w-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-navy-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-white";

  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
      <button className={base} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>

      {getPages(page, totalPages).map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          aria-current={p === page ? "page" : undefined}
          className={
            p === page
              ? "h-9 min-w-9 rounded-md border border-brand bg-brand px-3 text-sm font-semibold text-white"
              : base
          }
        >
          {p}
        </button>
      ))}

      <button className={base} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}