import type { SalesPoint } from "@/data/admin/selectors";

type TrendChartProps = {
  points: SalesPoint[];
  valueLabel: (value: number) => string;
  summary: string;
};

export function TrendChart({ points, valueLabel, summary }: TrendChartProps) {
  const peak = Math.max(...points.map((point) => point.revenue), 1);
  const labelInterval = Math.max(1, Math.ceil(points.length / 8));

  return (
    <div>
      <p className="sr-only">{summary}</p>
      <div aria-hidden className="flex h-48 min-w-0 gap-1 sm:gap-2">
        {points.map((point, index) => {
          const share = point.revenue / peak;
          const showValue = points.length <= 8;
          const showDate = index % labelInterval === 0 || index === points.length - 1;

          return (
            <div
              className="flex h-full min-w-0 flex-1 flex-col items-center gap-2"
              key={point.weekStart}
              title={`${point.label}: ${valueLabel(point.revenue)}`}
            >
              {showValue ? (
                <span className="max-w-full truncate text-xs font-semibold text-foreground tabular-nums">
                  {point.revenue > 0 ? valueLabel(point.revenue) : "—"}
                </span>
              ) : (
                <span className="h-4" />
              )}
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t transition-all ${
                    point.revenue > 0 ? "bg-brand-copper/85" : "bg-border"
                  }`}
                  style={{ height: `${Math.max(share * 100, point.revenue > 0 ? 8 : 3)}%` }}
                />
              </div>
              {showDate ? (
                <span className="w-full truncate text-center text-[0.6875rem] text-muted">
                  {point.label}
                </span>
              ) : (
                <span className="h-4" />
              )}
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>Trend totals for the selected period</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Orders</th>
            <th scope="col">Revenue or count</th>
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
