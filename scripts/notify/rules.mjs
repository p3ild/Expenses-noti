import { readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { stripJsonc } from '../core-engine/jsonc.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const RULES_FILE = join(HERE, '..', '..', 'noti-rules.jsonc');

const HEADER = `// noti-rules.jsonc — LUẬT PHÂN LOẠI thông báo TCB: regex khớp trong nội dung → transaction_type.
//
// Sửa tay file này, hoặc mở popup "Luật phân loại" trên page /noti (ghi lại cả file, giữ
// nguyên header này — comment tay thêm ngoài header sẽ mất khi lưu bằng popup).
//
// Rule ĐẦU TIÊN khớp là rule thắng. match là regex JavaScript, so với NỘI DUNG đã bóc tách
// (description), mặc định không phân biệt hoa/thường. Regex hỏng bị bỏ qua khi đọc (xem
// rulesError); popup/saveRules từ chối ghi danh sách có regex hỏng.
//
//   match             — chuỗi regex (vd "\\\\stt\\\\s" bắt " TT " có khoảng trắng hai bên)
//   transaction_type  — nhãn ghi vào cột transaction_type của noti_tcb.tsv khi khớp
`;

let _cache = null;
let _cacheKey = null;

function _keyNow() {
  try {
    const st = statSync(RULES_FILE);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return null;
  }
}

const typeOfRow = (row) => String(row?.transaction_type ?? row?.type ?? '').trim();

function _load() {
  let text = '';
  try {
    text = readFileSync(RULES_FILE, 'utf8');
  } catch {
    return { rules: [], error: null };
  }
  let raw;
  try {
    const parsed = JSON.parse(stripJsonc(text));
    raw = Array.isArray(parsed) ? parsed : parsed.rules;
  } catch (e) {
    return { rules: [], error: `noti-rules.jsonc hỏng JSON: ${e.message}` };
  }
  if (!Array.isArray(raw)) return { rules: [], error: 'noti-rules.jsonc thiếu mảng "rules"' };

  const rules = [];
  const bad = [];
  for (const [i, row] of raw.entries()) {
    const match = String(row?.match ?? '').trim();
    const transaction_type = typeOfRow(row);
    if (!match || !transaction_type) { bad.push(`rule #${i + 1}: thiếu match hoặc transaction_type`); continue; }
    try {

      const flags = String(row.flags ?? '').replace(/[^a-z]/gi, '');
      rules.push({ re: new RegExp(match, flags.includes('i') ? flags : `i${flags}`), transaction_type, match });
    } catch (e) {
      bad.push(`rule #${i + 1} ("${match}"): regex hỏng — ${e.message}`);
    }
  }
  return { rules, error: bad.length ? bad.join('; ') : null };
}

function snapshot() {
  const key = _keyNow();
  if (_cache === null || key !== _cacheKey) {
    _cache = _load();
    _cacheKey = key;
  }
  return _cache;
}

export function transactionTypeOf(text) {
  const s = String(text ?? '');
  if (!s.trim()) return '';
  for (const { re, transaction_type } of snapshot().rules) {

    re.lastIndex = 0;
    if (re.test(s)) return transaction_type;
  }
  return '';
}

export function rulesError() {
  return snapshot().error || '';
}

export function listRules() {
  return snapshot().rules.map(({ match, transaction_type }) => ({ match, transaction_type }));
}

export function readRules() {
  return { rules: listRules(), error: rulesError() };
}

export function saveRules(list) {
  const rows = Array.isArray(list) ? list : [];
  const clean = [];
  const bad = [];
  rows.forEach((row, i) => {
    const match = String(row?.match ?? '').trim();
    const transaction_type = typeOfRow(row);
    if (!match && !transaction_type) return;
    if (!match) { bad.push(`dòng ${i + 1}: thiếu input (regex)`); return; }
    if (!transaction_type) { bad.push(`dòng ${i + 1}: thiếu TransactionType`); return; }
    try { new RegExp(match); } catch (e) { bad.push(`dòng ${i + 1}: regex hỏng — ${e.message}`); return; }
    clean.push({ match, transaction_type });
  });
  if (bad.length) {
    const err = new Error(bad.join('; '));
    err.code = 'VALIDATION';
    throw err;
  }
  const body = `${HEADER}${JSON.stringify({ rules: clean }, null, 2)}\n`;
  writeFileSync(`${RULES_FILE}.tmp`, body, 'utf8');
  renameSync(`${RULES_FILE}.tmp`, RULES_FILE);
  resetRulesCache();
  return readRules();
}

export function resetRulesCache() {
  _cache = null;
  _cacheKey = null;
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  const before = readFileSync(RULES_FILE, 'utf8');
  try {
    writeFileSync(RULES_FILE, JSON.stringify({
      rules: [
        { match: '\\stt\\s', transaction_type: 'thanh toán thẻ' },
        { match: 'hoàn tiền', type: 'hoàn tiền' },
        { match: '(', transaction_type: 'hỏng' },
      ],
    }));
    resetRulesCache();

    ok(transactionTypeOf('Đã THANH TOÁN TT cho thẻ 1234') === 'thanh toán thẻ', '\\stt\\s khớp (hoa/thường)');
    ok(transactionTypeOf('có TT ở giữa') === 'thanh toán thẻ', 'khớp khi có khoảng trắng hai bên');
    ok(transactionTypeOf('không có gì') === '', 'không khớp → rỗng');
    ok(transactionTypeOf('TT') === '', '"TT" không có \\s hai bên → không khớp');
    ok(transactionTypeOf('') === '', 'chuỗi rỗng → rỗng');
    ok(transactionTypeOf('Hoàn TIỀN kì 11') === 'hoàn tiền', 'khoá cũ `type` vẫn đọc được');
    ok(rulesError() !== '', `regex hỏng có cảnh báo (got ${JSON.stringify(rulesError())})`);
    ok(!listRules().some((r) => r.transaction_type === 'hỏng'), 'luật regex hỏng bị bỏ khỏi danh sách');

    const saved = saveRules([
      { match: 'abc', transaction_type: 'loại mới' },
      { match: '', transaction_type: '' },
    ]);
    ok(saved.rules.length === 1 && saved.rules[0].transaction_type === 'loại mới', `saveRules lưu (got ${JSON.stringify(saved.rules)})`);
    ok(/^\/\/ noti-rules\.jsonc/.test(readFileSync(RULES_FILE, 'utf8')), 'saveRules giữ header');
    let rejected = '';
    try { saveRules([{ match: '(', transaction_type: 'x' }]); } catch (e) { rejected = e.code || 'err'; }
    ok(rejected === 'VALIDATION', `saveRules từ chối regex hỏng (got ${rejected})`);
    ok(listRules()[0].match === 'abc', 'file không bị ghi khi lưu hỏng');

    writeFileSync(RULES_FILE, JSON.stringify({ rules: [{ match: 'xyz9', transaction_type: 'mới' }] }));
    ok(transactionTypeOf('xx xyz9 yy') === 'mới', 'mtime: file đổi → đọc lại ngay');
  } finally {
    writeFileSync(RULES_FILE, before);
    resetRulesCache();
  }

  console.log('rules selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
