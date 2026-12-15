import { money } from './format.js';

import { iconOfColumn, kindOfRowType } from './col-icons.js';

const SKIP = new Set(['id', 'row_number', 'hide', '_book', '_period', '_refund']);

export function columnsFor(meta, sheetName) {
  for (const m of Object.values(meta || {})) {
    const hit = ((m || {}).sheets || []).find((s) => s.sheetName === sheetName);
    if (hit) return hit.columns || {};
  }
  return {};
}

export function columnsOf(columns, records) {
  const meta = columns || {};
  const shown = new Set();
  for (const r of records) {
    for (const [k, v] of Object.entries(r)) if (String(v ?? '').trim()) shown.add(k);
  }
  for (const s of SKIP) shown.delete(s);

  const known = Object.keys(meta).filter((c) => shown.has(c));
  const extra = [...shown].filter((c) => !meta[c]).sort();

  return [...known, ...extra].map((code) => ({
    code,
    label: meta[code]?.display_name || code,

    isMoney: meta[code]?.row_type === 'number',

    rowType: meta[code]?.row_type,
  }));
}

export function iconOf(c) {
  return iconOfColumn(c.code, kindOfRowType(c.rowType));
}

export const CHIP_CLASS = { money: ' gd-tag-money', catalog: ' gd-tag-bank', text: ' gd-tag-who' };

export const NO_CHIP = { transaction_type: 1, note: 1 };

export const MONEY_NUM = /^[\d.,]+$/;

export function kindOf(c) {
  if (c.isMoney) return 'money';
  const t = String(c.rowType || '');
  if (t === 'date') return 'date';
  if (t.startsWith('sheet$')) return 'catalog';
  return 'text';
}

export function cellOf(c, record) {
  const raw = String(record?.[c.code] ?? '').trim();
  if (!raw) return null;
  const kind = kindOf(c);
  const isNum = MONEY_NUM.test(raw.replace(/[₫đ]/g, ''));
  return {
    icon: iconOf(c),
    code: c.code,
    label: c.label,
    kind,

    value: kind === 'money' && isNum ? money(raw) : raw,
  };
}

export function rowPairs(cols, record) {
  return (cols || []).map((c) => cellOf(c, record)).filter(Boolean);
}
