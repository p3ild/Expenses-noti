import { money } from '../../shared/format.js';

export const CHART_COLORS = {
  bar: 'var(--skin-chart-bar)',
  barSoft: 'var(--skin-chart-bar-soft)',
  line: 'var(--skin-chart-line)',
  accent: 'var(--skin-accent)',
};

const numberFormat = new Intl.NumberFormat('vi-VN');
const compactFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

export function compactValue(value, measure = 'amount') {
  if (measure === 'count') return numberFormat.format(value);

  const abs = Math.abs(value);

  if (abs >= 1_000_000_000) return `${compactFormat.format(value / 1_000_000_000)} tỷ`;
  if (abs >= 1_000_000) return `${compactFormat.format(value / 1_000_000)} tr`;
  if (abs >= 1_000) return `${compactFormat.format(value / 1_000)} k`;
  return numberFormat.format(value);
}

export function fullValue(value, measure = 'amount') {
  return measure === 'count' ? `${numberFormat.format(value)} GD` : money(value);
}

export function percentText(value) {
  return `${Number(value || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

export const shortDate = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
export const fullDate = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
export const monthRange = (start, end) => (start && end ? `${shortDate(start)} – ${shortDate(end)}` : '');
