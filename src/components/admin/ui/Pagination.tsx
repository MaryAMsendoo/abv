type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
};

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  label = "results",
}: PaginationProps) {
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);

  if (pageCount === 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Result pages"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3"
    >
      <p className="text-sm text-muted">
        Showing {from}–{to} of {total} {label}
      </p>
      <div className="flex items-center gap-2">
        <button
          className="min-h-10 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-surface disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          Previous
        </button>
        <p aria-live="polite" className="px-2 text-sm font-medium text-foreground">
          Page {page} of {pageCount}
        </p>
        <button
          className="min-h-10 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-surface disabled:opacity-40"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export function paginate<T>(rows: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;

  return rows.slice(start, start + pageSize);
}
