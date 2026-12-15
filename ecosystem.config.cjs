module.exports = {
  apps: [
    {
      name: 'noti',
      cwd: __dirname,
      script: 'scripts/api/server.mjs',
      instances: 1,
      autorestart: true,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
