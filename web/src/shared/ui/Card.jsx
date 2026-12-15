import { ICON } from '../actions.js';
import { Icon, IconData } from './Icon.jsx';
import { InfoTip } from './InfoTip.jsx';

export const CARDS = 'cb-cards grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2.5 my-3';

const cardSkin = (hero, warn) => (warn
  ? 'bg-skin-warn-bg border-skin-warn-line'
  : hero ? 'bg-skin-accent-bg border-skin-accent-ring' : 'bg-skin-bg border-skin-line');

const card = (hero, warn, wide, nested, pickable, selected) => {
  const base = nested
    ? 'cb-card cb-card-nested min-w-0 p-3 border rounded-skin shadow-skin'
    : 'cb-card min-w-0 border rounded-skin shadow-skin'
      + (hero || wide ? ' col-[1/-1]' : '')
      + (wide ? ' cb-card-wide p-4' : ' py-2.5 px-3')
      + (hero ? ' cb-card-hero' : '')
      + (warn ? ' cb-card-warn' : '');
  const skin = selected
    ? 'bg-skin-accent-bg border-skin-accent ring-1 ring-skin-accent'
    : nested ? 'bg-skin-bg border-skin-line' : cardSkin(hero, warn);

  const pick = pickable
    ? 'cb-card-pick cursor-pointer text-left'
      + (selected ? '' : ' hover:border-skin-accent hover:bg-skin-hover-bg')
      + ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skin-accent'
    : '';
  return `${base} ${skin} ${pick}`;
};

const cardTitle = (hero, warn) => 'cb-card-title flex gap-1.5 items-center mx-0 mt-0 mb-1.5'
  + ' text-[11px] font-semibold tracking-[0.02em] uppercase'
  + ` ${warn ? 'text-skin-warn' : hero ? 'text-skin-accent' : 'text-skin-muted'}`;

const cardSubtitle = 'cb-card-sub mx-0 mt-0 mb-1.5 text-[10.5px] leading-[1.45] text-skin-muted';

const cardBig = (hero, neg) => 'cb-card-big mx-0 mt-0 mb-1.5 font-bold leading-[1.2] tabular-nums'
  + (neg ? ' text-skin-bad' : hero ? ' text-skin-accent text-[26px]' : ' text-skin-ink text-xl');
const cardList = (hero) => 'cb-card-list m-0 pl-4 text-[11.5px] leading-[1.7]'
  + ` ${hero ? 'text-skin-ink' : 'text-skin-muted'}`;

const cardHead = (divided, split) => (split
  ? 'cb-card-head flex flex-col gap-3'
  : 'cb-card-head flex flex-wrap items-center justify-between gap-4')
  + (divided ? ' pb-3 mb-4 border-b border-skin-line' : ' mb-5');

const cardBodyWide = (split) => 'cb-card-body min-w-0'
  + (split
    ? ' w-full border-t border-skin-line pt-3'
    : ' flex-1 border-t border-skin-line pt-3 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0');
const cardTitleWide = 'cb-card-title mx-0 mt-0 text-lg font-bold leading-[1.3] uppercase text-skin-ink';
const cardBigWide = (neg) => 'cb-card-big mx-0 mt-2 font-bold leading-[1.2] tabular-nums text-2xl'
  + (neg ? ' text-skin-bad' : ' text-skin-ink');

const cardDesc = 'cb-card-desc mx-0 mt-0 text-sm font-semibold leading-[1.45] text-skin-ink';
const cardNote = 'cb-card-note mx-0 mt-1 text-sm leading-[1.45] text-skin-muted';
const cardNotes = 'cb-card-notes m-0 mt-1 pl-0 list-none text-sm leading-[1.45] text-skin-muted';

const cardTitleNested = 'cb-card-title mx-0 mt-0 text-sm font-semibold uppercase text-skin-muted';
const cardBigNested = (neg) => 'cb-card-big mx-0 mt-2 min-w-0 break-words font-bold leading-[1.2] tabular-nums text-lg'
  + (neg ? ' text-skin-bad' : ' text-skin-ink');
const cardSubNested = 'cb-card-sub mx-0 mt-2 text-sm leading-[1.45] text-skin-muted';

const cardCta = 'cb-card-cta mx-0 mt-2 flex items-center gap-1 text-[11.5px] font-semibold text-skin-accent';
function CardCta({ selected, text = 'Xem chi tiết', openText = 'Đang xem — bấm để đóng' }) {
  return (
    <span className={cardCta}>
      <Icon name={selected ? 'xmark' : 'eye'} />
      {selected ? openText : text}
    </span>
  );
}

const pickProps = (onSelect, selected) => (onSelect
  ? {
    role: 'button',
    tabIndex: 0,
    'aria-pressed': selected,
    onClick: onSelect,
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect();
      }
    },
  }
  : {});

export function Card({
  title, icon, sub, hint = null, note, big, rows = [], children, panel = null,
  warn = false, hero = false, neg = false, wide = false, nested = false, split = false,
  onSelect = null, selected = false,
}) {
  const pickable = Boolean(onSelect);
  const pick = pickProps(onSelect, selected);

  if (wide) {
    return (
      <div className={card(hero, warn, wide, nested, pickable, selected)} {...pick}>
        <div className={cardHead(Boolean(children), split)}>
          <div className={split ? 'w-full min-w-0' : 'min-w-0'}>
            {hint ? (
              <div className="flex items-center gap-1.5">
                <h3 className={cardTitleWide}>{title}</h3>
                <InfoTip text={hint} label={`Giải thích ${title}`} className="text-[14px]" />
              </div>
            ) : (
              <h3 className={cardTitleWide}>{title}</h3>
            )}
            {big ? <div className={cardBigWide(neg)}>{big}</div> : null}
          </div>
          {sub || note || rows.length || panel
            ? (
              <div className={cardBodyWide(split)}>
                {sub ? <p className={cardDesc}>{sub}</p> : null}
                {note ? <p className={cardNote}>{note}</p> : null}
                {rows.length
                  ? <ul className={cardNotes}>{rows.map((r, i) => (

                    <li key={i}>{r}</li>
                  ))}</ul>
                  : null}
                {panel}
              </div>
            )
            : null}
        </div>
        {children ? <div className="cb-card-grid grid grid-cols-3 gap-3">{children}</div> : null}
      </div>
    );
  }

  if (nested) {
    return (
      <div className={card(hero, warn, wide, nested, pickable, selected)} {...pick}>
        <h4 className={cardTitleNested}>
          {title}
          <InfoTip text={hint} label={`Giải thích ${title}`} />
        </h4>
        {big ? <p className={cardBigNested(neg)}>{big}</p> : null}
        {sub ? <p className={cardSubNested}>{sub}</p> : null}
        {pickable ? <CardCta selected={selected} /> : null}
      </div>
    );
  }

  return (
    <div className={card(hero, warn, wide, nested, pickable, selected)} {...pick}>
      <h4 className={cardTitle(hero, warn)}>
        <IconData name={icon} />
        {title}
        <InfoTip text={hint} label={`Giải thích ${title}`} />
      </h4>
      {sub ? <p className={cardSubtitle}>{sub}</p> : null}
      {big ? <p className={cardBig(hero, neg)}>{big}</p> : null}
      {rows.length
        ? <ul className={cardList(hero)}>{rows.map((r, i) => (

          <li key={i}>{r}</li>
        ))}</ul>
        : <p className="cf-ov-legend"><IconData name={ICON.empty} />không có</p>}
      {pickable ? <CardCta selected={selected} /> : null}
    </div>
  );
}
