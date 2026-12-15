import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { APP_CONFIG } from '../scripts/api/app-config.mjs';

function appConfigPlugin() {
  return {
    name: 'noti-app-config',
    transformIndexHtml(html) {
      const tag = `<script>window.APP_CONFIG = ${JSON.stringify(APP_CONFIG)};</script>`;
      return html.replace('</head>', `${tag}</head>`);
    },
  };
}

export default defineConfig({
  base: `${APP_CONFIG.basePath}/`,
  plugins: [react(), tailwindcss(), appConfigPlugin()],
  server: {
    port: 5778,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: ['.taild7aa24.ts.net'],
    fs: { allow: ['..'] },
    proxy: {
      [`${APP_CONFIG.basePath}/api`]: {
        target: `http://127.0.0.1:${APP_CONFIG.port}`,
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
