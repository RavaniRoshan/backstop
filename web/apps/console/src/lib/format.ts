export function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US");
}

export function percentOf(used: number, limit: number) {
  if (limit <= 0) return "0%";
  return `${Math.round((used / limit) * 100)}%`;
}
