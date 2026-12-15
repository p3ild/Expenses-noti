import { readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { stripJsonc } from '../core-engine/jsonc.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SETTINGS_FILE = join(HERE, '..', '..', 'noti-settings.jsonc');

const HEADER = `// noti-settings.jsonc — CẤU HÌNH của mục thông báo, sửa được trên giao diện /noti.
//
//   public_base_url — gốc URL công khai để dựng link <gốc>/noti/<id> (response POST/PUT trả
//                     'url'). Để trống = lấy APP_PUBLIC_URL của .env.
`;

let _cache = null;
let _cacheKey = null;

function _keyNow() {
  try {
    const st = statSync(SETTINGS_FILE);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return null;
  }
}

export function cleanBaseUrl(v) {
  const raw = String(v ?? '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  return /^https?:\/\/[^\s]+$/i.test(raw) ? raw : '';
}

function _load() {
  let text = '';
  try {
    text = readFileSync(SETTINGS_FILE, 'utf8');
  } catch {
    return { public_base_url: '', error: null };
  }
  try {
    const parsed = JSON.parse(stripJsonc(text));
    const raw = String(parsed?.public_base_url ?? '').trim();
    const cleaned = cleanBaseUrl(raw);
    if (raw && !cleaned) {
      return { public_base_url: '', error: `public_base_url "${raw}" không phải URL http(s) — đang bỏ qua` };
    }
    return { public_base_url: cleaned, error: null };
  } catch (e) {
    return { public_base_url: '', error: `noti-settings.jsonc hỏng JSON: ${e.message}` };
  }
}

function snapshot() {
  const key = _keyNow();
  if (_cache === null || key !== _cacheKey) {
    _cache = _load();
    _cacheKey = key;
  }
  return _cache;
}

export function readSettings() {
  const s = snapshot();
  return { public_base_url: s.public_base_url, error: s.error };
}

export function settingsError() {
  return snapshot().error || '';
}

export function saveSettings(patch = {}) {
  if (patch.public_base_url !== undefined) {
    const raw = String(patch.public_base_url ?? '').trim();
    if (raw && !cleanBaseUrl(raw)) {
      const err = new Error(`public_base_url "${raw}" không phải URL http(s) (vd https://dev.tkyt.vn)`);
      err.code = 'VALIDATION';
      throw err;
    }
  }
  const next = { public_base_url: snapshot().public_base_url };
  if (patch.public_base_url !== undefined) next.public_base_url = cleanBaseUrl(patch.public_base_url);
  const body = `${HEADER}${JSON.stringify(next, null, 2)}\n`;
  writeFileSync(`${SETTINGS_FILE}.tmp`, body, 'utf8');
  renameSync(`${SETTINGS_FILE}.tmp`, SETTINGS_FILE);
  resetSettingsCache();
  return readSettings();
}

export function resetSettingsCache() {
  _cache = null;
  _cacheKey = null;
}

export function publicBaseUrl(fallback = '') {
  return snapshot().public_base_url || cleanBaseUrl(fallback);
}

export function notiUrl(id, { basePath = '', fallbackBase = '' } = {}) {
  const path = `${basePath}/noti/${encodeURIComponent(String(id ?? '').trim())}`;
  const base = publicBaseUrl(fallbackBase);
  return `${base}${path}`;
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  const before = readFileSync(SETTINGS_FILE, 'utf8');
  try {
    ok(cleanBaseUrl('https://dev.tkyt.vn/') === 'https://dev.tkyt.vn', 'bỏ / cuối');
    ok(cleanBaseUrl('') === '' && cleanBaseUrl('dev.tkyt.vn') === '', 'rỗng / thiếu scheme → rỗng');
    ok(cleanBaseUrl('https://a.b') === 'https://a.b' && cleanBaseUrl('http://1.2.3.4') === 'http://1.2.3.4', 'http(s)');

    writeFileSync(SETTINGS_FILE, JSON.stringify({ public_base_url: 'https://dev.tkyt.vn/' }));
    resetSettingsCache();
    ok(readSettings().public_base_url === 'https://dev.tkyt.vn', 'đọc + chuẩn hoá');
    ok(publicBaseUrl('http://env.example') === 'https://dev.tkyt.vn', 'cấu hình UI thắng .env');
    ok(notiUrl('abc', { basePath: '/cc' }) === 'https://dev.tkyt.vn/cc/noti/abc', 'link đủ');
    ok(notiUrl('a b', { basePath: '/cc' }) === 'https://dev.tkyt.vn/cc/noti/a%20b', 'id được encode');

    let rejected = '';
    try { saveSettings({ public_base_url: 'nope' }); } catch (e) { rejected = e.code || 'err'; }
    ok(rejected === 'VALIDATION', `lưu từ chối URL rác (got ${rejected})`);
    ok(readSettings().public_base_url === 'https://dev.tkyt.vn', 'file không bị ghi khi lỗi');

    saveSettings({ public_base_url: 'http://103.124.60.92' });
    ok(publicBaseUrl('https://env') === 'http://103.124.60.92', 'lưu rồi đọc lại');

    saveSettings({ public_base_url: '' });
    ok(readSettings().public_base_url === '', 'bỏ cấu hình');
    ok(publicBaseUrl('https://env.example') === 'https://env.example', 'rỗng → dùng .env');
    ok(notiUrl('x', { basePath: '/cc' }) === '/cc/noti/x', 'không gốc → đường tương đối');

    writeFileSync(SETTINGS_FILE, JSON.stringify({ public_base_url: 'https://mtime.example' }));
    ok(publicBaseUrl() === 'https://mtime.example', 'mtime: sửa tay → đọc lại ngay');
    writeFileSync(SETTINGS_FILE, JSON.stringify({ public_base_url: 'not-a-url' }));
    resetSettingsCache();
    ok(publicBaseUrl('https://fb') === 'https://fb' && settingsError() !== '', 'URL hỏng → bỏ qua + cảnh báo');
  } finally {
    writeFileSync(SETTINGS_FILE, before);
    resetSettingsCache();
  }
  console.log('settings selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
