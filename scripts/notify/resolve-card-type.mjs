import { cardTypeOfApp, contentOfRecord } from './app-card-type.mjs';

export function resolveCardType(row) {
  const r = row || {};
  const stored = String(r.card_type ?? '').trim().toLowerCase();
  const byRule = cardTypeOfApp(r.app_key, contentOfRecord(r), String(r.account ?? '').trim());
  if (!byRule) return { card_type: stored, stored, from: stored ? 'stored' : '', masked: false };
  return {
    card_type: byRule,
    stored,
    from: 'rule',

    masked: Boolean(stored && stored !== byRule),
  };
}

export function maskedNote(stored, effective) {
  return `dòng đang ghi '${stored}' nhưng rule "Loại thẻ theo app" đè thành '${effective}' khi hiển thị — `
    + 'sửa rule ở popup "Loại thẻ theo app" nếu muốn giữ giá trị đã ghi.';
}
