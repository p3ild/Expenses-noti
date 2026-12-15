import { gdFields } from '../api/routes/gd.mjs';
import { moneyTypeOptions } from './store.mjs';
import { foldedVocab } from '../core-engine/string-util.mjs';

export const REF_FIELDS = ['transaction_type', 'subject', 'card_holder', 'card_product', 'note'];

const REF_CODE = { transaction_type: 'money_type' };
const refCodeOf = (code) => REF_CODE[code] || code;

export const mergeMoneyTypes = (values, extra = moneyTypeOptions()) => (
  foldedVocab([...(values || []), ...extra]).map((e) => e.value)
);

const withMoneyTypes = (fields, extra) => {
  if (!extra.length) return fields;
  const base = fields.find((f) => f.code === 'money_type');
  const values = mergeMoneyTypes(base ? base.values : [], extra);
  if (!base) return [{ code: 'money_type', label: 'Loại GD', values }, ...fields];
  return fields.map((f) => (f.code === 'money_type' ? { ...f, values } : f));
};

const _byTable = new Map();
const _merged = new Map();

let _books = null;

export function clearRefCache() {
  _books = null;
  _byTable.clear();
  _merged.clear();
}

export function refsOfTable(name, table) {
  const key = String(name ?? '').trim();
  if (!key || !table) return [];
  const hit = _byTable.get(key);
  if (hit) return hit.fields;
  const fields = gdFields(table);
  _byTable.set(key, { fields, at: Date.now() });
  return fields;
}

export function mergeRefs(names, readTable, moneyTypes = null) {
  const list = (names || []).map((n) => String(n ?? '').trim()).filter(Boolean);
  const extra = moneyTypes === null ? moneyTypeOptions() : moneyTypes;

  const key = list.slice().sort().join(',');
  const hit = _merged.get(key);
  if (hit) return withMoneyTypes(hit.fields, extra);

  const byCode = new Map();
  for (const name of list) {
    let table = null;
    try { table = readTable(name); } catch { table = null; }
    if (!table) continue;
    for (const f of refsOfTable(name, table)) {
      if (!REF_FIELDS.includes(f.code)) continue;
      if (!Array.isArray(f.values) || !f.values.length) continue;
      const code = refCodeOf(f.code);
      if (!byCode.has(code)) byCode.set(code, { meta: f, seen: new Set(), values: [] });
      const slot = byCode.get(code);
      for (const v of f.values) {
        if (slot.seen.has(v)) continue;
        slot.seen.add(v);
        slot.values.push(v);
      }
    }
  }

  const fields = REF_FIELDS
    .map(refCodeOf)
    .filter((code) => byCode.has(code))
    .map((code) => {
      const { meta, values } = byCode.get(code);
      return { code, label: meta.label, values };
    });
  _merged.set(key, { fields, at: Date.now() });
  return withMoneyTypes(fields, extra);
}

export function cachedBooks(discover) {
  if (_books) return _books.names;
  const names = (discover ? discover() : null) || [];
  _books = { names, at: Date.now() };
  return names;
}

export function refCacheInfo() {
  return {
    books: _books ? _books.names : null,
    tables: [..._byTable.keys()],
    merged: [..._merged.keys()],
    oldest: Math.min(
      ...[..._byTable.values(), ..._merged.values()].map((e) => e.at),
      Date.now(),
    ),
  };
}
