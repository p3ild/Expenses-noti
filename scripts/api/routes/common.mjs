import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const CORE_DIR = path.resolve(__dirname, '../../core-engine');

export const WEB_DIST = path.resolve(__dirname, '../../../web/dist');

export function errBody(err) {
  return { error: err?.message || String(err) };
}

export function authCredentials() {
  return {
    username: process.env.LOGIN_USERNAME || '',
    password: process.env.LOGIN_PASSWORD || '',
  };
}

export function loginAccounts({ env = authCredentials() } = {}) {
  const list = [];
  if (env.username && env.password) list.push({ ...env, source: '.env.development' });
  return list;
}

function basicAuthIdentity(req) {
  const h = req.headers?.authorization || '';
  const m = /^Basic\s+(.+)$/i.exec(h);
  if (!m) return null;
  let decoded;
  try {
    decoded = Buffer.from(m[1], 'base64').toString('utf8');
  } catch {
    return null;
  }
  const i = decoded.indexOf(':');
  if (i < 0) return null;
  const user = decoded.slice(0, i);
  const pass = decoded.slice(i + 1);
  const match = loginAccounts().find((a) => a.username === user && a.password === pass);
  return match ? user : null;
}

const DISABLED_USER = 'auth-disabled';

export function authDisabledFrom({ envValue = '', nodeEnv = '' } = {}) {
  if (String(nodeEnv).trim().toLowerCase() === 'production') return false;
  return ['1', 'true', 'yes'].includes(String(envValue).trim().toLowerCase());
}

export function authDisabled() {
  return authDisabledFrom({
    envValue: process.env.AUTH_DISABLED,
    nodeEnv: process.env.NODE_ENV,
  });
}

export const DISABLED_USERNAME = DISABLED_USER;

export function requireAuthFactory(APP_CONFIG) {
  return function requireAuth(req, res, next) {
    if (authDisabled()) {
      if (req.session) {
        req.session.authenticated = true;
        req.session.username = req.session.username || DISABLED_USER;
      }
      return next();
    }
    if (req.session?.authenticated === true) {
      return next();
    }

    if (req.session) {
      const user = basicAuthIdentity(req);
      if (user) {
        req.session.authenticated = true;
        req.session.username = user;
        return next();
      }
    }

    const wantsHtml = String(req.headers.accept || '').includes('text/html');

    if (wantsHtml) {
      const nextUrl = encodeURIComponent(req.originalUrl);
      return res.redirect(`${APP_CONFIG.LoginPath}?next=${nextUrl}`);
    }

    return res.status(401).json({
      ok: false,
      error: 'Unauthorized',
    });
  };
}

export function reactIndex() {
  const index = path.join(WEB_DIST, 'index.html');
  return fs.existsSync(index) ? index : null;
}

function noBuild(res) {
  return res.status(500).type('html').send(
    '<!doctype html><meta charset="utf-8"><h1>Chưa build giao diện</h1>'
    + '<p>Chạy <code>npm --prefix web run build</code> rồi mở lại.</p>',
  );
}

export function sendReactPage(res) {
  const built = reactIndex();
  if (!built) return noBuild(res);
  return res.type('html').send(fs.readFileSync(built, 'utf8'));
}

export function sendLandingPage(res, { authIsDisabled, session }) {
  const built = reactIndex();
  if (!built) return noBuild(res);
  const authenticated = authIsDisabled || session?.authenticated === true;
  const html = fs.readFileSync(built, 'utf8').replace(
    '</head>',
    `<script>Object.assign(window.APP_CONFIG||(window.APP_CONFIG={}),{authenticated:${authenticated}})</script></head>`,
  );
  return res.type('html').send(html);
}
