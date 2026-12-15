import {
  authDisabled, DISABLED_USERNAME, loginAccounts, requireAuthFactory, sendLandingPage, sendReactPage,
} from './common.mjs';

export function registerAuthRoutes(app, { APP_CONFIG }) {
  if (APP_CONFIG.basePath) {
    app.get(APP_CONFIG.basePath, (req, res, next) => {
      if (req.path !== APP_CONFIG.basePath) return next();
      res.redirect(302, `${APP_CONFIG.basePath}/`);
    });
  }

  app.get(`${APP_CONFIG.HealthPath}`, (req, res) => {
    res.json({
      ok: true,
      uptime: process.uptime(),
      pid: process.pid,
    });
  });

  app.get(`${APP_CONFIG.LoginPath}`, (req, res) => {
    sendLandingPage(res, { authIsDisabled: authDisabled(), session: req.session });
  });

  app.get(
    `${APP_CONFIG.NotiPath}`,
    requireAuthFactory(APP_CONFIG),
    (req, res) => sendReactPage(res),
  );

  app.get(
    `${APP_CONFIG.NotiPath}/:id`,
    requireAuthFactory(APP_CONFIG),
    (req, res) => sendReactPage(res),
  );

  app.post(`${APP_CONFIG.LoginApi}`, (req, res) => {
    const username = String(req.body?.username || '');
    const password = String(req.body?.password || '');

    const accounts = loginAccounts();

    if (accounts.length === 0) {
      return res.status(500).json({
        ok: false,
        error: 'Chưa có tài khoản nào: điền LOGIN_USERNAME / LOGIN_PASSWORD trong .env.development',
      });
    }

    if (!accounts.some((a) => a.username === username && a.password === password)) {
      return res.status(401).json({
        ok: false,
        error: 'Sai username hoặc password',
      });
    }

    req.session.authenticated = true;
    req.session.username = username;

    return res.json({
      ok: true,
      username,
    });
  });

  app.post(`${APP_CONFIG.LogoutApi}`, (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          ok: false,
          error: 'Logout failed',
        });
      }

      res.clearCookie('noti.sid');

      return res.json({
        ok: true,
      });
    });
  });

  app.get(`${APP_CONFIG.MeApi}`, (req, res) => {
    if (authDisabled()) {
      return res.json({
        ok: true,
        authenticated: true,
        username: DISABLED_USERNAME,
      });
    }
    if (req.session?.authenticated !== true) {
      return res.status(401).json({
        ok: false,
        authenticated: false,
      });
    }

    return res.json({
      ok: true,
      authenticated: true,
      username: req.session.username,
    });
  });
}
