import { useEffect, useState } from 'react';
import { API, CFG, LOGIN_PAGE } from '../../lib/config.js';
import { supportedApps } from '../../../../scripts/notify/app-catalog.mjs';
import { ICON } from '../../shared/actions.js';
import {
  ACTION_BTN,
  GRID,
  POP_K,
  POP_ROW,
  POP_SEC,
  POP_SEC_TITLE,
  POP_V,
  SECOND_BTN,
  TABLE_FREEZE,
  TABLE_ROWS,
} from '../../shared/ui/classes.js';
import { Header } from '../../shared/ui/Header.jsx';
import { Fields } from '../../shared/ui/Field.jsx';
import { ColsTableView } from '../../shared/ui/ColsTable.jsx';
import { AMT_NEG, AMT_POS } from '../../shared/flow.js';
import { maskMoney, readBalanceHidden, saveBalanceHidden } from '../../shared/balance-privacy.js';
import { signedMoney, money, signed } from '../../shared/format.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { pickCls } from '../../shared/ui/Chips.jsx';
import { openPopup } from '../../shared/popup.js';
import { Section, SectionList } from '../../shared/ui/SectionModern.jsx';
import { CARDS, Card } from '../../shared/ui/Card.jsx';
import { useNoti } from '../../store/noti.js';
import {
  notiTotals,
  notiByDay,
  notiByCard,
  notiMonths,
  notiWeekSeries,
  compareNet,
  hasPeriodData,
  notiDayKey,
  UNDATED,
} from './noti-totals.js';
import { NotiExpensePanel } from './noti-expense.jsx';
import { SharedChartChip } from './noti-chart-shared.jsx';
import { fullDate } from './noti-chart-utils.js';
import { heatmapDayKey, todayIso } from './noti-heatmap.js';
import { pickValues } from '../../shared/gd-opts.js';
import { NO_TYPE, notiFiltered } from './noti-filter.js';
import { openNotiRules } from './noti-rules.jsx';
import { openAppCardTypes, openEditCardType } from './noti-classify.jsx';
import { openBlockRules } from './noti-block.jsx';
import { notiDetailSpec } from './noti-editor.jsx';
import { SECRET_FALLBACK } from './noti-detail-page.jsx';

const PARSE_STATES = [
  { value: '', label: 'Tất cả' },
  { value: 'unparsed', label: 'Chưa parse' },
  { value: 'parsed', label: 'Đã parse' },
];

async function callApi(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: body
      ? { 'Content-Type': 'application/json', Accept: 'application/json' }
      : { Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) {
    window.location.href = `${LOGIN_PAGE}?next=${encodeURIComponent(window.location.pathname)}`;
    return null;
  }
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { error: text };
  }
  if (!response.ok) throw new Error(json.error || `HTTP ${response.status}`);
  return json;
}

const NOTI_W = {
  received_at: 'min-w-[132px]',
  signed_amount: 'min-w-[96px]',
  app_account: 'min-w-[140px]',
  balance: 'min-w-[100px]',
  card_holder: 'min-w-[90px]',
  subject: 'min-w-[100px]',
  card_product: 'min-w-[120px]',
  note: 'min-w-[120px]',
  transaction_type: 'min-w-[90px]',
  money_type: 'min-w-[90px]',
  card_type: 'min-w-[130px]',
  description: 'min-w-[260px]',
  reference: 'min-w-[110px]',
  app: 'min-w-[110px]',
  app_key: 'min-w-[90px]',
  device_detail: 'min-w-[120px]',
  noti: 'min-w-[320px]',
  content: 'min-w-[320px]',
  unparsed: 'min-w-[110px]',
  id: 'min-w-[110px]',
};

const NOTI_COLS = [
  { code: '__pick', label: '' },
  { code: 'received_at', label: 'Thời điểm' },
  { code: 'signed_amount', label: 'Số tiền' },
  { code: 'app_account', label: 'Ứng dụng / Tài khoản' },
  { code: 'description', label: 'Nội dung' },
  { code: 'balance', label: 'Số dư' },
  { code: 'reference', label: 'Mã tham chiếu' },
  { code: 'card_type', label: 'Loại thẻ (credit/debit)' },
  { code: 'transaction_type', label: 'Loại' },
  { code: 'money_type', label: 'Tiêu gì' },
  { code: 'card_holder', label: 'Chủ thẻ' },
  { code: 'subject', label: 'Đối tượng tiêu' },
  { code: 'card_product', label: 'Sản phẩm thẻ' },
  { code: 'note', label: 'Ghi chú' },
  { code: 'app_key', label: 'App key' },
  { code: 'device_detail', label: 'Thiết bị' },
  { code: 'unparsed', label: 'Chưa parse' },
  { code: 'id', label: 'ID' },
  { code: 'noti', label: 'Nội dung noti' },
  { code: 'content', label: 'Content (payload)' },
];

const NOTI_CELLS = NOTI_COLS.map((c) => [c]);

const NOTI_MORE = [
  'reference',
  'card_type',
  'transaction_type',
  'money_type',
  'card_holder',
  'subject',
  'card_product',
  'note',
  'app_key',
  'device_detail',
  'id',
  'noti',
  'content',
];

const FREEZE_COLS = ['cf-freeze cf-freeze-1', 'cf-freeze cf-freeze-2 cf-freeze-end'];

const SUM_BOX = 'max-h-[240px] overflow-auto border border-skin-line rounded-skin';
const SUM_TABLE = 'w-full border-collapse text-[11.5px] tabular-nums';
const SUM_TH =
  'sticky top-0 z-[1] h-6 bg-skin-bg px-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted';
const SUM_TD = 'py-1 px-2 border-t border-t-skin-line';
const SUM_NOW = `${SUM_TD} sticky top-6 z-[1] bg-skin-accent-bg`;
const SUM_MORE =
  'w-full mt-0 py-1 px-2 bg-transparent border-0 text-left text-[11.5px] font-normal' +
  ' text-skin-muted cursor-pointer hover:bg-skin-fill-hover hover:text-skin-ink';

const CMP_TONE = (d) => (d > 0 ? AMT_POS : d < 0 ? AMT_NEG : 'text-skin-muted');

function CmpCell({ cur, prev }) {
  const cmp = compareNet(cur, prev);
  if (!cmp || cmp.delta === 0) return <span className="text-skin-muted">—</span>;
  return (
    <span className={`tabular-nums ${CMP_TONE(cmp.delta)}`}>
      {signed(cmp.delta)}
      {cmp.pct === null ? '' : ` (${cmp.pct > 0 ? '+' : ''}${cmp.pct.toFixed(0)}%)`}
    </span>
  );
}

function PeriodRow({ row, label, note }) {
  const said = row.inCount + row.outCount;
  const gd = said + (row.missing || 0);
  const td = row.current ? SUM_NOW : SUM_TD;
  return (
    <tr className={row.current ? 'font-semibold' : undefined}>
      <td className={`${td} whitespace-nowrap`}>
        {label}
        {note ? <span className="ml-1 text-[10.5px] font-normal text-skin-accent">{note}</span> : null}
      </td>
      <td className={`${td} whitespace-nowrap text-right ${AMT_POS}`}>{said ? money(row.inSum) : '—'}</td>
      <td className={`${td} whitespace-nowrap text-right ${AMT_NEG}`}>{said ? money(row.outSum) : '—'}</td>
      <td className={`${td} whitespace-nowrap text-right ${CMP_TONE(row.net)}`}>
        {said ? signed(row.net) : '—'}
      </td>
      <td className={`${td} text-right text-skin-muted`}>{gd || '—'}</td>
      <td className={`${td} whitespace-nowrap text-right`}>
        <CmpCell cur={row.net} prev={row.prev ? row.prev.net : null} />
      </td>
    </tr>
  );
}

function PeriodTable({ title, rows, labelOf, noteOf }) {
  const [open, setOpen] = useState(false);
  const shown = open ? rows : rows.slice(0, 5);
  const rest = rows.length - shown.length;
  return (
    <div>
      <div className={SUM_BOX}>
        <table className={SUM_TABLE}>
          <thead>
            <tr>
              <th scope="col" className={SUM_TH}>
                {title}
              </th>
              <th scope="col" className={`${SUM_TH} text-right`}>
                Vào
              </th>
              <th scope="col" className={`${SUM_TH} text-right`}>
                Ra
              </th>
              <th scope="col" className={`${SUM_TH} text-right`}>
                Chênh
              </th>
              <th scope="col" className={`${SUM_TH} text-right`}>
                GD
              </th>
              <th scope="col" className={`${SUM_TH} text-right`}>
                So kì trước
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <PeriodRow key={r.key ?? r.start} row={r} label={labelOf(r)} note={noteOf ? noteOf(r) : ''} />
            ))}
          </tbody>
          {rows.length > 5 ? (
            <tfoot>
              <tr>
                <td colSpan={6} className="p-0 border-t border-t-skin-line">
                  <button
                    type="button"
                    className={SUM_MORE}
                    aria-expanded={open ? 'true' : 'false'}
                    onClick={() => setOpen((v) => !v)}
                  >
                    {open ? '− thu gọn' : `+${rest} ${title.toLowerCase()} nữa ▾`}
                  </button>
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}

export function SummaryTables({ weeks, months }) {
  return (
    <div className="mt-2 flex flex-col gap-3">
      <PeriodTable
        title="Tuần"
        rows={weeks}
        labelOf={(w) => `${w.from} – ${w.to}`}
        noteOf={(w) => (w.current ? 'tuần này' : '')}
      />
      <PeriodTable
        title="Tháng"
        rows={months}
        labelOf={(m) => m.label}
        noteOf={(m) => (m.current ? 'tháng này' : '')}
      />
    </div>
  );
}

function NotiSummary({ rows, selectedDate, onSelectDate }) {
  const totals = notiTotals(rows);
  const weeks = notiWeekSeries(rows).filter(hasPeriodData);
  const months = notiMonths(rows).filter(hasPeriodData);
  const sumLine = (label, value, tone = '') => (
    <span className="flex items-baseline justify-between gap-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.02em] text-skin-muted">{label}</span>
      <span className={`font-bold tabular-nums ${tone}`}>{value}</span>
    </span>
  );

  return (
    <div className={CARDS}>
      <Card
        title="Tổng kết"
        wide
        split
        hint="chỉ tính trên các dòng đang lọc · tuần bắt đầu thứ Hai · 52 tuần · 12 tháng · 5 dòng mỗi bảng"
        big={
          <span className="flex flex-col gap-1 text-base">
            {sumLine('Tổng vào', money(totals.inSum), AMT_POS)}
            {sumLine('Tổng ra', money(totals.outSum), AMT_NEG)}
            {sumLine('Chênh lệch', signed(totals.net))}
            {sumLine('Số GD', `${totals.inCount} vào · ${totals.outCount} ra`)}
            {totals.missing ? sumLine('Chưa có tiền', `${totals.missing} dòng`) : null}
          </span>
        }
        panel={<SummaryTables weeks={weeks} months={months} />}
      />

      <Card
        title="Phân bổ chi tiêu"
        wide
        split
        hint="Pareto · lịch chi tiêu · giao dịch theo ngày · heatmap — chỉ tính khoản chi thật, hoàn tiền trừ vào chi ròng, bỏ chuyển nội bộ và trả nợ thẻ"
        panel={<NotiExpensePanel rows={rows} selectedDate={selectedDate} onSelectDate={onSelectDate} />}
      />
    </div>
  );
}

function DelButton({ id, onDelete }) {
  const armed = useNoti((s) => s.armDelete === id);
  const busy = useNoti((s) => s.busy);
  const setArmDelete = useNoti((s) => s.setArmDelete);
  const click = () => {
    if (!armed) {
      setArmDelete(id);
      return;
    }
    setArmDelete('');
    onDelete(id);
  };

  const cls =
    'w-auto mt-0 py-0.5 px-2 rounded-skin-pill border text-[12px] leading-[1.3]' +
    ' bg-skin-bg cursor-pointer' +
    (armed
      ? ' border-skin-bad text-skin-bad bg-skin-bad-bg font-semibold'
      : ' border-skin-line text-skin-muted hover:bg-skin-hover-bg hover:text-skin-ink');
  return (
    <button
      type="button"
      className={cls}
      disabled={busy || undefined}
      title={armed ? 'Bấm lần nữa để xoá' : 'Xoá dòng này'}
      onClick={click}
    >
      <Icon name={ICON.delete} /> {armed ? 'Bấm lần nữa để XOÁ' : 'Xoá'}
    </button>
  );
}

function CellValue({ value, warn, tone, minW }) {
  const isNode = value !== null && typeof value === 'object';
  const empty = isNode ? false : String(value ?? '').trim() === '';
  const cls = warn && !empty ? 'text-skin-warn font-semibold' : tone || '';
  return (
    <span className="block">
      <span
        className={`block tabular-nums whitespace-pre-wrap [overflow-wrap:anywhere] ${cls} ${minW || ''}`}
      >
        {empty ? '—' : value}
      </span>
    </span>
  );
}

const amountTone = (signed) => {
  const s = String(signed ?? '').trim();
  if (s.startsWith('-') || s.startsWith('−')) return AMT_NEG;
  return s ? AMT_POS : '';
};

function detailSpec(r, onSaved) {
  return notiDetailSpec(r, { onDone: onSaved });
}

function SecretBadge({ note }) {
  const text = note || SECRET_FALLBACK;
  return (
    <span
      className="inline-flex items-start gap-1 rounded-skin-pill border border-skin-warn-line bg-skin-warn-bg px-1.5 py-px text-[11px] leading-[1.4] text-skin-warn"
      title={text}
    >
      <Icon name="ban" />
      <span className="whitespace-normal [overflow-wrap:anywhere]">{text}</span>
    </span>
  );
}

function renderRow(r, cells, off, onFlip, onEditCardType, balHidden, picked, onPick) {
  return cells.map((cell) => {
    const c = cell[0];
    const hidden = off.has(c.code) ? ' cf-col-off' : '';

    if (c.code === '__pick') {
      return (
        <td key={c.code} className={hidden.trim() || undefined}>
          <input
            type="checkbox"
            className="m-0 cursor-pointer"
            checked={picked.has(r.id)}
            onChange={() => onPick(r.id)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Chọn thông báo ${r.id}`}
          />
        </td>
      );
    }

    if (c.code === 'received_at') {
      const [date, time] = String(r.received_at ?? '')
        .trim()
        .split(/\s+/, 2);
      return (
        <td key={c.code} className={hidden.trim() || undefined}>
          <CellValue
            value={
              <>
                {date || '—'}
                {time ? (
                  <>
                    <br />
                    {time}
                  </>
                ) : null}
              </>
            }
            minW={NOTI_W[c.code]}
          />
        </td>
      );
    }

    if (c.code === 'app_account') {
      const app = String(r.app ?? '').trim();
      const acc = String(r.account ?? '').trim();
      return (
        <td key={c.code} className={hidden.trim() || undefined}>
          <CellValue
            value={
              <>
                {app || '—'}
                <br />
                {acc || '—'}
              </>
            }
            minW={NOTI_W[c.code]}
          />
        </td>
      );
    }

    if (c.code === 'card_type') {
      const v = String(r.card_type ?? '').trim();
      return (
        <td key={c.code} className={hidden.trim() || undefined}>
          <span className="flex items-center gap-1.5">
            <span
              className={`tabular-nums ${v ? (v === 'credit' ? 'text-skin-accent font-semibold' : 'font-semibold') : 'text-skin-muted'}`}
            >
              {v || '—'}
            </span>
            {r.secret ? null : (
              <button
                type="button"
                className="w-auto mt-0 p-0.5 bg-transparent border-0 text-skin-muted cursor-pointer hover:text-skin-accent [&_svg]:mr-0"
                title="Sửa loại thẻ của dòng này"
                aria-label="Sửa loại thẻ của dòng này"
                onClick={() => onEditCardType(r)}
              >
                <Icon name={ICON.update} />
              </button>
            )}
          </span>
        </td>
      );
    }

    if (r.secret && (c.code === 'description' || c.code === 'noti' || c.code === 'content')) {
      return (
        <td key={c.code} className={hidden.trim() || undefined}>
          <CellValue
            minW={NOTI_W[c.code]}
            value={c.code === 'description' ? <SecretBadge note={r.secret_note} /> : '—'}
          />
        </td>
      );
    }

    return (
      <td key={c.code} className={hidden.trim() || undefined}>
        <CellValue
          minW={NOTI_W[c.code]}
          value={
            c.code === 'signed_amount'
              ? signedMoney(r.signed_amount)
              : c.code === 'balance' && balHidden
                ? maskMoney(r.balance)
                : c.code === 'unparsed' && !String(r.app_key ?? '').trim()
                  ? ''
                  : r[c.code]
          }
          warn={c.code === 'unparsed'}
          tone={c.code === 'signed_amount' ? amountTone(r.signed_amount) : ''}
        />
      </td>
    );
  });
}

const DAY_TH =
  'border-b border-b-skin-line py-1 px-1.5 text-left text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted';
const DAY_TD = 'border-b border-b-skin-line py-1 px-1.5 align-top';

function CardDayBody({ card }) {
  const gd = card.inCount + card.outCount + (card.missing || 0);
  const pair = (k, v, tone = '') => (
    <p className={POP_ROW}>
      <span className={POP_K}>{k}</span>
      <span className={`${POP_V} tabular-nums ${tone}`}>{v}</span>
    </p>
  );
  return (
    <>
      <section className={POP_SEC}>
        <h5 className={POP_SEC_TITLE}>Tổng kết</h5>
        {pair('Tổng vào', money(card.inSum), AMT_POS)}
        {pair('Tổng ra', money(card.outSum), AMT_NEG)}
        {pair('Chênh lệch', signed(card.net))}
        {pair('Số GD', String(gd))}
      </section>
      <section className={POP_SEC}>
        <h5 className={POP_SEC_TITLE}>Giao dịch trong ngày</h5>
        <div className="max-h-[300px] overflow-auto">
          <table className="w-full border-collapse text-[12px] tabular-nums">
            <thead>
              <tr>
                <th scope="col" className={DAY_TH}>
                  Giờ
                </th>
                <th scope="col" className={DAY_TH}>
                  Tiêu gì
                </th>
                <th scope="col" className={`${DAY_TH} text-right`}>
                  Số tiền
                </th>
              </tr>
            </thead>
            <tbody>
              {(card.rows || []).map((r) => {
                const [, time] = String(r.received_at ?? '')
                  .trim()
                  .split(/\s+/, 2);
                return (
                  <tr key={r.id}>
                    <td className={`${DAY_TD} whitespace-nowrap text-skin-muted`}>{time || '—'}</td>
                    <td className={DAY_TD}>
                      {String(r.money_type ?? '').trim() || String(r.transaction_type ?? '').trim() || '—'}
                    </td>
                    <td className={`${DAY_TD} whitespace-nowrap text-right ${amountTone(r.signed_amount)}`}>
                      {signedMoney(r.signed_amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function CardDayPopup({ cards }) {
  const [key, setKey] = useState(cards[0]?.key || '');
  const card = cards.find((c) => c.key === key) || cards[0];
  if (!card) return null;
  return (
    <>
      <section className={POP_SEC}>
        <h5 className={POP_SEC_TITLE}>Chọn thẻ</h5>
        <span className="flex flex-wrap gap-1.5">
          {cards.map((c) => (
            <button
              key={c.key}
              type="button"
              className={pickCls({ on: c.key === card.key })}
              aria-pressed={c.key === card.key ? 'true' : 'false'}
              onClick={() => setKey(c.key)}
            >
              {c.key}
            </button>
          ))}
        </span>
      </section>
      <CardDayBody card={card} />
    </>
  );
}

function openCardDay(day, cards) {
  openPopup({
    eyebrowIcon: <Icon name="chart-simple" />,
    eyebrow: 'Thống kê trong ngày',
    hero: <span className="text-[15px] font-semibold">{day.day}</span>,
    body: <CardDayPopup cards={cards} />,
  });
}

function NotiTable({ rows, selectedDate, onEditCardType, onSaved, balHidden, picked, onPick }) {
  const list = selectedDate ? rows.filter((r) => heatmapDayKey(r) === selectedDate) : rows;

  if (!rows.length) return <p className="cf-ov-legend">Không có dòng nào khớp.</p>;
  if (!list.length) return <p className="cf-ov-legend">Không có dòng nào trong ngày đã chọn.</p>;

  const byDay = notiByDay(list);

  const dayMap = new Map(byDay.days.map((d) => [d.key, d]));
  const prevDay = new Map(byDay.days.map((d, i) => [d.key, byDay.days[i + 1] || null]));
  if (byDay.undated) {
    const undatedRows = list.filter((r) => notiDayKey(r) === UNDATED);
    dayMap.set(UNDATED, {
      key: UNDATED,
      day: 'Không có ngày',
      rows: undatedRows,
      ...notiTotals(undatedRows),
    });
  }
  const today = todayIso();
  const groupHead = (key, open) => {
    const d = dayMap.get(key);
    if (!d) return null;
    const gd = d.inCount + d.outCount + (d.missing || 0);
    const prev = prevDay.get(key);
    const cmp = prev ? compareNet(d.net, prev.net) : null;
    const isToday = Boolean(d.rows?.length) && heatmapDayKey(d.rows[0]) === today;
    return (
      <span className="flex flex-col gap-0.5 text-[12.5px]">
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="flex items-center gap-1">
            <span className="font-semibold text-skin-ink">{d.day}</span>
            {isToday ? (
              <span className="inline-flex items-center text-[11px] text-skin-date" title="Hôm nay">
                <Icon name="calendar-check" />
                <span className="sr-only">Hôm nay</span>
              </span>
            ) : null}
          </span>
          <span
            className="flex items-baseline gap-1 text-[11px] font-semibold text-skin-muted"
            title="Số giao dịch"
          >
            <Icon name="receipt" />
            <span className="sr-only">Số giao dịch:</span>
            <span>{gd}</span>
          </span>
          <span className="ml-auto flex items-baseline gap-2 tabular-nums">
            {cmp && cmp.delta !== 0 ? (
              <span className={`flex items-baseline gap-1 ${CMP_TONE(cmp.delta)}`} title="So với ngày trước">
                <Icon name={cmp.delta > 0 ? 'arrow-trend-up' : 'arrow-trend-down'} />
                <span className="sr-only">So với ngày trước:</span>
                <span>
                  {signed(cmp.delta)}
                  {cmp.pct === null ? '' : ` (${cmp.pct > 0 ? '+' : ''}${cmp.pct.toFixed(0)}%)`}
                </span>
              </span>
            ) : null}
            <span className="w-4 shrink-0 text-skin-muted" aria-hidden="true">
              {open ? '▾' : '▸'}
            </span>
          </span>
        </span>
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 tabular-nums text-skin-muted">
          {d.inSum ? (
            <span className={`flex items-baseline gap-1 ${AMT_POS}`} title="Tiền vào">
              <Icon name="arrow-down" />
              <span className="sr-only">Tiền vào:</span>
              <span>{signed(d.inSum)}</span>
            </span>
          ) : null}
          {d.outSum ? (
            <span className={`flex items-baseline gap-1 ${AMT_NEG}`} title="Tiền ra">
              <Icon name="arrow-up" />
              <span className="sr-only">Tiền ra:</span>
              <span>{signed(-d.outSum)}</span>
            </span>
          ) : null}
          <span className="flex items-baseline gap-1" title="Chênh lệch">
            <Icon name="scale-balanced" />
            <span className="sr-only">Chênh lệch:</span>
            <span>{d.net === 0 ? '0₫' : signed(d.net)}</span>
          </span>
        </span>
      </span>
    );
  };

  const groupExtra = (key) => {
    const d = dayMap.get(key);
    if (!d) return null;
    const cards = notiByCard(d.rows || []);
    if (!cards.length) return null;
    return (
      <span className="flex pt-1">
        <button
          type="button"
          className={pickCls({ on: false })}
          title={`Xem thống kê ${cards.length} thẻ trong ngày ${d.day}`}
          aria-label={`Xem thống kê ${cards.length} thẻ trong ngày ${d.day}`}
          onClick={(event) => {
            event.stopPropagation();
            openCardDay(d, cards);
          }}
        >
          <Icon name="chart-simple" />
        </button>
      </span>
    );
  };

  return (
    <ColsTableView
      cols={NOTI_COLS}
      cells={NOTI_CELLS}
      rows={list}

      skin={`${TABLE_ROWS} ${TABLE_FREEZE} table-auto min-w-full`}
      keep={['__pick']}
      freeze={FREEZE_COLS}

      group={{
        of: notiDayKey,
        head: groupHead,
        extra: groupExtra,
        openRecent: 2,
        storageKey: 'noti-tcb:days',
      }}
      detail={(r) => detailSpec(r, onSaved)}
      more={NOTI_MORE}
      chipFirst={['id']}
      storageKey="noti-tcb"

      rowClass={(r) => {
        const v = String(r.signed_amount ?? '').trim();
        if (!v) return '';
        return v.startsWith('-') || v.startsWith('−') ? 'bg-skin-bad-bg' : 'bg-skin-accent-bg';
      }}

      render={(r, cells, off, onFlip) =>
        renderRow(r, cells, off, onFlip, onEditCardType, balHidden, picked, onPick)
      }
    />
  );
}

export function Noti() {
  const message = useNoti((s) => s.message);
  const messageType = useNoti((s) => s.messageType);
  const busy = useNoti((s) => s.busy);
  const notifications = useNoti((s) => s.notifications);
  const filterValues = useNoti((s) => s.filterValues);
  const setFilterValue = useNoti((s) => s.setFilterValue);
  const [loaded, setLoaded] = useState(false);

  const [balHidden, setBalHidden] = useState(readBalanceHidden);
  const toggleBalance = () =>
    setBalHidden((v) => {
      saveBalanceHidden(!v);
      return !v;
    });

  const [picked, setPicked] = useState(() => new Set());
  const [selectedDate, setSelectedDate] = useState('');
  const onPick = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const [armBulk, setArmBulk] = useState(false);
  useEffect(() => {
    setArmBulk(false);
  }, [picked]);

  const [settings, setSettings] = useState({
    public_base_url: '',
    effective_base_url: '',
    env_base_url: '',
    error: '',
  });
  const [baseUrlInput, setBaseUrlInput] = useState('');

  const S = useNoti.getState;

  const facetRows = (key) => {
    const rest = { ...filterValues };
    delete rest[key];
    return notiFiltered(notifications, rest);
  };
  const pickedValues = (key) => new Set(pickValues(filterValues[key]).map((v) => (v === NO_TYPE ? '' : v)));
  const facetSet = (key, read) => {
    const out = pickedValues(key);
    for (const r of facetRows(key)) {
      for (const v of read(r)) out.add(String(v ?? '').trim());
    }
    return out;
  };
  const statesOf = (values, blankLabel) => [
    { value: '', label: 'Tất cả' },
    ...[...values]
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .map((v) => ({ value: v === '' ? NO_TYPE : v, label: v === '' ? blankLabel : v })),
  ];

  const typeStates = statesOf(
    facetSet('type', (r) => [r.transaction_type, r.money_type]),
    '(chưa phân loại)'
  );
  const deviceStates = statesOf(
    facetSet('device', (r) => [r.device_detail]),
    '(chưa rõ)'
  );
  const appStates = statesOf(
    facetSet('app', (r) => [r.app]),
    '(chưa rõ)'
  );
  const cardStates = statesOf(
    facetSet('card', (r) => [r.card_type]),
    '(chưa chọn)'
  );
  const accountOptions = [...new Set(facetRows('account').map((r) => String(r.account ?? '').trim()))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'vi'));

  const filterCells = [
    {
      id: 'text',
      label: 'Tìm',
      attrs: {
        type: 'text',
        placeholder: 'so trong mọi thông tin: số tiền, tài khoản, nội dung, app…',
        autocomplete: 'off',
      },
      wrapClass: 'gd-cell col-span-full',
    },
    {
      id: 'device',
      label: 'Thiết bị',
      clear: false,
      pickOnly: true,
      multi: true,
      attrs: { type: 'hidden', value: '' },
      chipId: 'opt-device',
      chips: deviceStates.map((s) => ({
        label: s.label,
        data: { 'data-field': 'device', 'data-value': s.value },
      })),
    },
    {
      id: 'type',
      label: 'Loại GD',
      clear: false,
      pickOnly: true,
      multi: true,
      attrs: { type: 'hidden', value: '' },
      chipId: 'opt-type',
      chips: typeStates.map((s) => ({
        label: s.label,
        data: { 'data-field': 'type', 'data-value': s.value },
      })),
    },
    {
      id: 'app',
      label: 'Ứng dụng',
      clear: false,
      pickOnly: true,
      multi: true,
      attrs: { type: 'hidden', value: '' },
      chipId: 'opt-app',
      chips: appStates.map((s) => ({ label: s.label, data: { 'data-field': 'app', 'data-value': s.value } })),
    },
    {
      id: 'account',
      label: 'Số thẻ / tài khoản',
      attrs: { type: 'text', placeholder: 'gõ vài số cuối: 2350', autocomplete: 'off' },
      datalistId: 'dl-noti-account',
      datalistValues: accountOptions,
    },
    {
      id: 'parse',
      label: 'Tình trạng parse',
      clear: false,
      pickOnly: true,
      multi: true,
      attrs: { type: 'hidden', value: '' },
      chipId: 'opt-parse',
      chips: PARSE_STATES.map((s) => ({
        label: s.label,
        data: { 'data-field': 'parse', 'data-value': s.value },
      })),
    },
    {
      id: 'card',
      label: 'Loại thẻ (credit/debit)',
      clear: false,
      pickOnly: true,
      multi: true,
      attrs: { type: 'hidden', value: '' },
      chipId: 'opt-card',
      chips: cardStates.map((s) => ({
        label: s.label,
        data: { 'data-field': 'card', 'data-value': s.value },
      })),
    },
  ];

  const loadSettings = async () => {
    try {
      const json = await callApi('/notify/settings');
      if (!json) return;
      setSettings(json);
      setBaseUrlInput(json.public_base_url || '');
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  const saveSettings_ = async () => {
    S().setBusy(true);
    S().setMessage('Đang lưu cấu hình…');
    try {
      const json = await callApi('/notify/settings', {
        method: 'PUT',
        body: { public_base_url: baseUrlInput.trim() },
      });
      if (!json) return;
      setSettings(json);
      setBaseUrlInput(json.public_base_url || '');
      S().setMessage(
        json.public_base_url
          ? `Đã lưu gốc URL: ${json.public_base_url}`
          : `Đã bỏ cấu hình — dùng ${json.env_base_url || '(đường tương đối)'}`
      );
    } catch (e) {
      S().setMessage(e.message, 'error');
    } finally {
      S().setBusy(false);
    }
  };

  const loadList = async () => {
    try {
      const json = await callApi('/notify');
      if (!json) return;
      S().setNotifications(json.notifications || []);
      setLoaded(true);
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  useEffect(() => {
    document.title = 'Thông báo — noti';
    loadList();
    loadSettings();
  }, []);

  const openRules = async () => {
    S().setMessage('');
    try {
      const typeHints = Array.from(
        new Set(notifications.map((r) => String(r.transaction_type ?? '').trim()).filter(Boolean))
      );
      await openNotiRules({ typeHints, onSaved: loadList });
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  const openCardTypes = async () => {
    S().setMessage('');
    try {
      await openAppCardTypes({ onSaved: loadList });
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  const openBlock = async () => {
    S().setMessage('');
    try {
      await openBlockRules({ onSaved: () => {} });
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  const editCardType = async (row) => {
    S().setMessage('');
    try {
      await openEditCardType({ row, onSaved: loadList });
    } catch (e) {
      S().setMessage(e.message, 'error');
    }
  };

  const removeMany = async (ids) => {
    if (!ids.length) return;
    S().setBusy(true);
    S().setMessage(`Đang xoá ${ids.length} dòng…`);
    let ok = 0;
    const failed = [];
    try {
      for (const id of ids) {
        try {
          await callApi(`/notify?id=${encodeURIComponent(id)}&confirm=1`, { method: 'DELETE' });
          ok += 1;
        } catch (e) {
          failed.push(`${id}: ${e.message}`);
        }
      }
      S().setMessage(
        failed.length ? `Đã xoá ${ok}/${ids.length} · lỗi: ${failed.join(' · ')}` : `Đã xoá ${ok} dòng.`,
        failed.length ? 'error' : ''
      );
      await loadList();
    } finally {
      S().setBusy(false);
    }
  };

  const bulkDelete = async () => {
    if (!armBulk) {
      setArmBulk(true);
      return;
    }
    setArmBulk(false);
    await removeMany([...picked]);
    setPicked(new Set());
  };

  const remove = async (id) => {
    S().setBusy(true);
    S().setMessage('Đang xoá…');
    try {
      await callApi(`/notify?id=${encodeURIComponent(id)}&confirm=1`, { method: 'DELETE' });
      S().setMessage(`Đã xoá (id ${id}).`, '');
      await loadList();
    } catch (e) {
      S().setMessage(e.message, 'error');
    } finally {
      S().setBusy(false);
    }
  };

  const list = notiFiltered(notifications, filterValues);

  return (
    <main className="page items-start w-full">
      <div className="mx-auto w-full px-1">
        {}
        <Header icon="bell" title="Thông báo" sub="Dán body thông báo biến động số dư → bóc tách → lưu" />

        {}
        <SectionList>
          <Section
            id="settings"
            icon="gear"
            title="Cấu hình"
            first
            defaultExpanded={false}
            hint={
              <>
                Link xem một thông báo: <code>{(settings.effective_base_url || '') + (CFG.basePath || '') + '/noti/<id>'}</code>
                {settings.env_base_url ? (
                  <>
                    {' '}
                    · .env: <code>{settings.env_base_url}</code>
                  </>
                ) : null}
                {settings.error ? (
                  <>
                    <br />
                    <span className="text-skin-bad">Lỗi cấu hình: {settings.error}</span>
                  </>
                ) : null}
              </>
            }
          >
            <div className={GRID}>
              <div className="col-span-full">
                <label htmlFor="base-url">Gốc URL công khai</label>
                <input
                  id="base-url"
                  type="text"
                  autoComplete="off"
                  placeholder="https://dev.tkyt.vn"
                  value={baseUrlInput}
                  onChange={(event) => setBaseUrlInput(event.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <button
                type="button"
                className={ACTION_BTN}
                disabled={busy || undefined}
                onClick={saveSettings_}
              >
                <Icon name={ICON.done} /> Lưu URL
              </button>
            </div>

            {}
            <p className="m-0 mt-4 mb-1 text-[11.5px] font-semibold text-skin-muted">Bảng luật</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={`${SECOND_BTN} mt-0`}
                disabled={busy || undefined}
                title="Luật phân loại: regex → TransactionType"
                onClick={openRules}
              >
                <Icon name="tags" /> Luật phân loại
              </button>
              <button
                type="button"
                className={`${SECOND_BTN} mt-0`}
                disabled={busy || undefined}
                title="Chọn credit/debit theo app + regex nội dung/tài khoản"
                onClick={openCardTypes}
              >
                <Icon name="credit-card" /> Loại thẻ theo app
              </button>
              <button
                type="button"
                className={`${SECOND_BTN} mt-0`}
                disabled={busy || undefined}
                title="Rule chặn quảng cáo: app + body khớp → không lưu"
                onClick={openBlock}
              >
                <Icon name="ban" /> Chặn quảng cáo
              </button>
            </div>
          </Section>

          {}
          <Section id="filter" icon="filter" title="Lọc">
            {}
            <div id="filter-grid" className={GRID}>
              <Fields cells={filterCells} busy={busy} values={filterValues} onCell={setFilterValue} />
            </div>
          </Section>

          {}
          <Section id="summary" icon="chart-simple" title="Tổng kết">
            {!loaded ? (
              <p className="cf-ov-legend">Đang tải…</p>
            ) : !notifications.length ? (
              <p className="cf-ov-legend">Chưa có thông báo nào được lưu.</p>
            ) : !list.length ? (
              <p className="cf-ov-legend">Không có dòng nào khớp.</p>
            ) : (
              <NotiSummary rows={list} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
            )}
          </Section>

          {}
          <Section id="list" icon="table-list" title="Đã lưu">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <button
                type="button"
                className={`${ACTION_BTN} mt-0`}
                disabled={busy || undefined}
                title="Nạp lại dữ liệu bảng"
                aria-label="Nạp lại dữ liệu bảng"
                onClick={loadList}
              >
                <Icon name="arrows-rotate" /> Nạp lại
              </button>
              <button
                type="button"
                className={pickCls({ on: !balHidden })}
                aria-pressed={balHidden ? 'false' : 'true'}
                onClick={toggleBalance}
                title={balHidden ? 'Hiện số dư' : 'Che số dư'}
              >
                <Icon name={balHidden ? 'eye' : 'eye-slash'} /> {balHidden ? 'Hiện số dư' : 'Che số dư'}
              </button>
              {selectedDate ? (
                <SharedChartChip
                  icon="calendar-day"
                  label={`Đang lọc: ${fullDate(selectedDate)}`}
                  clearLabel="Bỏ lọc ngày"
                  onClear={() => setSelectedDate('')}
                />
              ) : null}
              {picked.size ? (
                <button
                  type="button"
                  className={
                    pickCls({ on: false }) + (armBulk ? ' border-skin-bad text-skin-bad bg-skin-bad-bg' : '')
                  }
                  onClick={bulkDelete}
                  disabled={busy || undefined}
                  title={armBulk ? 'Bấm lần nữa để xoá thật' : `Xoá ${picked.size} dòng đã chọn`}
                >
                  <Icon name={armBulk ? ICON.block : ICON.delete} />{' '}
                  {armBulk ? `Bấm lần nữa để XOÁ ${picked.size}` : `Xoá ${picked.size} dòng`}
                </button>
              ) : null}
              <span className="ml-auto text-[11.5px] text-skin-muted">
                số tiền <span className={AMT_POS}>xanh = tiền vào</span> ·{' '}
                <span className={AMT_NEG}>đỏ = tiền ra</span>
              </span>
            </div>

            {!loaded ? (
              <p className="cf-ov-legend">Đang tải…</p>
            ) : !notifications.length ? (
              <p className="cf-ov-legend">Chưa có thông báo nào được lưu.</p>
            ) : (
              <NotiTable
                rows={list}
                selectedDate={selectedDate}
                onEditCardType={editCardType}
                onSaved={loadList}
                balHidden={balHidden}
                picked={picked}
                onPick={onPick}
              />
            )}
          </Section>
        </SectionList>
      </div>
    </main>
  );
}
