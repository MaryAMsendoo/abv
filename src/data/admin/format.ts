const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
};

const DATE_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  ...DATE_FORMAT,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
};

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", DATE_FORMAT);
}

export function formatDateTime(value: string) {
  return new Date(value).toLocaleDateString("en-GB", DATE_TIME_FORMAT);
}

export function formatOrderCount(count: number) {
  return `${count} ${count === 1 ? "order" : "orders"}`;
}
