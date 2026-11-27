export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = String(Math.abs(rounded));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 100000000) return `${sign}${(abs / 100000000).toFixed(2)} 亿`;
  if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(1)} 万`;
  return sign + formatNumber(abs);
}

/** 金额以 PPP 国际元计，超过万/亿时缩写。 */
export function formatMoney(value: number): string {
  return formatCompact(value);
}

export function formatPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatAge(age: number): string {
  const rounded = Math.round(age * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function truncate(text: string, max = 72): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function pluralYears(n: number): string {
  return `${Math.abs(n).toFixed(1)} 年`;
}
