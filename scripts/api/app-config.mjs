#!/usr/bin/env node

import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env.development', import.meta.url), quiet: true });

export const APP_CONFIG = (() => {
  const rawBasePath = String(process.env.APP_BASE_PATH || '').trim();

  const basePath =
    !rawBasePath || rawBasePath === '/'
      ? ''
      : `/${rawBasePath.replace(/^\/+|\/+$/g, '')}`;

  const port = Number(process.env.PORT || 5004);

  const publicUrl = String(process.env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');

  return {
    port,

    basePath,

    PublicUrl: publicUrl,

    LoginPath: `${basePath}/`,

    NotiPath: `${basePath}/noti`,

    Pages: [
      {
        label: '🔔 Thông báo',
        path: `${basePath}/noti`,
        subtitle: 'Thông báo biến động số dư',
        desc: 'Dán thông báo ngân hàng, bóc tách và theo dõi chi tiêu.',
      },
    ],

    LoginApi: `${basePath}/api/login`,
    LogoutApi: `${basePath}/api/logout`,
    MeApi: `${basePath}/api/me`,

    HealthPath: `${basePath}/health`,
    ApiPath: `${basePath}/api`,
  };
})();
