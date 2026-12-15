import React from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, theme as antdTheme } from 'antd';
import viVN from 'antd/locale/vi_VN';

import '@ant-design/v5-patch-for-react-19';

import 'dayjs/locale/vi';
import dayjs from 'dayjs';
import App from './App.jsx';

import { applyZoom } from './lib/zoom.js';
import { initTheme, useTheme } from './lib/theme.js';
import './index.css';

dayjs.locale('vi');
applyZoom();
initTheme();

function Root() {
  const mode = useTheme();
  const dark = mode === 'dark';

  const theme = {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: dark ? '#3fb950' : '#067d22',
      colorError: dark ? '#ff7b72' : '#cf222e',
      colorText: dark ? '#e6edf3' : '#24292f',
      colorBorder: dark ? 'rgba(235, 241, 248, 0.12)' : 'rgba(0, 0, 0, 0.08)',
      fontFamily: 'inherit',
      fontSize: 14,
      controlHeight: 38,
      borderRadius: 999,
    },
    components: {
      DatePicker: { borderRadiusSM: 8, borderRadiusLG: 12 },
    },
  };

  return (
    <ConfigProvider locale={viVN} theme={theme}>
      <App />
    </ConfigProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
