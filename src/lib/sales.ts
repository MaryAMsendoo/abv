// Wording for sales figures shown to shoppers.

/** "8 sold", "1.2K+ sold", "41K+ sold"; nothing until something has sold. */
export function soldLabel(count: number | undefined): string | null {
  if (!count || count <= 0) return null;
  if (count < 1000) return `${count} sold`;
  const thousands = count / 1000;
  const shown = thousands < 10 ? Math.floor(thousands * 10) / 10 : Math.floor(thousands);
  return `${shown}K+ sold`;
}

/** "Ends today", "1 day left", "3 days left"; null once it has ended. */
export function saleTimeLeft(endsAt: string | undefined, now = Date.now()): string | null {
  if (!endsAt) return null;
  const left = Date.parse(endsAt) - now;
  if (!(left > 0)) return null;
  const days = Math.ceil(left / 86_400_000);
  if (days <= 1 && new Date(endsAt).toDateString() === new Date(now).toDateString()) return "Ends today";
  return days === 1 ? "1 day left" : `${days} days left`;
}
