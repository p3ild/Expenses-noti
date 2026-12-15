import { foldedVocab } from '../../core-engine/string-util.mjs';
import { moneyTypeOptions } from '../../notify/store.mjs';

const LIVE_SUGGEST_MAX = 24;

function kindOf(code, typ) {
  const t = String(typ || '');
  if (t.startsWith('sheet$')) return 'catalog';
  if (t === 'date') return 'date';
  if (t === 'number') return 'money';
  if (t === 'checkbox') return 'checkbox';
  if (!t) return 'auto';
  return 'text';
}

function mergeMoneyTypes(values) {
  return foldedVocab([...(values || []), ...moneyTypeOptions()]).map((e) => e.value);
}

export function gdFields(table, lookup = () => []) {
  const dn = (table && table.display_names) || {};
  const col_map = (table && table.col_map) || {};
  const required_map = (table && table.required_map) || {};
  const type_map = (table && table.type_map) || {};

  const liveOf = (code) => {
    const ci = col_map[code];
    const spellings = [];
    for (const r of table.data_rows || []) {
      const s = String(r[ci] ?? '').trim();
      if (s) spellings.push(s);
    }
    const vocab = foldedVocab(spellings);
    const filled = spellings.length;
    const distinct = vocab.length;
    if (!distinct || (filled > 8 && distinct > filled / 2)) return [];

    return vocab
      .sort((a, b) => b.count - a.count)
      .slice(0, LIVE_SUGGEST_MAX)
      .map((e) => e.value);
  };

  return Object.keys(col_map)
    .sort((a, b) => col_map[a] - col_map[b])
    .filter((code) => code !== 'row_code')
    .map((code) => {
      const typ = type_map[code] || '';
      const ref = String(typ).startsWith('sheet$') ? String(typ) : null;
      const kind = kindOf(code, typ);

      const auto = required_map[code] === 'bot-auto-generate' || kind === 'auto';
      let values = [];
      if (ref) values = lookup(ref);
      else if (kind === 'text' && !auto) {
        values = liveOf(code);
        if (code === 'transaction_type') values = mergeMoneyTypes(values);
      }
      return {
        code,
        label: String(dn[code] || code).replace(/\s*\n\s*/g, ' '),
        type: String(typ),
        ref,
        kind,
        required: required_map[code] === 'input',
        auto,
        fillback: false,
        values,
      };
    });
}
