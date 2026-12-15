import { monthKey, parseVnd, parseVNDate } from './string-util.mjs';

export function periodTypeOf(map, card_product) {
  const id = String(card_product ?? '').trim();
  return (map && map[id]) || 'kỳ sao kê';
}

export function periodKeyOf(r, type) {

  if (type !== 'tháng') return r.statement_date || '';

  return monthKey(r.transaction_date) || '';
}

export function cashbackPeriodLabel(typeMap, card_product, key) {
  return periodTypeOf(typeMap, card_product) === 'tháng'
    ? `Tháng ${String(key).slice(3)}`
    : String(key ?? '');
}

export function periodKey(book, card_product, card_holder, period) {
  return [book, card_product, card_holder, period]
    .map((v) => String(v ?? '').trim()).join('|');
}

export function periodRowKey(r) {
  return periodKey(r && r._book, r && r.card_product, r && r.card_holder, r && r._period);
}

export function refundAmountOf(r) {
  const actual = String((r && r.actual_refund) ?? '').trim();
  return /\d/.test(actual) ? parseVnd(actual) : parseVnd(r && r.expected_refund);
}

export function pendingPeriodKeys(records, typeMap = {}) {
  return new Set(cashbackPeriods(records, typeMap)
    .filter((r) => r.pending)
    .map((r) => periodKey(r.book, r.card_product, r.card_holder, r.period)));
}

export function cashbackPeriods(records, typeMap = {}, capMap = {}, percentMap = {}) {
  const rows = new Map();
  for (const r of records || []) {

    const card = String(r.card_product ?? '').trim();
    if (!card) continue;
    const holder = String(r.card_holder ?? '').trim();
    const period = String(r._period ?? '');
    const book = String(r._book ?? '');
    const key = periodKey(book, card, holder, period);
    let row = rows.get(key);
    if (!row) {
      row = {
        book: book || null, card_product: card, card_holder: holder, period,
        label: cashbackPeriodLabel(typeMap, card, period),
        due: '', paid: '', gd: 0, spend: 0, refund: 0, fee: 0, profit: 0, _due: 0, _paid: 0,
        _settled: 0,
      };
      rows.set(key, row);
    }
    row.gd += 1;
    row.spend += parseVnd(r.amount);

    row.refund += refundAmountOf(r);

    row.fee += parseVnd(r.fee_amount);

    const actual = String(r.actual_refund ?? '').trim();
    if (/\d/.test(actual)) {
      row.profit += parseVnd(actual) - parseVnd(r.fee_amount);
      row._settled += 1;
    }

    const d = parseVNDate(String(r.statement_due_date ?? '').trim());
    if (d && d.getTime() > row._due) { row._due = d.getTime(); row.due = String(r.statement_due_date).trim(); }

    const p = parseVNDate(String(r.statement_payment_date ?? '').trim());
    if (p && p.getTime() > row._paid) { row._paid = p.getTime(); row.paid = String(r.statement_payment_date).trim(); }
  }

  return [...rows.values()]
    .filter((r) => r.spend !== 0)

    .map(({ _due, _paid, _settled, ...r }) => {

      const cap = Number(capMap[r.card_product]) || 0;
      const pct = Number(percentMap[r.card_product]) || 0;
      const earned = r.refund > 0
        ? r.refund
        : (pct ? Math.min(Math.round((r.spend * pct) / 100), cap || Infinity) : 0);
      return {
        ...r,
        cap,
        earned,

        settled: _settled > 0,

        profit_partial: _settled > 0 && _settled < r.gd,
        profit: r.profit,

        pending: r.refund === 0,
      };
    });
}
