import type { SalesPoint } from "@/data/admin/selectors";

type TrendChartProps = {
  points: SalesPoint[];
  valueLabel: (value: number) => string;
  summary: string;
};

export function TrendChart({ points, valueLabel, summary }: TrendChartProps) {
  const peak = Math.max(...points.map((point) => point.revenue), 1);

  return (
    <div>
      <p className="sr-only">{summary}</p>
      <div aria-hidden className="flex h-48 gap-2 sm:gap-3">
        {points.map((point) => {
          const share = point.revenue / peak;

          return (
            <div
              className="flex h-full min-w-0 flex-1 flex-col items-center gap-2"
              key={point.weekStart}
            >
              <span className="text-xs font-semibold text-foreground tabular-nums">
                {point.revenue > 0 ? valueLabel(point.revenue) : "—"}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t transition-all ${
                    point.revenue > 0 ? "bg-brand-copper/85" : "bg-border"
                  }`}
                  style={{ height: `${Math.max(share * 100, point.revenue > 0 ? 8 : 3)}%` }}
                />
              </div>
              <span className="w-full truncate text-center text-[0.6875rem] text-muted">
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>Weekly totals from local management records</caption>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            <th scope="col">Orders</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.weekStart}>
              <th scope="row">{point.label}</th>
              <td>{point.orders}</td>
              <td>{valueLabel(point.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
