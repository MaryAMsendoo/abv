import type { ReactNode } from "react";

const HIDE_CLASS = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
};

export type TableColumn<T> = {
  id: string;
  header: string;
  headerClass?: string;
  cellClass?: string;
  hideBelow?: keyof typeof HIDE_CLASS;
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

  const cellVisibility = (column: TableColumn<T>) =>
    column.hideBelow ? HIDE_CLASS[column.hideBelow] : "";

  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto rounded-lg border border-border bg-white shadow-[var(--shadow-card)]">
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border bg-surface-subtle">
            <tr>
              {columns.map((column) => (
                <th
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted ${column.headerClass ?? ""} ${cellVisibility(column)}`}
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
                className="border-b border-border/70 transition-colors last:border-b-0 odd:bg-white even:bg-surface-subtle/60 hover:bg-[#b85c28]/5"
                key={rowKey(row, index)}
              >
                {columns.map((column) => (
                  <td
                    className={`px-4 py-3 align-middle ${column.cellClass ?? ""} ${cellVisibility(column)}`}
                    key={column.id}
                  >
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
      <p className="text-xs text-muted sm:hidden">Swipe the table sideways to see every column.</p>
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
