export const ICON_OF_CODE = {
  id: 'hashtag',
  transaction_date: 'calendar-day',
  card_product: 'credit-card',
  card_holder: 'user',
  amount: 'money-bill-wave',
  transaction_type: 'shapes',
  subject: 'bag-shopping',
  note: 'note-sticky',
  statement_date: 'file-invoice',
  statement_due_date: 'hourglass-half',
  statement_payment_date: 'check-double',
  payment_date: 'calendar-check',
  payment_amount: 'money-bill-transfer',
  fee_percent: 'percent',
  fee_amount: 'receipt',
  expected_refund: 'rotate-left',
  actual_refund: 'hand-holding-dollar',
  profit: 'coins',
  price_difference: 'scale-balanced',
  refund_status: 'clipboard-check',
  hide: 'eye-slash',
};

export const ICON_OF_KIND = {
  money: 'money-bill-wave',
  date: 'calendar-day',
  catalog: 'tags',
  checkbox: 'square-check',
  auto: 'gear',
  text: 'tag',
};

export function kindOfRowType(rowType) {
  const t = String(rowType || '');
  if (t === 'date') return 'date';
  if (t === 'number') return 'money';
  if (t === 'checkbox') return 'checkbox';
  if (t.startsWith('sheet$')) return 'catalog';
  return 'text';
}

export function iconOfColumn(code, kind) {
  return ICON_OF_CODE[code] || ICON_OF_KIND[kind] || ICON_OF_KIND.text;
}

export function iconOfLabel(label, fields = []) {
  const f = (fields || []).find((x) => x.label === label);
  return iconOfColumn(f && f.code, f && f.kind);
}
