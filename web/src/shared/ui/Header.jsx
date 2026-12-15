import { Slider } from 'antd';
import { pathKey } from '../../lib/router.js';
import { CFG } from '../../lib/config.js';
import { ICON } from '../actions.js';
import { openPopup } from '../popup.js';
import { applyZoom, readZoom, saveZoom, stepZoom, ZOOM_MAX, ZOOM_MIN, ZOOM_STEPS } from '../../lib/zoom.js';
import { setTheme, useTheme } from '../../lib/theme.js';
import { ACTIONS, ACTION_BTN, POP_BTN } from './classes.js';
import { Icon } from './Icon.jsx';
import { PageNav } from './PageNav.jsx';

const pct = (scale) => `${Math.round(scale * 100)}%`;

const STEP_BTN = `${POP_BTN} cc-zoom-btn flex-1 mt-0 justify-center`;
const NOTE = 'm-0 mt-2.5 text-skin-muted text-[11.5px]';

const BACK_BTN =
  'h-[42px] w-[42px] flex-none grid place-items-center rounded-skin' +
  ' border border-skin-line bg-skin-bg text-skin-muted no-underline [&_svg]:mr-0' +
  ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink';

const THEME_BTN =
  'm-0 flex h-[38px] w-[38px] flex-none items-center justify-center p-0' +
  ' rounded-skin border border-skin-line bg-skin-bg text-skin-muted [&_svg]:mr-0' +
  ' hover:bg-skin-fill-hover hover:text-skin-ink';

function ZoomBody({ scale, onPick }) {
  return (
    <div className="px-4 pt-2.5 pb-3">
      <Slider
        min={0}
        max={ZOOM_STEPS.length - 1}
        step={1}
        value={Math.max(0, ZOOM_STEPS.indexOf(scale))}
        onChange={(i) => onPick(ZOOM_STEPS[i])}
        aria-label="Cỡ chữ"

        styles={{
          track: { background: 'var(--skin-accent)' },
          handle: { borderColor: 'var(--skin-accent)' },
        }}
      />
      <div className="flex gap-2 mt-1">
        <button
          type="button"
          className={STEP_BTN}
          disabled={scale <= ZOOM_MIN || undefined}
          aria-label="Nhỏ hơn"
          onClick={() => onPick(stepZoom(scale, -1))}
        >
          <Icon name="minus" />
        </button>
        <button
          type="button"
          className={STEP_BTN}
          disabled={scale >= ZOOM_MAX || undefined}
          aria-label="To hơn"
          onClick={() => onPick(stepZoom(scale, 1))}
        >
          <Icon name="plus" />
        </button>
      </div>
      <p className={NOTE}>
        Trang đổi ngay khi kéo/bấm — đó là bản xem trước. Áp dụng để nhớ cho lần mở sau; Huỷ thì trả về cỡ
        đang dùng.
      </p>
      {}
      {CFG.NotiPath ? (
        <p className={NOTE}>
          <a href={CFG.NotiPath}>
            <Icon name="bell" /> Thông báo
          </a>
        </p>
      ) : null}
    </div>
  );
}

function openSettings() {
  const before = readZoom();
  let scale = before;
  let api = null;

  const pick = (next) => {
    scale = applyZoom(next);
    api?.setHero({ eyebrow: 'Cài đặt', hero: pct(scale) });
    api?.setBody(<ZoomBody scale={scale} onPick={pick} />);
  };
  openPopup({
    eyebrow: 'Cài đặt',
    hero: pct(scale),
    body: <ZoomBody scale={scale} onPick={pick} />,

    actions: [
      { label: 'Huỷ', value: 'cancel' },
      { label: 'Áp dụng', value: 'ok', icon: <Icon name={ICON.done} /> },
    ],

    lock: true,
    onMount(dialog, viewApi) {
      api = viewApi;
    },
    run: (chosen) => {
      if (chosen !== 'ok') return null;
      saveZoom(scale);
      return { ok: true, message: `Cỡ chữ: ${pct(scale)}` };
    },
  }).then((chosen) => {
    if (chosen !== 'ok') applyZoom(before);
  });
}

export function Header({ icon, title, sub = null, children = null }) {
  const onHome = pathKey() === '/';
  const mode = useTheme();
  const dark = mode === 'dark';
  return (
    <header
      className={
        'cc-header sticky top-0 z-[3] -mx-3 -mt-3 px-3 pt-3 pb-2 mb-2' +
        ' bg-skin-bg border-b border-skin-line rounded-t-[11px]' +
        ' flex flex-wrap items-center justify-between gap-2' +
        ' [&_.page-nav]:m-0' +
        ' [&_.page-pick-group]:flex-1 [&_.page-pick]:flex-1 [&_#page-nav-select]:w-full'
      }
    >
      <div className="flex flex-1 items-center gap-2.5 min-w-0 sm:flex-none">
        {}
        {onHome ? null : (
          <a className={BACK_BTN} href="./" title="Về trang chủ" aria-label="Về trang chủ">
            <Icon name={ICON.back} />
          </a>
        )}

        {}
        <a className="brand-mark no-underline" href="./" title="Về trang chủ" aria-label="Về trang chủ">
          <Icon name={icon} />
        </a>

        <div className="min-w-0">
          <h1>{title}</h1>
          {sub ? <p className="m-0 mt-0.5 text-skin-muted text-[13px]">{sub}</p> : null}
        </div>
      </div>

      {}
      <PageNav className="order-last basis-full" />

      <div className={ACTIONS}>
        {children}
        <button
          type="button"
          id="theme-toggle"
          className={THEME_BTN}
          title={dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
          aria-label={dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
          onClick={() => setTheme(dark ? 'light' : 'dark')}
        >
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
        <button
          type="button"
          id="settings-button"
          className={ACTION_BTN}
          title="Cài đặt"
          aria-label="Cài đặt"
          onClick={openSettings}
        >
          <Icon name={ICON.settings} />
        </button>
      </div>
    </header>
  );
}
