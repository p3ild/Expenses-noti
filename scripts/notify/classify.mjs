import { contentOfRecord } from './app-card-type.mjs';
import { resolveCardType } from './resolve-card-type.mjs';
import { transactionTypeOf } from './rules.mjs';
import { parseVnd } from '../core-engine/string-util.mjs';

export const TYPE_SPEND = 'Tiêu dùng';
export const TYPE_CASHBACK = 'Tiêu hoàn';
export const TYPE_REFUND = 'Hoàn tiền';
export const TYPE_STATEMENT = 'Thanh toán thẻ';
export const TYPE_INTERNAL = 'Chuyển nội bộ';

export const TRANSACTION_TYPES = [TYPE_SPEND, TYPE_CASHBACK, TYPE_REFUND, TYPE_STATEMENT, TYPE_INTERNAL];

const PAIR_WINDOW_DAYS = 8;
const STATEMENT_HINT = /tra tien/;

const plainText = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const dayOf = (stamp) => {
  const m = String(stamp ?? '')
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  return Math.floor(new Date(+m[3], +m[2] - 1, +m[1]).getTime() / 86_400_000);
};

const accountOf = (record) => String(record.account ?? '').trim();

const cardTypeOf = (record) => resolveCardType(record).card_type;

export function classifyNotifications(records = []) {
  const list = Array.isArray(records) ? records : [];
  const signed = list.map((record) => parseVnd(record.signed_amount));
  const types = list.map((record) => String(record.transaction_type ?? '').trim());

  list.forEach((record, i) => {
    if (types[i]) return;
    types[i] = transactionTypeOf(contentOfRecord(record));
  });

  list.forEach((record, i) => {
    if (signed[i] >= 0) return;
    if (types[i] && types[i] !== TYPE_SPEND) return;
    if (cardTypeOf(record) !== 'credit') return;
    types[i] = TYPE_CASHBACK;
  });

  const groups = new Map();
  list.forEach((record, i) => {
    if (types[i]) return;
    if (cardTypeOf(record) !== 'debit') return;
    const amount = Math.abs(signed[i]);
    if (!amount) return;
    const group = groups.get(amount) || [];
    group.push(i);
    groups.set(amount, group);
  });

  for (const indexes of groups.values()) {
    const outgoing = indexes.filter((i) => signed[i] < 0);
    const incoming = indexes.filter((i) => signed[i] > 0);
    const paired = new Set();

    for (const i of outgoing) {
      const dayOut = dayOf(list[i].received_at);
      let best = -1;
      let bestGap = Infinity;

      for (const j of incoming) {
        if (paired.has(j)) continue;
        if (accountOf(list[i]) === accountOf(list[j])) continue;
        const dayIn = dayOf(list[j].received_at);
        if (dayOut === null || dayIn === null) continue;
        const gap = Math.abs(dayOut - dayIn);
        if (gap > PAIR_WINDOW_DAYS || gap >= bestGap) continue;
        best = j;
        bestGap = gap;
      }

      if (best < 0) continue;
      paired.add(best);
      types[i] = TYPE_INTERNAL;
      types[best] = TYPE_INTERNAL;
    }
  }

  list.forEach((record, i) => {
    if (types[i] || signed[i] >= 0) return;
    if (!STATEMENT_HINT.test(plainText(contentOfRecord(record)))) return;
    types[i] = TYPE_STATEMENT;
  });

  return types;
}
