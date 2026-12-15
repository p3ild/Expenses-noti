import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DATA_SRC = path.join(ROOT, 'data', 'v2');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'noti-api-'));
for (const name of fs.readdirSync(DATA_SRC)) {
  fs.copyFileSync(path.join(DATA_SRC, name), path.join(tmp, name));
}

process.env.V2_TSV_DIR = tmp;
process.env.AUTH_DISABLED = 'false';
process.env.NODE_ENV = 'development';
process.env.LOGIN_USERNAME = 'tester';
process.env.LOGIN_PASSWORD = 'secret';
process.env.SESSION_SECRET = 'api-selftest-secret';
process.env.APP_BASE_PATH = '';
process.env.APP_PUBLIC_URL = '';
process.env.DATA_SOURCE = 'tsv';

const { createApp } = await import('./server.mjs');

const app = createApp();
const server = await new Promise((resolve) => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
let cookie = '';

async function request(pathname, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { response, json, text };
}

try {
  const health = await request('/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.json.ok, true);
  console.log('ok   health');

  const unauth = await request('/api/me');
  assert.equal(unauth.response.status, 401);
  console.log('ok   /api/me chặn khi chưa đăng nhập');

  const badLogin = await request('/api/login', {
    method: 'POST',
    body: { username: 'tester', password: 'wrong' },
  });
  assert.equal(badLogin.response.status, 401);
  console.log('ok   đăng nhập sai bị từ chối');

  const login = await request('/api/login', {
    method: 'POST',
    body: { username: 'tester', password: 'secret' },
  });
  assert.equal(login.response.status, 200);
  assert.equal(login.json.ok, true);
  const setCookie = login.response.headers.get('set-cookie') || '';
  cookie = setCookie.split(';')[0];
  assert.match(cookie, /^noti\.sid=/);
  console.log('ok   đăng nhập tạo session');

  const me = await request('/api/me');
  assert.equal(me.response.status, 200);
  assert.equal(me.json.authenticated, true);
  console.log('ok   /api/me sau đăng nhập');

  const initialList = await request('/api/notify');
  assert.equal(initialList.response.status, 200);
  const initialCount = initialList.json.count;
  assert.ok(Array.isArray(initialList.json.notifications));
  console.log('ok   danh sách thông báo');

  const refs = await request('/api/notify/refs');
  assert.equal(refs.response.status, 200);
  assert.ok(Array.isArray(refs.json.fields));
  assert.ok(refs.json.fields.some((f) => f.code === 'money_type'));
  console.log('ok   /api/notify/refs trả money_type');

  const parsed = await request('/api/notify/parse', {
    method: 'POST',
    body: { noti: 'TK: 5506061994\nSố tiền GD: -65.000 VND\nSố dư: 9.322.357 VND\nthanh toan the', app: 'Techcombank' },
  });
  assert.equal(parsed.response.status, 200);
  assert.equal(parsed.json.supported, true);
  assert.equal(parsed.json.fields.bank, 'TCB');
  assert.equal(parsed.json.fields.amount, '65.000');
  console.log('ok   parse TCB');

  const created = await request('/api/notify?force=1', {
    method: 'POST',
    body: {
      noti: 'TK: 5506061994\nSố tiền GD: -65.000 VND\nSố dư: 9.322.357 VND\nthanh toan the',
      app: 'Techcombank',
      device_detail: 'iPhone',
    },
  });
  assert.equal(created.response.status, 200);
  assert.equal(created.json.saved, true);
  assert.ok(created.json.id);
  console.log('ok   tạo thông báo');

  const fetched = await request(`/api/notify/${created.json.id}`);
  assert.equal(fetched.response.status, 200);
  assert.equal(fetched.json.id, created.json.id);
  assert.equal(fetched.json.amount, '65.000');
  console.log('ok   đọc một thông báo');

  const afterCreate = await request('/api/notify');
  assert.equal(afterCreate.json.count, initialCount + 1);
  console.log('ok   danh sách tăng sau khi tạo');

  const removed = await request(`/api/notify?id=${created.json.id}&confirm=1`, { method: 'DELETE' });
  assert.equal(removed.response.status, 200);
  assert.equal(removed.json.deleted, true);
  console.log('ok   xoá thông báo');

  const afterDelete = await request('/api/notify');
  assert.equal(afterDelete.json.count, initialCount);
  console.log('ok   danh sách trở về ban đầu');

  const missing = await request('/api/notify/khong-ton-tai');
  assert.equal(missing.response.status, 404);
  console.log('ok   404 thông báo không tồn tại');

  const logout = await request('/api/logout', { method: 'POST' });
  assert.equal(logout.response.status, 200);
  cookie = '';
  const afterLogout = await request('/api/me');
  assert.equal(afterLogout.response.status, 401);
  console.log('ok   đăng xuất');

  console.log('\napi selftest OK');
} finally {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmp, { recursive: true, force: true });
}
