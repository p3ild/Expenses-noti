import { useState } from 'react';
import { SUGGEST_LIMIT, pickedOf, ranked } from '../gd-opts.js';
import { TABS_TITLE } from './classes.js';

const valueOf = (chip) => (chip.data ? chip.data['data-value'] : undefined);

export const pickCls = ({ on, more, dim, muted }) => 'gd-pick'
  + (more ? ' gd-more' : '')
  + ' w-auto mt-0 py-0.5 px-2.5 border rounded-skin-pill text-[11.5px] leading-[1.6]'
  + (more
    ? ' border-dashed border-skin-line bg-skin-fill text-skin-muted font-normal'
      + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink'
    : on
      ? ' gd-on border-skin-pick-bg bg-skin-pick-bg text-skin-pick-ink font-medium'
        + ' hover:bg-skin-accent-strong hover:border-skin-accent-strong'
      : ' border-skin-line bg-skin-fill text-skin-muted font-medium'
        + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink')

  + (dim ? ' gd-dim opacity-[0.45]' : muted ? ' opacity-[0.62] hover:opacity-100' : '');

function Pick({ chip, on, extra, shown, dim, muted, locked, onPick }) {
  return (
    <button
      type="button"
      className={pickCls({ on, more: false, dim, muted })}
      hidden={shown ? undefined : true}
      aria-pressed={on ? 'true' : 'false'}
      disabled={locked || undefined}
      onClick={onPick}
      {...chip.data}
    >
      {chip.label}
    </button>
  );
}

function More({ n, open, onToggle }) {
  return (
    <button type="button" className={pickCls({ more: true })} data-extra={n} onClick={onToggle}>
      {open ? '− thu gọn ▴' : `+${n} nữa ▾`}
    </button>
  );
}

function Area({ chips, limit, text, expand, multi, locked, muted, onPick }) {
  const [open, setOpen] = useState(false);
  const rankedValues = ranked(
    chips.map(valueOf).filter((v) => v !== undefined),
    text,
    expand,
  );
  const rank = new Map(rankedValues.map((v, i) => [v, i]));
  const picked = pickedOf(text, multi);
  const allOnly = multi && picked.size === 0;

  const order = chips
    .map((chip, i) => ({ chip, i }))
    .sort((a, b) => (rank.get(valueOf(a.chip)) ?? Infinity) - (rank.get(valueOf(b.chip)) ?? Infinity) || a.i - b.i);

  const extraCount = chips.length - limit;
  return (
    <>
      {order.map(({ chip, i }) => {
        const value = valueOf(chip);
        const matched = rank.has(value);
        const extra = i >= limit;

        const shown = !extra || matched || open;
        return (
          <Pick
            key={i}
            chip={chip}
            on={value !== undefined && (picked.has(value) || (allOnly && value === ''))}
            extra={extra}
            shown={shown}
            dim={rank.size > 0 && !matched && value !== undefined && shown}
            muted={muted}
            locked={locked}
            onPick={onPick ? () => onPick(value) : undefined}
          />
        );
      })}
      {extraCount > 0 ? <More n={extraCount} open={open} onToggle={() => setOpen((v) => !v)} /> : null}
    </>
  );
}

export function Chips({ chips = [], limit = SUGGEST_LIMIT, ...rest }) {
  return <Area chips={chips.filter(Boolean)} limit={limit} {...rest} />;
}

const AREA = 'gd-area flex flex-wrap items-center gap-1.5';
const AREA_MAIN = `${AREA} gd-area-main`;
const AREA_REST = `${AREA} gd-area-rest`;
const AREA_NOTE = `${TABS_TITLE} gd-area-note basis-full m-0`;

export function AreaChips({ a1 = [], a2 = [], label = '', limit = SUGGEST_LIMIT, ...rest }) {
  const main = a1.filter(Boolean);
  const rest2 = a2.filter(Boolean);
  const area = (chips, muted) => <Area chips={chips} limit={limit} muted={muted} {...rest} />;
  if (!main.length || !rest2.length) {
    return (
      <>
        {area(main, false)}
        {area(rest2, false)}
      </>
    );
  }
  return (
    <>
      <span className={AREA_MAIN}>{area(main, false)}</span>
      {label ? <span className={AREA_NOTE}>{label}</span> : null}
      <span className={AREA_REST}>{area(rest2, true)}</span>
    </>
  );
}
