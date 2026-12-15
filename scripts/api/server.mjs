#!/usr/bin/env node

import dotenv from 'dotenv';
import express from 'express';
import session from 'express-session';

import { APP_CONFIG } from './app-config.mjs';
import {
  authDisabled, loginAccounts, WEB_DIST, reactIndex, requireAuthFactory,
} from './routes/common.mjs';
import { registerAuthRoutes } from './routes/auth.mjs';
import { registerNotifyRoutes } from './routes/notify.mjs';
import { clearRefCache, mergeRefs, refCacheInfo } from '../notify/ref-cache.mjs';
import { listNotifications } from '../notify/store.mjs';
import { foldedVocab } from '../core-engine/string-util.mjs';

dotenv.config({ path: new URL('../../.env.development', import.meta.url), quiet: true });

const ASSIGN_FIELDS = [
  { code: 'subject', label: 'Đối tượng tiêu' },
  { code: 'card_holder', label: 'Chủ thẻ' },
  { code: 'card_product', label: 'Sản phẩm thẻ' },
  { code: 'note', label: 'Ghi chú' },
];

function notiRefs() {
  const rows = listNotifications();
  const fields = mergeRefs([], () => null);
  for (const field of ASSIGN_FIELDS) {
    const values = foldedVocab(rows.map((r) => r[field.code])).map((e) => e.value);
    if (values.length) fields.push({ code: field.code, label: field.label, values });
  }
  return fields;
}

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  app.use(
    session({
      name: 'noti.sid',
      secret: process.env.SESSION_SECRET || 'change-this-session-secret',
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000,
      },
    }),
  );

  app.use(APP_CONFIG.basePath || '/', express.static(WEB_DIST, { index: false, redirect: false }));

  const ctx = { APP_CONFIG };

  registerAuthRoutes(app, ctx);

  if (authDisabled()) {
    console.warn('⚠️  AUTH_DISABLED đang BẬT — mọi route /api KHÔNG cần đăng nhập. Chỉ dùng khi dev.');
  }

  const accounts = loginAccounts();
  console.log(
    accounts.length
      ? `[auth] login user=${accounts.map((a) => `${a.username} (${a.source})`).join(', ')}`
      : '[auth] ⚠️ chưa có credential — điền LOGIN_USERNAME / LOGIN_PASSWORD trong .env.development',
  );

  app.use(APP_CONFIG.ApiPath, requireAuthFactory(APP_CONFIG));

  app.get(`${APP_CONFIG.ApiPath}/notify/refs`, (req, res) => {
    try {
      const refresh = ['1', 'true', 'yes'].includes(
        String(req.query.refresh ?? '').trim().toLowerCase(),
      );
      if (refresh) clearRefCache();
      res.json({ books: [], fields: notiRefs(), cache: refCacheInfo() });
    } catch (e) {
      res.status(400).json({ error: e?.message || String(e) });
    }
  });

  registerNotifyRoutes(app, ctx);

  app.use((req, res) => {
    res.status(404).json({
      error: `Not found: ${req.method} ${req.path}`,
    });
  });

  return app;
}

export function startServer() {
  const app = createApp();
  const server = app.listen(APP_CONFIG.port, () => {
    console.log(`noti listening on http://127.0.0.1:${APP_CONFIG.port}${APP_CONFIG.basePath || ''}/`);
  });

  process.on('uncaughtException', (err) => {
    console.error('✗ uncaughtException:', err?.stack || err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('✗ unhandledRejection:', reason?.stack || reason);
    process.exit(1);
  });

  return server;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  startServer();
}
