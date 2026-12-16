export function formatUsd(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits,
  }).format(value);
}

export function formatUsdPerRequest(value: number): string {
  if (value === 0) return "$0.00";
  if (value < 0.01) {
    return `$${value.toFixed(5)}`;
  }
  return formatUsd(value, 4);
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatExactNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}
