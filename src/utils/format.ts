export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatMeters(value: number): string {
  if (value >= 1000) return `${formatNumber(value / 1000, 2)} km`;
  return `${formatNumber(value, 1)} m`;
}

export function formatMs(value: number): string {
  return `${formatNumber(value, 2)} ms`;
}
