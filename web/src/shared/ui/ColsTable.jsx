import { Fragment, cloneElement, useEffect, useRef, useState } from 'react';
import { dueLabel, dueRank, money, pctOf } from '../format.js';
import { groupCells, hideOnNarrow, narrowClass } from '../table.js';
import { CHIP_CLASS, NO_CHIP, cellOf } from '../records-table.js';
import { isRowPick, toggleOpen, useRowToggle } from '../expand-row.js';
import { pickCls } from './Chips.jsx';
import { readColsOff, readGroupShut, saveColsOff, saveGroupShut } from './col-storage.js';
import { Icon, IconData } from './Icon.jsx';
import { Num } from './Num.jsx';
import { BADGE, OV_WRAP, POP_SEC_BOX, POP_SEC_TITLE, POP_TITLE, TABLE_ROWS } from './classes.js';
import { ICON } from '../actions.js';

import { openPopup } from '../popup.js';

import { CARD, DUE, PAY_BTN, PAY_DO, PAY_GD, PAY_STATE, PAY_WHO } from '../../pages/repaid/repaid-table.jsx';
import { MONEY_HELD, MONEY_IN, MONEY_OUT } from '../../pages/repaid/repaid-tone.js';

const tableOff = (skin) => `${skin}`
  + ' [&>thead>tr>th.cf-col-off]:hidden [&>tbody>tr>td.cf-col-off]:hidden';

const CHIPS = 'col-chips flex flex-wrap items-center gap-1.5 mb-2 px-2.5 py-2'
  + ' bg-skin-bg border border-skin-line rounded-skin';

const CHIP_HINT = 'col-chips-hint flex items-center gap-1.5 mr-0.5'
  + ' text-skin-muted text-[11.5px] font-semibold';

const keyOf = (cell) => cell[0].code;
const labelOf = (cell) => cell.map((c) => c.label).join(' · ');

const cls = (s) => s.trim() || undefined;

const ID_PREFIX = 'cols-detail-';

const GROUP_BTN = 'w-full mt-0 p-0 bg-transparent text-inherit text-left rounded-none cursor-pointer'
  + ' hover:bg-skin-fill-hover';

const GROUP_STICK = 'cf-group-stick sticky left-0 z-[1] w-fit bg-skin-head pr-3';

const GROUP_HEAD = 'cf-group-head sticky top-0 z-[2] bg-skin-head shadow-[inset_0_-1px_0_var(--skin-line)]';

export function toggleOff(off, key) {
  const next = new Set(off);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

export const delta = (a, b) => new Set([...a].filter((k) => !b.has(k)).concat([...b].filter((k) => !a.has(k))));
export const NO_FLIP = () => {};
export function colsControl({ off, onFlip }, own, setOwn, seed = null) {
  if (off !== undefined) return { off, flip: onFlip === undefined ? NO_FLIP : onFlip };
  return {
    off: seed ? delta(seed, own) : own,
    flip: (key) => setOwn((s) => toggleOff(s, key)),
  };
}

function Line({ k, tone, children }) {
  return <span className={`gd-line gd-${k}${tone ? ` ${tone}` : ''}`}>{children}</span>;
}

function PayCell({ s, busy = null }) {
  const r = (s.records || [])[0];
  if (!r || !r.id) return null;
  const who = <span className={PAY_WHO}><Num>{r.card_product}</Num> · <Num>{r.card_holder}</Num></span>;

  const gdShown = s.gd || 0;
  const gdAll = gdShown + (s.hidden?.length || 0);
  const gd = (
    <span className={PAY_GD}>
      <Icon name="file-invoice" />
      <Num>{gdAll > gdShown ? `${gdShown} GD trên ${gdAll} GD` : `${gdShown} GD`}</Num>
    </span>
  );
  if (s.state === 'debt') {
    return (
      <button type="button" className={PAY_BTN} data-id={r.id} disabled={busy === r.id || undefined}>
        {who}{gd}
        <span className={PAY_DO}>
          {busy === r.id
            ? <><Icon name={ICON.busy} />Đang xem trước…</>
            : <><Icon name="credit-card" />Thanh toán</>}
        </span>
      </button>
    );
  }
  return (
    <button type="button" className={PAY_STATE} data-id={r.id} disabled={busy === r.id || undefined}>
      {who}{gd}
      <span className={PAY_DO}>
        {busy === r.id
          ? <><Icon name={ICON.busy} />Đang xem trước…</>
          : <><Icon name="check-double" />Đã thanh toán<Num>{s.paid_date ? ` ${s.paid_date}` : ''}</Num></>}
      </span>
      {s.unpaid
        ? <span className={PAY_DO}><Icon name="hand-holding-dollar" />Ứng trước <Num>{money(s.unpaid)}</Num></span>
        : <span className={PAY_DO}><Icon name={ICON.done} />Đã thu đủ</span>}
    </button>
  );
}

const plainHead = (cell) => [{ k: 'text', node: cell.map((c) => c.label).join(' · ') }];
const plainRender = (r, cells, off) => cells.map((cell) => (
  <td key={keyOf(cell)} className={cls((off.has(keyOf(cell)) ? ' cf-col-off' : '') + narrowClass(cell))}>
    {cell.map((c) => {
      const got = cellOf(c, r);
      if (!got) return null;
      const { kind, value } = got;
      return (
        <Line key={c.code} k={kind}>
          {NO_CHIP[c.code]
            ? <Num>{value}</Num>
            : <span className={`${BADGE} gd-tag${CHIP_CLASS[kind] || ''}`}><Num>{value}</Num></span>}
        </Line>
      );
    })}
  </td>
));

function Head({ cells, off, head, freeze, innerRef }) {
  return (
    <thead ref={innerRef}>
      <tr>
        {cells.map((cell, i) => (
          <th key={keyOf(cell)}
            className={cls((off.has(keyOf(cell)) ? ' cf-col-off' : '') + narrowClass(cell) + (freeze?.[i] ? ` ${freeze[i]}` : ''))}>
            {head(cell).map((line, j) => <Line key={j} k={line.k} tone={line.tone}>{line.node}</Line>)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

const frozenCell = (td, freeze, i) => {
  const extra = freeze && freeze[i];
  if (!extra || !td || !td.props) return td;
  return cloneElement(td, { className: [td.props.className, extra].filter(Boolean).join(' ') || undefined });
};

function Body({ rows, cols, cells: preset, off, onFlip, render, detail, fold, rowKey, rowClass, group, freeze, groupTop = 0, shut, onToggleGroup }) {
  const cells = preset ? preset.map((c) => (Array.isArray(c) ? c : [c])) : groupCells(cols);
  const open = fold === 'row';
  const { isOpen, onRowClick } = useRowToggle();
  let last = null;
  return (
    <tbody>
      {rows.map((r) => {

        const g = group ? group.of(r) : null;
        const starts = group && g !== null && g !== last;
        last = g;
        const closed = g !== null && shut.has(g);
        const id = rowKey(r);
        const shown = open && isOpen(id);
        const tds = render(r, cells, off, onFlip);
        return (
          <Fragment key={r.id}>
            {starts ? (
              <tr className="cf-group-row cursor-pointer" data-group={g} onClick={() => onToggleGroup(g)}>
                <th scope="rowgroup" colSpan={cells.length} className={GROUP_HEAD}
                  style={groupTop ? { top: `${groupTop}px` } : undefined}>
                  <div className={GROUP_STICK}>
                    <button type="button" className={GROUP_BTN} aria-expanded={closed ? 'false' : 'true'}>
                      {group.head(g, !closed)}
                    </button>
                    {group.extra ? group.extra(g, !closed) : null}
                  </div>
                </th>
              </tr>
            ) : null}
            {closed ? null : (
              <>
                <tr
                  data-id={r.id || undefined}
                  data-open={detail && !open ? '' : undefined}
                  data-detail={open && detail ? id : undefined}
                  aria-expanded={open && detail ? (shown ? 'true' : 'false') : undefined}

                  className={[shown ? 'cf-on' : '', rowClass ? rowClass(r) : ''].filter(Boolean).join(' ') || undefined}
                  onClick={detail ? (open ? onRowClick : (e) => { if (isRowPick(e.target)) openDetail(r, cols, detail); }) : undefined}
                >
                  {Array.isArray(tds) ? tds.map((td, i) => frozenCell(td, freeze, i)) : tds}
                </tr>
                {open && detail ? (
                  <tr className="cf-detail" id={id} hidden={!shown}>
                    <td colSpan={cells.length}>{detail(r, cols, off, onFlip)}</td>
                  </tr>
                ) : null}
              </>
            )}
          </Fragment>
        );
      })}
    </tbody>
  );
}

export function ColsTableView({
  cols = [], rows = [], cells: preset = null, off, onFlip, fold = 'popup',
  rowKey = (r) => `${ID_PREFIX}${r.id}`,
  head = plainHead, render = plainRender, detail = null, skin = TABLE_ROWS,
  keep = null, more = null, dropOff = false, storageKey = null, chipFirst = null,

  rowClass = null,

  group = null,

  freeze = null,
}) {

  hideOnNarrow(cols);
  const cells = preset ? preset.map((c) => (Array.isArray(c) ? c : [c])) : groupCells(cols);

  const inSet = (codes, cell) => !!codes && codes.includes(keyOf(cell));
  const chipCells = cells.filter((cell) => keep === null || !inSet(keep, cell));
  const chipList = chipFirst
    ? [
      ...chipCells.filter((cell) => chipFirst.includes(keyOf(cell))),
      ...chipCells.filter((cell) => !chipFirst.includes(keyOf(cell))),
    ]
    : chipCells;
  const seed = more ? new Set(chipCells.filter((cell) => inSet(more, cell)).map(keyOf)) : null;

  const [own, setOwn] = useState(() => (storageKey && off === undefined ? readColsOff(storageKey) : new Set()));

  useEffect(() => {
    if (storageKey && off === undefined) saveColsOff(storageKey, own);
  }, [own, storageKey, off]);

  const groupKeys = group
    ? [...new Set(rows.map((r) => group.of(r)).filter((k) => k !== null && k !== undefined))]
    : [];
  const [shut, setShut] = useState(() => {
    const saved = group ? readGroupShut(group.storageKey) : null;
    if (saved) return saved;
    if (!group || !group.openRecent) return new Set();
    return new Set(groupKeys.filter((key, i) => i >= group.openRecent));
  });
  const toggleGroup = (key) => setShut((cur) => toggleOpen(cur, key));
  const allShut = groupKeys.length > 0 && groupKeys.every((key) => shut.has(key));
  const toggleAllGroups = () => setShut((cur) => {
    const next = new Set(cur);
    for (const key of groupKeys) {
      if (allShut) next.delete(key);
      else next.add(key);
    }
    return next;
  });

  useEffect(() => {
    if (group?.storageKey) saveGroupShut(group.storageKey, shut);
  }, [shut, group?.storageKey]);

  const headRef = useRef(null);
  const [headH, setHeadH] = useState(0);
  useEffect(() => {
    const el = headRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setHeadH(el.offsetHeight));
    ro.observe(el);
    setHeadH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);
  const { off: isOff, flip } = colsControl({ off, onFlip }, own, setOwn, seed);

  const chips = chipCells.length > 0;

  const view = cells.map((cell) => (
    chipCells.includes(cell) && !isOff.has(keyOf(cell))
      ? cell.map((c) => (c.hideNarrow ? { ...c, hideNarrow: false } : c))
      : cell
  ));

  const shown = dropOff ? view.filter((cell) => !isOff.has(keyOf(cell))) : view;
  return (
    <>
      {chips || groupKeys.length ? (
      <div className={CHIPS}>
        {chips ? (
          <>
            <span className={CHIP_HINT}><Icon name="eye" />Hiện / ẩn ô</span>
            {chipList.map((cell) => {
              const key = keyOf(cell);

              const on = !isOff.has(key);
              return (
                <button
                  key={key}
                  id={`cell-${key}`}
                  type="button"
                  className={pickCls({ on })}
                  aria-pressed={on ? 'true' : 'false'}
                  data-cell={key}
                  onClick={() => flip(key)}
                >
                  {labelOf(cell)}
                </button>
              );
            })}
          </>
        ) : null}
        {groupKeys.length ? (
          <button
            type="button"
            className={`${pickCls({ on: false })} ml-auto`}
            title={allShut ? 'Mở tất cả nhóm' : 'Gập tất cả nhóm'}
            aria-label={allShut ? 'Mở tất cả nhóm' : 'Gập tất cả nhóm'}
            onClick={toggleAllGroups}
          >
            <Icon name={allShut ? 'expand' : 'compress'} /> {allShut ? 'Mở tất cả' : 'Gập tất cả'}
          </button>
        ) : null}
      </div>
      ) : null}
      <div className={OV_WRAP}>
        <table className={tableOff(skin)}>
          <Head cells={shown} off={isOff} head={head} freeze={freeze} innerRef={headRef} />
          <Body rows={rows} cols={cols} off={isOff} onFlip={flip} render={render} detail={detail} fold={fold}
            rowKey={rowKey} cells={shown} rowClass={rowClass} group={group} freeze={freeze} groupTop={headH}
            shut={shut} onToggleGroup={toggleGroup} />
        </table>
      </div>
    </>
  );
}

const DEMO_COLS = [
  { code: 'statement_date', label: 'Hạn thanh toán' },
  { code: 'card_product', label: 'Loại thẻ' },
  { code: 'card_holder', label: 'Chủ thẻ' },
  { code: 'fee_percent', label: '% phí' },
  { code: 'fee_amount', label: 'Phí' },
];
const group = (o) => ({ hidden: [], ...o });
const DEMO_ROWS = [
  group({
    id: 'k1',
    statement_date: '05/11/2026',
    card_product: 'MB_VISA',
    card_holder: 'Thẻ của Duy',
    total: 5_012_000,
    paid: 0,
    fee: 0,
    gd: 3,
    state: 'debt',
    records: [{ id: 'k1', card_product: 'MB_VISA', card_holder: 'Thẻ của Duy' }],
  }),
  group({
    id: 'k2',
    statement_date: '20/10/2026',
    card_product: 'VCB_JCB',
    card_holder: 'Thẻ của Tú',
    total: 0,
    paid: 1_250_000,
    paid_date: '18/10/2026',
    fee: 12_000,
    fee_pct: 1.2,
    unpaid: 300_000,
    gd: 1,
    state: 'bu',
    records: [{ id: 'k2', card_product: 'VCB_JCB', card_holder: 'Thẻ của Tú' }],
  }),
  group({
    id: 'k3',
    statement_date: '20/10/2026',
    card_product: 'VPB_JCB',
    card_holder: 'Thẻ của Tú',
    total: 0,
    paid: 820_000,
    paid_date: '19/10/2026',
    fee: 6_000,
    fee_pct: 0.73,
    unpaid: 0,
    gd: 2,
    state: 'done',
    hidden: [{ id: 'h1' }],
    records: [{ id: 'k3', card_product: 'VPB_JCB', card_holder: 'Thẻ của Tú' }],
  }),
];

const GD_COLS = [
  { code: 'transaction_date', label: 'Ngày GD' },
  { code: 'amount', label: 'Số tiền', kind: 'money' },
  { code: 'card_product', label: 'Loại thẻ' },
  { code: 'card_holder', label: 'Chủ thẻ' },
  { code: 'subject', label: 'Đối tượng tiêu' },
  { code: 'transaction_type', label: 'Loại GD' },
  { code: 'statement_date', label: 'Ngày sao kê' },
  { code: 'fee_amount', label: 'Tiền trừ', kind: 'money' },
];
const GD_ROWS = [
  { id: 'g1', transaction_date: '01/10/2026', amount: '5.012.000', card_product: 'MB_VISA', card_holder: 'Thẻ của Duy', subject: 'Siêu thị', transaction_type: 'Chi tiêu', statement_date: '20/10/2026', fee_amount: '12.000' },
  { id: 'g2', transaction_date: '03/10/2026', amount: '1.250.000', card_product: 'MB_VISA', card_holder: 'Thẻ của Duy', subject: 'Xăng', transaction_type: 'Chi tiêu', statement_date: '20/10/2026' },
];

const kHead = (cell) => ({
  statement_date: [{ k: 'date', tone: DUE, node: <><Icon name="calendar-day" />Hạn thanh toán</> }],
  card_product: [{ k: 'text', tone: CARD, node: <><Icon name="credit-card" />Loại thẻ · chủ thẻ</> },
    { k: 'text', tone: CARD, node: <><Icon name="file-invoice" />GD</> }],
  fee_percent: [{ k: 'money', tone: MONEY_IN, node: <><Icon name="money-bill-1" /><Icon name="arrow-down" />Đã thu</> },
    { k: 'money', tone: MONEY_OUT, node: <><Icon name="money-bill-1" /><Icon name="arrow-up" />Phải trả</> },
    { k: 'money', node: <><Icon name="coins" />Phí</> }],
}[keyOf(cell)] || []);

const kRender = (r, cells, off) => cells.map((cell) => {
  const key = keyOf(cell);
  const note = dueLabel(r.statement_date);
  return (
    <td key={key} className={cls(off.has(key) ? ' cf-col-off' : '')}>
      {key === 'statement_date' ? (
        <>
          <Line k="date" tone={DUE}><Icon name="calendar-day" /><Num>{r.statement_date}</Num></Line>
          {note ? <Line k="date" tone={DUE}><Icon name="calendar-days" /><Num>{note}</Num></Line> : null}
        </>
      ) : null}
      {key === 'card_product' ? <PayCell s={r} /> : null}
      {key === 'fee_percent' ? (
        <>
          <Line k="money" tone={MONEY_IN}><Icon name="money-bill-1" /><Icon name="arrow-down" /><Num>{money(r.paid)}</Num></Line>
          <Line k="money" tone={MONEY_OUT}><Icon name="money-bill-1" /><Icon name="arrow-up" /><Num>{money(r.total)}</Num></Line>
          {}
          <Line k="money"><Icon name="coins" /><Num>{`${money(r.fee || 0)}${pctOf(r.fee_pct)}`}</Num></Line>
        </>
      ) : null}
    </td>
  );
});

const kDetail = (r) => ({
  eyebrowIcon: <IconData name="calendar-day" />,
  eyebrow: 'Giao dịch của kì',
  hero: <b className={POP_TITLE}><Num>{r.statement_date}</Num></b>,

  body: [
    <section key="gd" className={POP_SEC_BOX}>
      <h5 className={POP_SEC_TITLE}><IconData name="file-invoice" />{`${GD_ROWS.length} GD trong kì`}</h5>
      <ColsTableView cols={GD_COLS} rows={GD_ROWS} />
    </section>,
  ],
});

function openDetail(row, cols, detail) {
  const spec = detail(row, cols);
  if (spec) openPopup({ wide: true, ...spec });
}

export function ColsTableDemo({ cols = DEMO_COLS, rows = DEMO_ROWS }) {
  const [off, setOff] = useState(() => new Set());
  return (
    <ColsTableView
      cols={cols}
      rows={rows}
      off={off}
      onFlip={(key) => setOff((s) => toggleOff(s, key))}
      head={kHead}
      render={kRender}
      detail={kDetail}
    />
  );
}

export const DEMO = { DEMO_COLS, DEMO_ROWS, GD_COLS, GD_ROWS };
