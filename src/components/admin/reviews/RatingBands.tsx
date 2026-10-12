import { Icon } from "@/components/shared/Icon";

export type RatingBand = {
  id: string;
  label: string;
  min: number;
  max: number | null;
};

export const RATING_BANDS: RatingBand[] = [
  { id: "band-45", label: "4.5 – 5.0", min: 4.5, max: 5 },
  { id: "band-40", label: "4.0 – 4.4", min: 4, max: 4.49 },
  { id: "band-35", label: "3.5 – 3.9", min: 3.5, max: 3.99 },
  { id: "band-30", label: "3.0 – 3.4", min: 3, max: 3.49 },
  { id: "band-low", label: "Below 3.0", min: 0, max: 2.99 },
];

export function ratingBand(rating: number): RatingBand {
  const match = RATING_BANDS.find(
    (band) => rating >= band.min && (band.max === null || rating <= band.max),
  );

  return match ?? RATING_BANDS[RATING_BANDS.length - 1];
}

export function bandCounts(ratings: number[]) {
  return RATING_BANDS.map((band) => ({
    band,
    count: ratings.filter((rating) => ratingBand(rating).id === band.id).length,
  }));
}

export function RatingBands({ ratings }: { ratings: number[] }) {
  const rows = bandCounts(ratings);
  const peak = Math.max(...rows.map((row) => row.count), 1);

  return (
    <div>
      <p className="sr-only">
        Products per rating band, counted from the static rating fields:{" "}
        {rows.map((row) => `${row.band.label} — ${row.count}`).join(", ")}.
      </p>
      <ul aria-hidden className="grid gap-3">
        {rows.map((row) => (
          <li
            className="grid grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-3"
            key={row.band.id}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Icon className="size-3.5 shrink-0 text-[#d6b45b]" name="star" />
              {row.band.label}
            </span>
            <span className="block h-3 overflow-hidden rounded-full bg-surface">
              <span
                className="block h-full rounded-full bg-brand-copper/85"
                style={{ width: `${(row.count / peak) * 100}%` }}
              />
            </span>
            <span className="text-right text-xs tabular-nums text-muted">
              {row.count} {row.count === 1 ? "product" : "products"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
