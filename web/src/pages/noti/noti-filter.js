import { parseVNStamp } from '../../../../scripts/core-engine/string-util.mjs';
import { pickValues } from '../../shared/gd-opts.js';

export const NO_TYPE = '__none__';

export function notiFiltered(rows = [], fv = {}) {
  const needle = String(fv.text ?? '').trim().toLowerCase();
  const parseFilters = pickValues(fv.parse);
  const typeFilters = pickValues(fv.type);
  const cardFilters = pickValues(fv.card);
  const appFilters = pickValues(fv.app);
  const deviceFilters = pickValues(fv.device);
  const accountFilter = String(fv.account ?? '').replace(/\s+/g, '').toLowerCase();

  const hit = (filters, test) => filters.length === 0 || filters.some(test);
  const same = (value) => (v) => (v === NO_TYPE ? value === '' : value === v);
  const typeOf = (r) => [String(r.transaction_type ?? '').trim(), String(r.money_type ?? '').trim()];
  const typeHit = (r, v) => {
    const vals = typeOf(r);
    return v === NO_TYPE ? vals.every((x) => x === '') : vals.includes(v);
  };

  return rows
    .filter((r) => {
      const u = String(r.unparsed ?? '').trim();
      return hit(parseFilters, (v) => (v === 'unparsed' ? u !== '' : u === ''));
    })
    .filter((r) => hit(typeFilters, (v) => typeHit(r, v)))
    .filter((r) => hit(deviceFilters, same(String(r.device_detail ?? '').trim())))
    .filter((r) => hit(cardFilters, same(String(r.card_type ?? '').trim())))
    .filter((r) => hit(appFilters, same(String(r.app ?? '').trim())))
    .filter((r) => {
      if (!accountFilter) return true;
      return String(r.account ?? '').replace(/\s+/g, '').toLowerCase().includes(accountFilter);
    })
    .filter((r) => {
      if (!needle) return true;
      return Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(needle));
    })
    .sort((a, b) => {
      const ta = parseVNStamp(a.received_at);
      const tb = parseVNStamp(b.received_at);
      if (ta === null && tb === null) return 0;
      if (ta === null) return 1;
      if (tb === null) return -1;
      return tb - ta;
    });
}
