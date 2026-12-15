import { useLayoutEffect, useState } from 'react';
import { API, LOGIN_PAGE } from '../../lib/config.js';
import { isLoading } from '../../shared/format.js';
import { Icon } from '../../shared/ui/Icon.jsx';

const INPUT =
  'w-full rounded-skin-pill border border-skin-faint bg-skin-bg py-[11px] pl-11' +
  ' text-[15px] text-skin-ink transition-colors placeholder:text-skin-faint' +
  ' focus:border-skin-accent';

const ICON_SLOT =
  'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex' +
  ' text-[15px] text-skin-faint [&_svg]:mr-0';

const LABEL = 'mb-1.5 mt-0 block text-[12.5px] font-semibold text-skin-muted';

const SIDE_CLASS =
  'relative hidden overflow-hidden p-10 text-white lg:sticky lg:top-0' +
  ' lg:flex lg:h-[calc(100dvh/var(--ui-z))] lg:w-[46%] lg:max-w-[560px] lg:flex-none' +
  ' lg:flex-col lg:justify-between xl:p-14';

const SIDE_STYLE = {
  background:
    'linear-gradient(160deg, var(--skin-accent-strong) 0%, var(--skin-brand-deep) 100%)',
};

const GRID_STYLE = {
  backgroundImage:
    'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),' +
    ' linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
  backgroundSize: '36px 36px',
};

const CHIP =
  'mt-px grid h-9 w-9 flex-none place-items-center rounded-skin bg-white/10' +
  ' text-white [&_svg]:mr-0 [&_svg]:text-[15px]';

const REVEAL_BTN =
  'absolute right-1.5 top-1/2 m-0 flex h-9 w-9 -translate-y-1/2 items-center' +
  ' justify-center rounded-skin-pill border-0 bg-transparent p-0 text-skin-faint' +
  ' transition-colors hover:bg-skin-fill hover:text-skin-ink [&_svg]:mr-0';

const STATUS =
  'mt-4 flex items-start gap-2 rounded-skin border px-3 py-2 text-left' + ' text-[13px] leading-snug';

const STATUS_GLYPH = 'mt-0.5 flex flex-none [&_svg]:mr-0 [&_svg]:text-[13px]';

const SUBMIT_BTN =
  'mt-6 flex w-full items-center justify-center gap-2 rounded-skin-pill' +
  ' border-0 bg-skin-accent px-4 py-3 text-[15px] font-semibold text-skin-on-strong' +
  ' shadow-[0_6px_18px_var(--skin-accent-ring)] transition' +
  ' hover:bg-skin-accent-strong disabled:cursor-wait disabled:opacity-70 [&_svg]:mr-0';

const HIGHLIGHTS = [
  {
    icon: 'bell',
    title: 'Nhận thông báo',
    desc: 'Dán thông báo biến động số dư từ ứng dụng ngân hàng.',
  },
  {
    icon: 'tags',
    title: 'Bóc tách tự động',
    desc: 'Nhận diện số tiền, tài khoản, loại thẻ và nội dung.',
  },
  {
    icon: 'chart-simple',
    title: 'Theo dõi chi tiêu',
    desc: 'Tổng hợp chi tiêu theo ngày, tháng và loại giao dịch.',
  },
];

function nextPath() {
  const raw = new URLSearchParams(window.location.search).get('next');
  return raw && raw.startsWith('/') ? raw : null;
}

function BrandMark() {
  return (
    <span className="grid h-11 w-11 flex-none place-items-center rounded-skin bg-white/15" aria-hidden="true">
      <Icon name="key" />
    </span>
  );
}

export function BrandPanel() {
  return (
    <aside className={SIDE_CLASS} style={SIDE_STYLE}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={GRID_STYLE} />
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/5 blur-3xl" />

      <div className="relative flex items-center gap-3 [&_svg]:mr-0 [&_svg]:text-[19px]">
        <BrandMark />
        <div>
          <p className="m-0 text-[19px] font-bold leading-tight">Noti</p>
          <p className="m-0 text-[12.5px] text-white/75">Thông báo biến động số dư &amp; chi tiêu</p>
        </div>
      </div>

      <div className="relative max-w-[420px]">
        <p
          className="m-0 mb-3 inline-flex items-center gap-1.5 rounded-skin-pill bg-white/10 px-3 py-1"
          style={{ fontSize: 11.5, letterSpacing: '0.04em', textTransform: 'uppercase' }}
        >
          <Icon name="bell" />
          Sổ noti
        </p>
        <p className="m-0 text-[30px] font-bold leading-[1.18] tracking-tight text-white xl:text-[34px]">
          Mọi biến động, một chỗ để nhìn.
        </p>
        <p className="m-0 mt-3 max-w-[380px] text-[14px] leading-relaxed text-white/80">
          Dán thông báo ngân hàng, bóc tách tự động và theo dõi chi tiêu trên cùng một sổ.
        </p>

        <ul className="m-0 mt-8 flex list-none flex-col gap-4 p-0 [@media(max-height:760px)]:hidden">
          {HIGHLIGHTS.map((item) => (
            <li key={item.icon} className="flex items-start gap-3">
              <span className={CHIP}>
                <Icon name={item.icon} />
              </span>
              <div className="min-w-0">
                <p className="m-0 text-[13.5px] font-semibold leading-snug">{item.title}</p>
                <p className="m-0 mt-0.5 text-[12.5px] leading-snug text-white/80">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative m-0 text-[11.5px] text-white/75">Dữ liệu lưu trữ trên máy chủ của bạn.</p>
    </aside>
  );
}

function Status({ message, messageType }) {
  const loading = isLoading(message);
  const tone =
    messageType === 'error'
      ? 'border-skin-bad-ring bg-skin-bad-bg text-skin-bad'
      : messageType === 'success'
        ? 'border-skin-ok-line bg-skin-accent-bg text-skin-accent'
        : 'border-skin-line bg-skin-fill text-skin-muted';
  const icon =
    messageType === 'error'
      ? 'circle-exclamation'
      : messageType === 'success'
        ? 'circle-check'
        : loading
          ? 'circle-notch'
          : 'circle-info';

  return (
    <p id="message" role="status" aria-live="polite" hidden={!message} className={`${STATUS} ${tone}`}>
      <span className={loading ? `${STATUS_GLYPH} animate-spin motion-reduce:animate-none` : STATUS_GLYPH}>
        <Icon name={icon} />
      </span>
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}

export function LoginForm({ busy = false, message = '', messageType = '', onSubmit }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form id="login-form" onSubmit={onSubmit}>
      <div className="mb-6">
        <h1 className="m-0 text-[24px] font-bold leading-tight tracking-tight text-skin-ink">Đăng nhập</h1>
        <p className="m-0 mt-1.5 text-[13.5px] leading-snug text-skin-muted">
          Nhập tài khoản để tiếp tục vào sổ noti.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="username" className={LABEL}>
            Tên đăng nhập
          </label>
          <div className="relative">
            <span className={ICON_SLOT}>
              <Icon name="user" />
            </span>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoFocus
              required
              className={INPUT}
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className={LABEL}>
            Mật khẩu
          </label>
          <div className="relative">
            <span className={ICON_SLOT}>
              <Icon name="key" />
            </span>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              className={`${INPUT} pr-12`}
            />
            <button
              type="button"
              className={REVEAL_BTN}
              title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
            >
              <Icon name={showPassword ? 'eye-slash' : 'eye'} />
            </button>
          </div>
        </div>
      </div>

      <button id="submit-button" type="submit" disabled={busy} className={SUBMIT_BTN}>
        {busy ? (
          <>
            <span className="animate-spin motion-reduce:animate-none">
              <Icon name="circle-notch" />
            </span>
            Đang đăng nhập…
          </>
        ) : (
          <>
            <Icon name="right-from-bracket" />
            Đăng nhập
          </>
        )}
      </button>

      <Status message={message} messageType={messageType} />
    </form>
  );
}

export function Login() {
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => {
    document.title = 'Đăng nhập — noti';
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get('username') || '').trim();
    const password = String(data.get('password') || '');

    setBusy(true);
    setMessage('Đang đăng nhập…');
    setMessageType('');

    try {
      const response = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || 'Đăng nhập thất bại');
        setMessageType('error');
        return;
      }

      setMessage(`Đăng nhập thành công: ${result.username}`);
      setMessageType('success');

      window.location.href = nextPath() || LOGIN_PAGE;
    } catch (error) {
      console.error(error);
      setMessage('Không kết nối được tới server');
      setMessageType('error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100dvh/var(--ui-z))] w-full bg-skin-app-bg lg:items-stretch">
      <BrandPanel />

      <div className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:py-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-skin-accent/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-skin-accent/5 blur-3xl" />
        </div>

        <section className="relative w-full max-w-[400px]">
          <div className="mb-7 flex items-center gap-3 [&_svg]:mr-0 [&_svg]:text-[18px] lg:hidden">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-skin bg-skin-accent text-skin-on-strong">
              <Icon name="key" />
            </span>
            <div className="min-w-0">
              <p className="m-0 text-[17px] font-bold leading-tight text-skin-ink">Noti</p>
              <p className="m-0 text-[12.5px] text-skin-muted">Thông báo biến động số dư &amp; chi tiêu</p>
            </div>
          </div>

          <div className="rounded-skin border border-skin-line bg-skin-bg p-6 shadow-skin-lift sm:p-8">
            <LoginForm busy={busy} message={message} messageType={messageType} onSubmit={onSubmit} />
          </div>

          <p className="m-0 mt-5 text-center text-[11.5px] text-skin-muted">
            Phiên đăng nhập giữ 24 giờ trên thiết bị này.
          </p>
        </section>
      </div>
    </main>
  );
}
