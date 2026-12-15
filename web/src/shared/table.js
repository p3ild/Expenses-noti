export const COLS_GROUP = [
  ['transaction_date', 'amount'],
  ['card_product', 'card_holder'],

  ['subject', 'transaction_type'],

  ['fee_percent', 'fee_amount'],
  ['payment_date', 'payment_amount'],
];

export function groupCells(cols, groups = COLS_GROUP) {
  const cells = [];
  const taken = new Set();
  for (const c of cols) {
    if (taken.has(c.code)) continue;
    const group = groups.find((g) => g.includes(c.code));
    const cell = group ? group.map((code) => cols.find((x) => x.code === code)).filter(Boolean) : [c];
    for (const x of cell) taken.add(x.code);
    cells.push(cell);
  }
  return cells;
}

export function splitCells(cols, codes) {
  const split = new Set(codes);
  return groupCells(cols).flatMap((cell) => (cell.some((c) => split.has(c.code)) ? cell.map((c) => [c]) : [cell]));
}

export const HIDE_NARROW = ['statement_date', 'expected_refund', 'statement_payment_date'];

export const GD_MAIN = [
  'transaction_date', 'amount',
  'card_product', 'card_holder',
  'payment_date', 'payment_amount',
];
export const GD_EXTRA = [
  'statement_date', 'statement_payment_date', 'expected_refund',
  'subject', 'transaction_type', 'fee_percent', 'fee_amount',
];

export function hideOnNarrow(cols, codes = HIDE_NARROW) {
  const set = new Set(codes);
  for (const c of cols) if (set.has(c.code)) c.hideNarrow = true;
  return cols;
}

export function narrowClass(cell) {
  const cols = Array.isArray(cell) ? cell : [cell];
  return cols.length && cols.every((c) => c.hideNarrow) ? ' cf-hide-narrow' : '';
}

export function cellPlan(cell, keep = GD_MAIN, more = GD_EXTRA) {
  const code = cell[0].code;
  if (!keep && !more) return 'all';
  if (keep && keep.includes(code)) return 'keep';
  if (more && more.includes(code)) return 'more';
  return 'plain';
}
