import type { ReactNode } from "react";

export type TableColumn<T> = {
  id: string;
  header: string;
  headerClass?: string;
  cellClass?: string;
  render: (row: T, index: number) => ReactNode;
};

type DataTableProps<T> = {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  emptyState?: ReactNode;
  footer?: ReactNode;
};

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyState,
  footer,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-white shadow-[var(--shadow-card)]">
      <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-surface-subtle">
          <tr>
            {columns.map((column) => (
              <th
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted ${column.headerClass ?? ""}`}
                key={column.id}
                scope="col"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              className="border-b border-border/70 last:border-b-0 hover:bg-surface-subtle"
              key={rowKey(row, index)}
            >
              {columns.map((column) => (
                <td className={`px-4 py-3 align-middle ${column.cellClass ?? ""}`} key={column.id}>
                  {column.render(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot className="border-t border-border bg-surface-subtle text-sm">
            {footer}
          </tfoot>
        )}
      </table>
    </div>
  );
}

export function TableRowLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      className="rounded-sm font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
      href={href}
    >
      {children}
    </a>
  );
}
