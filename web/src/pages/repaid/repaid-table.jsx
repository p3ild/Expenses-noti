import { dueLabel, dueRank, money, pctOf } from '../../shared/format.js';
import { parseVNDate } from '../../../../scripts/core-engine/string-util.mjs';

import { recordState } from '../../../../scripts/core-engine/group-rows.mjs';
import { columnsOf } from '../../shared/records-table.js';

import { GD_EXTRA, GD_MAIN, splitCells } from '../../shared/table.js';
import { Icon, IconData } from '../../shared/ui/Icon.jsx';
import { Legend } from '../../shared/ui/Legend.jsx';

import { ColsTableView, toggleOff } from '../../shared/ui/ColsTable.jsx';
import { useColsOff } from '../../shared/ui/col-storage.js';

import { POP_SEC_BOX, POP_SEC_TITLE, POP_SUB, POP_TITLE } from '../../shared/ui/classes.js';

import { ICON } from '../../shared/actions.js';

import { MONEY_HELD, MONEY_IN, MONEY_OUT } from './repaid-tone.js';

import { REPAID_FIELD } from './repaid-stats.js';

import { Num } from '../../shared/ui/Num.jsx';

const IcoMustPay = () => <><Icon name="money-bill-1" /><Icon name="arrow-up" /></>;
const IcoPaid = () => <><Icon name="money-bill-1" /><Icon name="arrow-down" /></>;

const IcoUnpaid = () => <><Icon name="hand-holding-dollar" /><Icon name="arrow-up" /></>;

const PAID_LABEL = 'Đã thu';

const UNPAID_LABEL = 'Ứng trước';

const HELD_LABEL = 'Đang giữ';

function Line({ k, tone, children }) {
  return <span className={`gd-line gd-${k}${tone ? ` ${tone}` : ''}`}>{children}</span>;
}

export const EMPTY = 'mt-1.5 text-skin-accent text-[13px] font-semibold';

export const DUE = 'text-skin-date';
export const CARD = 'text-skin-card';

export const NOTE = 'text-[12px] font-normal';

export const HIDDEN_WRAP = 'mt-2 opacity-50';
export const HIDDEN_NOTE = 'm-0 mb-1 text-[11px] font-semibold text-skin-muted';

export const PAY_BTN = 'rp-pay-btn group block w-auto mt-1 px-[9px] py-[5px] bg-skin-bg border border-skin-line rounded-skin text-skin-accent text-[11px] font-semibold text-left hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink';

export const PAY_STATE = 'rp-pay-btn group block w-auto mt-1 px-[9px] py-[5px] bg-skin-fill border border-dashed border-skin-line rounded-skin text-[11px] font-semibold text-left text-skin-muted cursor-pointer hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink';
export const PAY_WHO = `block ${CARD} group-hover:text-inherit`;
export const PAY_GD = `block ${CARD} group-hover:text-inherit`;
export const PAY_DO = 'block';
export { Num };

function isPaidPeriod(s) {
  const rows = (s && s.records) || [];
  return rows.length > 0 && !rows.some((x) => recordState(x, REPAID_FIELD) === 'debt');
}

function PayCell({ s, busy = null }) {
  const rows = (s && s.records) || [];
  const r = rows[0];
  if (!r || !r.id) return null;
  const who = <span className={PAY_WHO}><Num>{r.card_product}</Num> · <Num>{r.card_holder}</Num></span>;

  const gdShown = s.gd || 0;
  const gdAll = gdShown + (s.hidden?.length || 0);
  const gd = <span className={PAY_GD}><Icon name="file-invoice" /><Num>{gdAll > gdShown ? `${gdShown} GD trên ${gdAll} GD` : `${gdShown} GD`}</Num></span>;
  if (rows.some((x) => recordState(x, REPAID_FIELD) === 'debt')) {
    return (
      <button type="button" className={PAY_BTN} data-id={r.id} disabled={busy === r.id || undefined}>
        {who}{gd}
        {}
        <span className={PAY_DO}>
          {busy === r.id
            ? <><Icon name={ICON.busy} />Đang xem trước…</>
            : <><Icon name="credit-card" />Thanh toán</>}
        </span>
      </button>
    );
  }

  const paid = rows.map((x) => String(x[REPAID_FIELD] ?? '').trim()).filter(Boolean)
    .sort((a, b) => (+parseVNDate(a) || 0) - (+parseVNDate(b) || 0)).pop() || '';
  const bu = rows.some((x) => recordState(x, REPAID_FIELD) === 'bu');

  return (
    <button type="button" className={PAY_STATE} data-id={r.id} disabled={busy === r.id || undefined}>
      {who}{gd}
      <span className={PAY_DO}>
        {busy === r.id
          ? <><Icon name={ICON.busy} />Đang xem trước…</>
          : <><Icon name="check-double" />Đã thanh toán<Num>{paid ? ` ${paid}` : ''}</Num></>}
      </span>
      {bu
        ? <span className={PAY_DO}><Icon name="hand-holding-dollar" />{UNPAID_LABEL} <Num>{money(s.unpaid || 0)}</Num></span>
        : <span className={PAY_DO}><Icon name={ICON.done} />Đã thu đủ</span>}
    </button>
  );
}

const COLS = [
  { code: 'due', label: 'Hạn thanh toán · Số ngày còn lại' },
  { code: 'pay', label: 'Loại thẻ · chủ thẻ · GD' },
  { code: 'money', label: `${PAID_LABEL} · Phải trả · ${UNPAID_LABEL} · Phí` },
];

const rpHead = (cell) => ({
  due: [{ k: 'date', tone: DUE, node: <><Icon name="calendar-day" />Hạn thanh toán</> },
    { k: 'date', tone: DUE, node: <><Icon name="calendar-days" />Số ngày còn lại</> }],
  pay: [{ k: 'text', tone: CARD, node: <><Icon name="credit-card" />Loại thẻ · chủ thẻ</> },
    { k: 'text', tone: CARD, node: <><Icon name="file-invoice" />GD</> }],
  money: [{ k: 'money', tone: MONEY_IN, node: <><IcoPaid />{PAID_LABEL}</> },
    { k: 'money', tone: MONEY_OUT, node: <><IcoMustPay />Phải trả</> },
    { k: 'money', tone: MONEY_OUT, node: <><IcoUnpaid />{UNPAID_LABEL}</> },
    { k: 'money', node: <><Icon name="coins" />Phí</> }],
}[cell[0].code] || []);

function RowCells({ it, cells, off, busy }) {
  const { s } = it;

  const note = isPaidPeriod(s) ? '' : dueLabel(s.key);
  return cells.map((cell) => {
    const key = cell[0].code;

    if (off.has(key)) return <td key={key} className="cf-col-off" />;
    return (
      <td key={key}>
        {key === 'due' ? (
          <>
            <Line k="date" tone={DUE}><Icon name="calendar-day" /><Num>{it.dueText}</Num></Line>
            {note
              ? <Line k="date" tone={DUE}><Icon name="calendar-days" /><span className={NOTE}><Num>{note}</Num></span></Line>
              : null}
          </>
        ) : null}
        {key === 'pay' ? <PayCell s={s} busy={busy} /> : null}
        {key === 'money' ? (
          <>
            <Line k="money" tone={MONEY_OUT}><IcoMustPay /><Num>{money(s.total)}</Num></Line>
            <Line k="money" tone={MONEY_IN}><IcoPaid /><Num>{money(s.paid)}</Num></Line>
            {}
            <Line k="money"><Icon name="coins" />Phí <Num>{`${money(s.fee || 0)}${pctOf(s.fee_pct)}`}</Num></Line>
          </>
        ) : null}
      </td>
    );
  });
}

export function rpDetail(it, cols) {
  const { s, g } = it;
  const gdAll = (s.gd || 0) + (s.hidden?.length || 0);
  return {
    eyebrowIcon: <IconData name="file-invoice" />,
    eyebrow: 'Giao dịch của kì',

    hero: (
      <>
        <b className={POP_TITLE}><Num>{it.dueText || g.name}</Num></b>
        <span className={`${POP_SUB} ${MONEY_OUT}`}>
          <IcoMustPay />Phải trả <Num>{money(s.total || 0)}</Num>
        </span>
      </>
    ),
    body: [
      <section key="gd" className={POP_SEC_BOX}>
        <h5 className={POP_SEC_TITLE}>
          <IconData name="file-invoice" />
          {`${gdAll} GD trong kì`}
        </h5>
        <ColsTableView cols={cols} cells={splitCells(cols, ['subject', 'transaction_type'])}
          rows={s.records || []} keep={GD_MAIN} more={GD_EXTRA} dropOff />
        {}
        {s.hidden?.length ? (
          <div className={HIDDEN_WRAP}>
            <p className={HIDDEN_NOTE}>
              <IconData name="check-double" />
              {`${s.hidden.length} GD đã thanh toán thẻ — kì còn dở, không tính vào tiền của kì`}
            </p>
            <ColsTableView cols={cols} cells={splitCells(cols, ['subject', 'transaction_type'])}
              rows={s.hidden} keep={GD_MAIN} more={GD_EXTRA} dropOff />
          </div>
        ) : null}
      </section>,
    ],
  };
}

export function itemsOf(groups) {
  const items = [];
  groups.forEach((g, i) => {
    const subs = (g.sub || []).length ? g.sub : [g];
    subs.forEach((s, j) => items.push({
      g, s, id: `rp-detail-${i}-${j}`, rank: dueRank(s.key), dueText: (g.sub || []).length ? s.key : '',
    }));
  });
  items.sort((a, b) => (a.rank[0] - b.rank[0]) || (a.rank[1] - b.rank[1]));
  return items;
}

export function rowsOf(groups) {
  return groups.flatMap((g) => ((g.sub || []).length ? (g.sub || []).flatMap((s) => s.records || []) : (g.records || [])));
}

export function RepaidTable({ json, columns, days = null, cols: preset = null, busy = null }) {

  const [tableOff, setTableOff] = useColsOff('repaid-period');
  const groups = (json && json.groups) || [];
  const filter = (json && json.filter) || [];

  const applied = filter.length
    ? [`Lọc: ${filter[0]}`, ...filter.slice(1)]
    : ['Lọc: (không có điều kiện)'];
  if (days !== null) applied.push(`chỉ GD quá hạn / đến hạn trong ${days} ngày tới`);

  if (!groups.length) {
    return (
      <>
        <Legend parts={applied} />
        <p className={EMPTY}><IconData name={ICON.empty} />Không có giao dịch nào chưa thanh toán thẻ khớp điều kiện</p>
      </>
    );
  }

  const all = rowsOf(groups);
  const cols = preset || columnsOf(columns, all);

  const items = itemsOf(groups);

  return (
    <>
      <Legend parts={applied} />
      {}
      <ColsTableView
        cols={COLS}
        cells={COLS}
        rows={items}
        off={tableOff}
        onFlip={(key) => setTableOff((s) => toggleOff(s, key))}
        head={rpHead}
        render={(it, cells, off) => (
          <RowCells it={it} cells={cells} off={off} busy={busy} />
        )}
        detail={(it) => rpDetail(it, cols)}
      />
      <Legend
        collapsible
        parts={[
          'mỗi dòng = một kì (thẻ × hạn thanh toán), MỖI Ô NHIỀU DÒNG (icon đứng trước, chữ ở hàng nhãn)',
          <><IconData name="calendar-days" />số ngày còn lại = hạn thanh toán − hôm nay (kì không đọc được hạn thì không bày dòng ấy; kì ĐÃ thanh toán thẻ cũng không bày — hết việc thì hết đếm ngược; ngày của nhiều kì không cộng lại được nên không có số tổng)</>,
          <><IcoMustPay /> phải trả = Σ số tiền của các GD CHƯA trả thẻ (đã trả thẻ rồi thì không còn gì phải trả)</>,
          <>GD chỉ có tiền trả (số gốc rỗng) = tiền được phép tiêu → <IcoMustPay /> tính ÂM, <IcoPaid /> tính DƯƠNG</>,
          <><IcoPaid /> {PAID_LABEL.toLowerCase()} = Σ số tiền của các GD đã trả — số ĐÃ gồm <IconData name="coins" />phí (server tính)</>,
          <><IconData name="coins" />phí in kèm <b>(x%)</b> = Σ phí ÷ Σ số gốc của những dòng ĐÃ phát sinh phí (server tính) — kì chưa dòng nào có phí thì không có vế ấy</>,
          <><IcoUnpaid /> {UNPAID_LABEL.toLowerCase()} = Σ số tiền của các GD ĐÃ trả thẻ mà CHƯA thu — phần mình phải lấy TIỀN CỦA MÌNH ra trả ngân hàng trong khi đối tượng còn nợ (server tính; số tổng ở khối Tổng kết)</>,

          <>tự tiêu (subject LÀ chủ thẻ) KHÔNG vào <IcoPaid />đã thu lẫn <IcoUnpaid />{UNPAID_LABEL.toLowerCase()}: khoản đó tự tất toán lúc tiêu — số tổng ở card "Tự tiêu" của khối Tổng kết, không cộng vào "đang giữ" (server tính)</>,
          <><IconData name="briefcase" />{HELD_LABEL.toLowerCase()} = {PAID_LABEL.toLowerCase()} − {UNPAID_LABEL.toLowerCase()} tính theo TỪNG THẺ: thẻ còn nợ góp đã thu − ứng trước, thẻ đã tất toán ngân hàng góp −ứng trước (phần đã thu của nó đã ra khỏi tay, còn khoản ứng trước thì chưa ai trả lại) — con số chốt, số to ở card "Đang giữ" của khối Tổng kết (server tính)</>,
          <>MỘT dòng một MÀU. Cột TIỀN: màu là CHIỀU tiền — <span className={MONEY_OUT}><IcoMustPay />phải trả · <IcoUnpaid />ứng trước = RA khỏi ví (đỏ)</span>, <span className={MONEY_IN}><IcoPaid />đã thu = VÀO ví (xanh)</span>, <span className={MONEY_HELD}><Icon name="briefcase" />đang giữ = số CHỐT (vàng, ở khối Tổng kết)</span>; <IconData name="coins" />phí và <IconData name="bag-shopping" />tự tiêu để màu chữ thường — cả hai đều NẰM TRONG một cột khác (phí trong "đã thu", tự tiêu trong "phải trả"/"đã thu" tuỳ trạng thái thẻ), tô màu là dựng thêm một chiều tiền</>,
          <>HAI CỘT ĐẦU: màu là LOẠI thông tin — <span className={DUE}><Icon name="calendar-day" />ngày (hạn thanh toán · còn mấy ngày)</span> xanh dương, <span className={CARD}><Icon name="credit-card" />thẻ · sổ (loại thẻ · chủ thẻ · số GD)</span> tím; hàng nhãn và thân bảng cùng một màu, icon ăn theo chữ của dòng</>,
          'ba dòng tiền của mỗi kì in cả khi 0₫ ("0₫" là câu trả lời, không phải ô trống)',
          'ô hai: kì CHƯA trả thẻ là NÚT trả thẻ (ba dòng: thẻ',
          <>chủ thẻ / số GD (<b>n GD trên m GD</b> = n dòng còn phải làm trên m dòng của cả kì, kì điền dở mới có vế thứ hai) / 💳 xem trước rồi ghi), kì ĐÃ trả thẻ thì dòng VẪN nằm trong danh sách, ô hai là khối XÁM viền đứt (<IconData name="check-double" />đã thanh toán ngày nào</>,
          <><IconData name="hand-holding-dollar" />còn ứng trước bao nhiêu, hoặc <IconData name={ICON.done} />đã thu đủ) — khối xám đó RÀ CHUỘT VÀO LÀ XANH VÀ BẤM ĐƯỢC: mở hộp xem trước của kì để SỬA ngày, hay xoá trắng ô ngày của dòng mà trả kì về chưa thanh toán</>,
          'số tổng của cả view (đang giữ · đã thu · phải trả · ứng trước · tự tiêu · phí kèm % phí · quy mô) ở khối Tổng kết phía trên — bảng chỉ nói việc của từng kì',
          'bấm vào dòng để xem GD của kì đó',
          'thứ tự dòng: kì CHƯA quá hạn trước (hôm nay rồi còn 1, còn 2… ngày), sau đó kì ĐÃ quá hạn (quá 1, quá 2… ngày); kì không đọc được hạn nằm cuối',
          <><IconData name="check-double" />kì CÒN DỞ: GD đã thanh toán thẻ của kì đó vẫn nằm dưới bảng GD ở dạng MỜ (không tính vào tiền của kì) — biết kì đã điền được phần nào</>,
        ]}
      />
    </>
  );
}
