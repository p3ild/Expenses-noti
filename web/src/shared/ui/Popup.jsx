import { ICON } from '../actions.js';
import { COLORS } from '../icons.js';
import { Icon } from './Icon.jsx';
import {
  POP_BODY, POP_BTN, POP_EYEBROW, POP_FOOT, POP_FOOT_TOP, POP_HERO, POP_K, POP_RES, POP_RES_MARK,
  POP_RES_MSG, POP_ROW, POP_SEC, POP_SEC_TITLE, POP_V, POP_X, SUB_FOLD,
} from './classes.js';

export function PopupHero({ eyebrowIcon = null, eyebrow = '', hero = null }) {

  const x = <button type="button" className={POP_X} data-close="" aria-label="Đóng"><Icon name="xmark" /></button>;
  return (
    <div className={POP_HERO}>
      {x}
      {eyebrow ? <span className={POP_EYEBROW}>{eyebrowIcon}{eyebrow}</span> : null}
      {hero}
    </div>
  );
}

function FootButton({ action, running, locked }) {
  const cls = POP_BTN + (action.kind ? ` ${action.kind}` : '');

  if (action.href) {
    return (
      <a className={`${cls} inline-flex items-center gap-1.5 no-underline`} href={action.href}>
        {action.icon || null}{action.label}
      </a>
    );
  }
  const common = {
    type: 'button',
    className: cls,
    'data-value': action.value,
    'data-keep-open': action.keepOpen ? '' : undefined,
    disabled: (running || locked || action.disabled) || undefined,
  };

  if (running) return <button {...common}><Icon name={ICON.busy} />{running.label || 'Chờ chút…'}</button>;
  return <button {...common}>{action.icon || null}{action.label}</button>;
}

export function Popup({ eyebrowIcon = null, eyebrow = '', hero = null, body = null, actions = [], busy = null }) {
  const lines = (Array.isArray(actions[0]) ? actions : [actions]).filter((line) => line && line.length);
  const hasBody = Array.isArray(body) ? body.length > 0 : Boolean(body);
  return (
    <>
      <PopupHero eyebrowIcon={eyebrowIcon} eyebrow={eyebrow} hero={hero} />
      {hasBody ? <div className={`${POP_BODY}${SUB_FOLD}`}>{body}</div> : null}
      {lines.map((line, i) => (

        <div key={i} className={`${POP_FOOT}${lines.length > 1 && i === 0 ? ` ${POP_FOOT_TOP}` : ''}`}>
          {line.map((a) => (

            <FootButton key={a.value ?? a.href ?? i} action={a} running={busy && busy.value === a.value ? busy : null} locked={busy !== null} />
          ))}
        </div>
      ))}
    </>
  );
}

export function PopupRows({ pairs = [] }) {
  return pairs.map(([k, v, icon], i) => (
    <p key={i} className={POP_ROW}>
      <span className={POP_K}>{icon || null}{k}</span>
      <span className={POP_V}>{v || '—'}</span>
    </p>
  ));
}

export function PopupSection({ title, pairs = [], titleIcon = null }) {
  return (
    <section className={POP_SEC}>
      <h5 className={POP_SEC_TITLE}>{titleIcon || null}{title}</h5>
      <PopupRows pairs={pairs} />
    </section>
  );
}

export function PopupResult({ message = '', ok = true }) {
  return (
    <div className={`${POP_RES} ${ok ? 'pop-res-ok' : 'pop-res-bad'}`} role="status">
      <span className={POP_RES_MARK}><Icon name={ok ? 'circle-check' : 'circle-xmark'} color={ok ? COLORS.ok : COLORS.bad} /></span>
      <p className={POP_RES_MSG}>{message}</p>
    </div>
  );
}
