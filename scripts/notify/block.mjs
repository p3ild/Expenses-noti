import { readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { stripJsonc } from '../core-engine/jsonc.mjs';
import { appKeyOf, supportedApps } from './app-catalog.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const BLOCK_FILE = join(HERE, '..', '..', 'noti-block.jsonc');

const HEADER = `// noti-block.jsonc — CHẶN thông báo KHÔNG PHẢI biến động số dư của bạn.
//
// Khớp → KHÔNG ghi vào noti_tcb (trả saved:false/skipped:true); "?force=1" bỏ qua cổng này.
//
//   app_key — mã app (techcombank · mb · bidv · sacombank …), RỖNG = mọi app
//   match   — regex JavaScript so với TOÀN BỘ body gốc, không phân biệt hoa/thường
//
// Rule ĐẦU TIÊN khớp là rule thắng. Sửa tay file này, hoặc popup "Chặn quảng cáo" trên /noti.
`;

let _cache = null;
let _cacheKey = null;

function _keyNow() {
  try {
    const st = statSync(BLOCK_FILE);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return null;
  }
}

function _load() {
  let text = '';
  try {
    text = readFileSync(BLOCK_FILE, 'utf8');
  } catch {
    return { rules: [], error: null };
  }
  let raw;
  try {
    const parsed = JSON.parse(stripJsonc(text));
    raw = Array.isArray(parsed) ? parsed : parsed.block;
  } catch (e) {
    return { rules: [], error: `noti-block.jsonc hỏng JSON: ${e.message}` };
  }
  if (!Array.isArray(raw)) return { rules: [], error: 'noti-block.jsonc thiếu mảng "block"' };

  const rules = [];
  const bad = [];
  for (const [i, row] of raw.entries()) {
    const match = String(row?.match ?? '').trim();

    const rawApp = String(row?.app_key ?? '').trim();
    const app_key = rawApp ? appKeyOf(rawApp) : '';
    if (rawApp && !app_key) { bad.push(`dòng ${i + 1}: app_key "${rawApp}" không có trong danh mục`); continue; }
    if (!match) { bad.push(`dòng ${i + 1}: thiếu match (regex)`); continue; }
    try {
      rules.push({ re: new RegExp(match, 'i'), app_key, match });
    } catch (e) {
      bad.push(`dòng ${i + 1} ("${match}"): regex hỏng — ${e.message}`);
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

export function blockOf(appKey, body) {
  const k = appKeyOf(appKey) || String(appKey ?? '').trim().toLowerCase();
  const text = String(body ?? '');
  for (const { re, app_key, match } of snapshot().rules) {
    if (app_key && app_key !== k) continue;
    re.lastIndex = 0;
    if (re.test(text)) return { blocked: true, rule: match };
  }
  return { blocked: false, rule: null };
}

export function blockError() {
  return snapshot().error || '';
}

export function listBlockRules() {
  return snapshot().rules.map(({ app_key, match }) => ({ app_key, match }));
}

export function readBlockRules() {
  return {
    rules: listBlockRules(),
    apps: supportedApps().map((a) => ({ key: a.key, label: a.label })),
    error: snapshot().error,
  };
}

export function saveBlockRules(list) {
  const rows = Array.isArray(list) ? list : [];
  const clean = [];
  const bad = [];
  rows.forEach((row, i) => {
    const match = String(row?.match ?? '').trim();
    const rawApp = String(row?.app_key ?? '').trim();
    if (!match && !rawApp) return;
    const app_key = rawApp ? appKeyOf(rawApp) : '';
    if (rawApp && !app_key) { bad.push(`dòng ${i + 1}: app_key không có trong danh mục`); return; }
    if (!match) { bad.push(`dòng ${i + 1}: thiếu regex`); return; }
    try { new RegExp(match, 'i'); } catch (e) { bad.push(`dòng ${i + 1}: regex hỏng — ${e.message}`); return; }
    clean.push({ app_key, match });
  });
  if (bad.length) {
    const err = new Error(bad.join('; '));
    err.code = 'VALIDATION';
    throw err;
  }
  const body = `${HEADER}${JSON.stringify({ block: clean }, null, 2)}\n`;
  writeFileSync(`${BLOCK_FILE}.tmp`, body, 'utf8');
  renameSync(`${BLOCK_FILE}.tmp`, BLOCK_FILE);
  resetBlockCache();
  return readBlockRules();
}

export function resetBlockCache() {
  _cache = null;
  _cacheKey = null;
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  const before = readFileSync(BLOCK_FILE, 'utf8');
  try {
    writeFileSync(BLOCK_FILE, JSON.stringify({
      block: [
        { app_key: 'techcombank', match: 'Kèo hời' },
        { app_key: '', match: 'TỶ GIÁ NGOẠI TỆ' },
        { app_key: 'zzz', match: 'x' },
        { app_key: '', match: '(' },
      ],
    }));
    resetBlockCache();
    ok(blockOf('techcombank', 'KÈO HỜI hội viên').blocked === true, 'khớp app + regex (hoa/thường)');
    ok(blockOf('mb', 'Kèo hời').blocked === false, 'rule theo app KHÔNG áp cho app khác');
    ok(blockOf('mb', 'THÔNG BÁO: TỶ GIÁ NGOẠI TỆ').blocked === true, 'rule mọi-app khớp mọi app');
    ok(blockOf('', 'tỷ giá ngoại tệ').blocked === true, 'rule mọi-app khớp cả app chưa biết');
    ok(blockOf('techcombank', 'chuyen tien binh thuong').blocked === false, 'không khớp → không chặn');
    ok(blockError() !== '', `app lạ / regex hỏng có cảnh báo (got ${JSON.stringify(blockError())})`);

    let rejected = '';
    try { saveBlockRules([{ app_key: 'zzz', match: 'x' }]); } catch (e) { rejected = e.code || 'err'; }
    ok(rejected === 'VALIDATION', `lưu từ chối app lạ (got ${rejected})`);

    const out = saveBlockRules([{ app_key: 'sacombank', match: 'TỶ GIÁ' }, { app_key: '', match: 'ƯU ĐÃI' }]);
    ok(out.rules.length === 2, 'lưu 2 rule');
    ok(blockOf('sacombank', 'TỶ GIÁ hôm nay').blocked, 'đọc lại sau khi ghi');
    ok(/^\/\/ noti-block\.jsonc/.test(readFileSync(BLOCK_FILE, 'utf8')), 'giữ header');

    writeFileSync(BLOCK_FILE, JSON.stringify({ block: [{ app_key: '', match: 'ABC' }] }));
    ok(blockOf('any', 'xx abc yy').blocked, 'mtime: sửa tay → đọc lại ngay');
  } finally {
    writeFileSync(BLOCK_FILE, before);
    resetBlockCache();
  }
  console.log('block selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
