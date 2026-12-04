interface Props {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  const btn =
    "rounded-md border border-navy-800 px-3 py-1 text-sm disabled:opacity-40 hover:border-brand";

  return (
    <div className="mt-8 flex items-center justify-center gap-4">
      <button className={btn} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Sebelumnya
      </button>
      <span className="text-sm text-slate-400">
        Halaman {page} dari {totalPages}
      </span>
      <button
        className={btn}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Berikutnya
      </button>
    </div>
  );
}