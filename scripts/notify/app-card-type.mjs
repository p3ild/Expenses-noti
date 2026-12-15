import { readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { stripJsonc } from '../core-engine/jsonc.mjs';
import { normText } from '../core-engine/string-util.mjs';
import { appKeyOf, supportedApps } from './app-catalog.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const CARD_TYPE_FILE = join(HERE, '..', '..', 'noti-app-cardtype.jsonc');

export const CARD_TYPES = [
  { value: 'credit', label: 'credit (tín dụng)' },
  { value: 'debit', label: 'debit (ghi nợ)' },
];
const VALID = new Set(CARD_TYPES.map((c) => c.value));

const HEADER = `// noti-app-cardtype.jsonc — LOẠI THẺ (credit/debit) THEO ỨNG DỤNG, tuỳ chọn lọc bằng regex.
//
// Mỗi dòng là MỘT RULE, xét từ trên xuống — rule ĐẦU TIÊN khớp là rule thắng:
//   app_key        — mã app (techcombank · mb · bidv …); RỖNG = áp cho MỌI app (rule global).
//   match          — regex JavaScript so với NỘI DUNG thông báo (rỗng = không lọc theo nội dung).
//   account_match  — regex JavaScript so với SỐ TÀI KHOẢN/thẻ (rỗng = không lọc theo tài khoản).
//   card_type      — "credit" hoặc "debit"
//
// Rule khớp khi MỌI trường regex nó khai đều khớp. Regex hỏng bị bỏ qua khi đọc (xem cardTypeError);
// popup/saveAppCardTypes từ chối ghi danh sách có regex hỏng. Sửa tay file này, hoặc popup
// "Loại thẻ theo app" trên page /noti.
`;

let _cache = null;
let _cacheKey = null;

function _keyNow() {
  try {
    const st = statSync(CARD_TYPE_FILE);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return null;
  }
}

function _load() {
  let text = '';
  try {
    text = readFileSync(CARD_TYPE_FILE, 'utf8');
  } catch {
    return { rules: [], error: null };
  }
  let raw;
  try {
    const parsed = JSON.parse(stripJsonc(text));
    raw = Array.isArray(parsed) ? parsed : parsed.app_card_type;
  } catch (e) {
    return { rules: [], error: `noti-app-cardtype.jsonc hỏng JSON: ${e.message}` };
  }
  if (!Array.isArray(raw)) return { rules: [], error: 'noti-app-cardtype.jsonc thiếu mảng "app_card_type"' };

  const rules = [];
  const bad = [];
  for (const [i, row] of raw.entries()) {
    const app_key = appKeyOf(row?.app_key ?? '');
    const card_type = String(row?.card_type ?? '').trim().toLowerCase();

    const match = String(row?.match ?? '').trim();
    const account_match = String(row?.account_match ?? '').trim();

    const rawApp = String(row?.app_key ?? '').trim();
    if (rawApp && !app_key) { bad.push(`dòng ${i + 1}: app_key "${rawApp}" không có trong danh mục`); continue; }
    if (!VALID.has(card_type)) { bad.push(`dòng ${i + 1}: card_type "${card_type}" phải là credit|debit`); continue; }
    let re = null;
    let accRe = null;

    const reSrc = match ? normText(match) : '';
    const accSrc = account_match ? normText(account_match) : '';
    try {
      if (match) re = new RegExp(reSrc, 'i');
    } catch (e) {

      bad.push(`dòng ${i + 1} ("${match}"): regex nội dung hỏng — ${e.message}`);
      continue;
    }
    try {
      if (account_match) accRe = new RegExp(accSrc, 'i');
    } catch (e) {
      bad.push(`dòng ${i + 1} ("${account_match}"): regex tài khoản hỏng — ${e.message}`);
      continue;
    }
    rules.push({ re, accRe, app_key, card_type, match, account_match });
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

export function contentOfRecord(record) {
  const r = record || {};
  const desc = String(r.description ?? '').trim();
  const body = String(r.notificationBody ?? '').trim();
  if (!desc) return body;
  if (!body) return desc;
  return `${desc}\n${body}`;
}

export function cardTypeOfApp(appKey, content = '', account = '') {
  const k = appKeyOf(appKey) || String(appKey ?? '').trim().toLowerCase();

  const text = normText(content);
  const acc = normText(account);
  for (const { re, accRe, app_key, card_type } of snapshot().rules) {

    if (app_key && app_key !== k) continue;
    if (re) { re.lastIndex = 0; if (!re.test(text)) continue; }
    if (accRe) { accRe.lastIndex = 0; if (!accRe.test(acc)) continue; }
    return card_type;
  }
  return '';
}

export function listAppCardTypes() {
  return snapshot().rules.map(({ app_key, match, account_match, card_type }) => ({ app_key, match, account_match, card_type }));
}

export function cardTypeError() {
  return snapshot().error || '';
}

export function readAppCardTypes() {
  const rules = snapshot().rules;

  const byApp = {};
  for (const r of rules) if (r.app_key && !r.match && !(r.app_key in byApp)) byApp[r.app_key] = r.card_type;
  return {
    apps: supportedApps().map((a) => ({ key: a.key, label: a.label, card_type: byApp[a.key] ?? '' })),
    rules: rules.map(({ app_key, match, account_match, card_type }) => ({ app_key, match, account_match, card_type })),
    cardTypes: CARD_TYPES.map((c) => ({ ...c })),
    error: snapshot().error,
  };
}

export function saveAppCardTypes(list) {
  const rows = Array.isArray(list) ? list : [];
  const clean = [];
  const bad = [];
  rows.forEach((row, i) => {
    const rawApp = String(row?.app_key ?? '').trim();
    const app_key = appKeyOf(rawApp);
    const card_type = String(row?.card_type ?? '').trim().toLowerCase();
    const match = String(row?.match ?? '').trim();
    const account_match = String(row?.account_match ?? '').trim();
    if (rawApp && !app_key) { bad.push(`dòng ${i + 1}: app_key không có trong danh mục`); return; }
    if (!card_type) return;
    if (!VALID.has(card_type)) { bad.push(`dòng ${i + 1}: card_type "${card_type}" phải là credit|debit`); return; }
    try { if (match) new RegExp(normText(match), 'i'); } catch (e) { bad.push(`dòng ${i + 1}: regex nội dung hỏng — ${e.message}`); return; }
    try { if (account_match) new RegExp(normText(account_match), 'i'); } catch (e) { bad.push(`dòng ${i + 1}: regex tài khoản hỏng — ${e.message}`); return; }
    clean.push({ app_key, match, account_match, card_type });
  });
  if (bad.length) {
    const err = new Error(bad.join('; '));
    err.code = 'VALIDATION';
    throw err;
  }
  const body = `${HEADER}${JSON.stringify({ app_card_type: clean }, null, 2)}\n`;
  writeFileSync(`${CARD_TYPE_FILE}.tmp`, body, 'utf8');
  renameSync(`${CARD_TYPE_FILE}.tmp`, CARD_TYPE_FILE);
  resetAppCardTypeCache();
  return readAppCardTypes();
}

export function resetAppCardTypeCache() {
  _cache = null;
  _cacheKey = null;
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  const before = readFileSync(CARD_TYPE_FILE, 'utf8');
  try {

    writeFileSync(CARD_TYPE_FILE, JSON.stringify({
      app_card_type: [
        { app_key: 'BIDV', card_type: 'CREDIT' },
        { app_key: 'zzz-not-an-app', card_type: 'debit' },
        { app_key: 'mb', card_type: 'nonsense' },
      ],
    }));
    resetAppCardTypeCache();
    ok(cardTypeOfApp('bidv') === 'credit', `app→cardType (got ${cardTypeOfApp('bidv')})`);
    ok(cardTypeOfApp('mb') === '', 'card_type lạ → bỏ dòng');
    ok(cardTypeError() !== '', `có cảnh báo cấu hình (got ${JSON.stringify(cardTypeError())})`);

    let rejected = '';
    try {
      saveAppCardTypes([{ app_key: 'bidv', card_type: 'credit' }, { app_key: 'nope', card_type: 'debit' }]);
    } catch (e) { rejected = e.code || 'err'; }
    ok(rejected === 'VALIDATION', `saveAppCardTypes từ chối app lạ (got ${rejected})`);
    ok(cardTypeOfApp('bidv') === 'credit', 'file không bị ghi khi lưu hỏng (vẫn là bản cũ)');

    const out = saveAppCardTypes([
      { app_key: 'bidv', card_type: 'credit' },
      { app_key: 'mb', card_type: '' },
    ]);
    ok(out.apps.find((a) => a.key === 'bidv').card_type === 'credit', 'lưu được bidv');
    ok(out.apps.find((a) => a.key === 'mb').card_type === '', 'dòng rỗng = bỏ chọn mb');
    ok(/^\/\/ noti-app-cardtype\.jsonc/.test(readFileSync(CARD_TYPE_FILE, 'utf8')), 'giữ header');

    saveAppCardTypes([{ app_key: '', match: 'Hạn mức|SD THE|_CREDIT', card_type: 'credit' }]);
    ok(cardTypeOfApp('mb', 'SD THE hạn mức', '') === 'credit', 'rule global áp mọi app');
    ok(cardTypeOfApp('any-app-chua-co-parser', 'SD THE', '') === 'credit', 'rule global áp cả app chưa nhận ra');

    const unparsedRec = { description: '', notificationBody: 'MB JCB: SD THE [x]|Hạn mức còn lại: 26,952,000 VND' };
    ok(/Hạn mức/.test(contentOfRecord(unparsedRec)) && cardTypeOfApp('mb', contentOfRecord(unparsedRec), '') === 'credit',
      'thông báo CHƯA parse vẫn khớp rule global');
    ok(cardTypeOfApp('mb', 'chuyen tien thuong', '') === '', 'global không khớp → rỗng');

    ok(cardTypeOfApp('mb', 'HẠN MỨC CÒN LẠI: 1 VND', '') === 'credit', 'nội dung HOA + có dấu vẫn khớp');
    saveAppCardTypes([{ app_key: '', match: 'Hạn mức', card_type: 'credit' }]);
    ok(cardTypeOfApp('mb', 'han muc con lai', '') === 'credit', 'regex GÕ CÓ DẤU khớp nội dung BỎ DẤU');
    ok(cardTypeOfApp('mb', 'HAN MUC', '') === 'credit', 'không phân biệt hoa/thường sau chuẩn hoá');

    saveAppCardTypes([
      { app_key: 'techcombank', match: 'GD THE', card_type: 'credit' },
      { app_key: 'techcombank', match: '', card_type: 'debit' },
    ]);
    const POS = 'GD THE QUA POS SO THE 489044...6677 NGAY 02/12/2026 TAI CIRCLE KHN2157 HA NOI VN';
    ok(cardTypeOfApp('techcombank', POS) === 'credit', `regex khớp → credit (got ${cardTypeOfApp('techcombank', POS)})`);
    ok(cardTypeOfApp('techcombank', 'LAM PHUONG DUY chuyen') === 'debit', 'regex không khớp → rơi xuống rule cả-app');
    ok(cardTypeOfApp('techcombank', 'gd the qua pos') === 'credit', 'regex không phân biệt hoa/thường');

    saveAppCardTypes([
      { app_key: 'techcombank', match: '', card_type: 'debit' },
      { app_key: 'techcombank', match: 'GD THE', card_type: 'credit' },
    ]);
    ok(cardTypeOfApp('techcombank', POS) === 'debit', 'thứ tự quyết định: rule trên thắng');

    ok(cardTypeOfApp('techcombank') === 'debit', 'thiếu content → chỉ rule cả-app');

    writeFileSync(CARD_TYPE_FILE, JSON.stringify({
      app_card_type: [
        { app_key: 'tcb', match: '(', card_type: 'credit' },
        { app_key: 'tcb', match: '', card_type: 'debit' },
      ],
    }));
    resetAppCardTypeCache();
    ok(cardTypeOfApp('techcombank', POS) === 'debit', 'regex hỏng bị bỏ, rule sau vẫn chạy');
    ok(cardTypeError() !== '', 'regex hỏng có cảnh báo');
    let badRe = '';
    try { saveAppCardTypes([{ app_key: 'tcb', match: '(', card_type: 'credit' }]); } catch (e) { badRe = e.code || 'err'; }
    ok(badRe === 'VALIDATION', `saveAppCardTypes từ chối regex hỏng (got ${badRe})`);

    saveAppCardTypes([
      { app_key: 'bidv', account_match: '^3565', card_type: 'credit' },
      { app_key: 'bidv', account_match: '^1260', card_type: 'debit' },
      { app_key: 'bidv', match: '', card_type: '' },
    ]);
    ok(cardTypeOfApp('bidv', '', '3565xx0675') === 'credit', `tài khoản 3565 → credit (got ${cardTypeOfApp('bidv', '', '3565xx0675')})`);
    ok(cardTypeOfApp('bidv', '', '1260932233') === 'debit', 'tài khoản 1260 → debit');
    ok(cardTypeOfApp('bidv', '', '999') === '', 'không khớp tài khoản nào → rỗng (không rule cả-app)');

    saveAppCardTypes([
      { app_key: 'bidv', match: 'thanh toan', account_match: '^3565', card_type: 'credit' },
    ]);
    ok(cardTypeOfApp('bidv', 'thanh toan the', '3565xx0675') === 'credit', 'khớp cả nội dung lẫn tài khoản');
    ok(cardTypeOfApp('bidv', 'chuyen khoan', '3565xx0675') === '', 'tài khoản khớp nhưng nội dung không → rỗng');
    ok(cardTypeOfApp('bidv', 'thanh toan the', '1260') === '', 'nội dung khớp nhưng tài khoản không → rỗng');

    let badAcc = '';
    try { saveAppCardTypes([{ app_key: 'bidv', account_match: '(', card_type: 'credit' }]); } catch (e) { badAcc = e.code || 'err'; }
    ok(badAcc === 'VALIDATION', `saveAppCardTypes từ chối regex tài khoản hỏng (got ${badAcc})`);

    ok(contentOfRecord({ description: 'abc', notificationBody: 'xyz' }) === 'abc\nxyz', 'contentOfRecord nối description + body');
    ok(contentOfRecord({ description: '', notificationBody: 'xyz' }) === 'xyz', 'contentOfRecord thiếu description → body');
    ok(contentOfRecord({ description: 'abc', notificationBody: '' }) === 'abc', 'contentOfRecord thiếu body → description');

    writeFileSync(CARD_TYPE_FILE, JSON.stringify({ app_card_type: [{ app_key: 'tcb', card_type: 'debit' }] }));
    ok(cardTypeOfApp('techcombank') === 'debit', 'mtime: sửa tay → đọc lại ngay');

    const read = readAppCardTypes();
    ok(read.apps.length === supportedApps().length, 'readAppCardTypes bày đủ mọi app');
    ok(Array.isArray(read.rules), 'readAppCardTypes trả cả danh sách rule');
    ok(read.cardTypes.map((c) => c.value).join(',') === 'credit,debit', 'bày đủ credit|debit');
  } finally {
    writeFileSync(CARD_TYPE_FILE, before);
    resetAppCardTypeCache();
  }
  console.log('app-card-type selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
