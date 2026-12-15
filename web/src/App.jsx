import { Noti } from './pages/noti/Noti.jsx';
import { Login } from './pages/login/Login.jsx';
import { CFG } from './lib/config.js';
import { pathKey, usePath } from './lib/router.js';
import { NotiDetail } from './pages/noti/noti-detail-page.jsx';

const ROUTES = {
  '/': CFG.authenticated === false ? Login : Noti,
  [pathKey(CFG.NotiPath)]: Noti,
};

export default function App() {
  const path = usePath();

  const notiPrefix = `${pathKey(CFG.NotiPath)}/`;
  const onNotiDetail = notiPrefix.length > 1 && path.startsWith(notiPrefix);
  if (onNotiDetail) {
    const rawId = path.slice(notiPrefix.length);
    return <NotiDetail id={decodeURIComponent(rawId)} />;
  }
  const Page = ROUTES[path];

  if (!Page) {
    return (
      <main className="page items-start">
        <section className="login-card max-w-none">
          <p id="message" className="error">
            Chưa có page React cho đường {path}
          </p>
          <p>
            <a href="./">Về trang chủ</a>
          </p>
        </section>
      </main>
    );
  }

  return <Page />;
}
