import {
  fuzzyMatchAll,
  foldCase,
  normText,
  normalizeDate,
  parseMoney,
  parseVnd,
  parseVNDate,
} from '../../../scripts/core-engine/string-util.mjs';

import { money } from './format.js';

import { COLORS } from './icons.js';

import { ICON } from './actions.js';

export const ACTION = {
  create: { icon: ICON.create, label: 'TẠO GD MỚI' },
  payback: { icon: ICON.payback, label: 'TRẢ NỢ 1 GD' },
  update: { icon: ICON.update, label: 'SỬA THÔNG TIN' },
  delete: { icon: ICON.delete, label: 'XOÁ GD' },
};

export function actionFromQuery(search) {
  const q = new URLSearchParams(String(search || ''));
  const action = q.get('action') || '';
  return Object.hasOwn(ACTION, action) ? action : null;
}

export function gdUrl({ path, action, table = '', focus = false, ids = [], listingOnly = false }) {
  const parts = [`action=${encodeURIComponent(action)}`];
  if (focus) parts.push('focus=1');
  if (table) parts.push(`table=${encodeURIComponent(table)}`);
  if (ids.length) parts.push(`id=${encodeURIComponent(ids.join(','))}`);
  if (listingOnly) parts.push('listingOnly=1');
  return `${path}?${parts.join('&')}`;
}

export function moneyCell(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/[a-zA-Z]/.test(s)) return s;
  return String(parseVnd(s)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export const isMoney = (s) =>
  /^[\d.,]+(m|tr|k)?$/.test(
    String(s ?? '')
      .trim()
      .toLowerCase()
  );

export function isoOf(sheet) {
  const s = String(sheet ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
}

const TEXT_KINDS = { text: 1 };

const same = (a, b) => normText(a) === normText(b);

const T = {
  ico: (icon, color) => (color ? { icon, color } : { icon }),
  data: (icon) => ({ icon, data: true }),
  text: (text) => ({ text }),
  strong: (strong) => ({ strong }),
  br: { br: true },
};

export function checkCell(field, raw, values) {
  const st = checkBase(field, raw);
  const hint = feeHint((field || {}).code, values, raw);
  if (!hint) return st;
  const parts = st.parts.length ? [...st.parts, T.br, ...hint] : hint;
  return { ...st, parts };
}

function checkBase(field, raw) {
  const value = String(raw ?? '').trim();
  const f = field || {};

  const at = (level, parts, extra = {}) => ({ level, parts, ...extra });

  if (!value) {
    if (f.auto) return at('info', [T.data('gear'), T.text('để trống = máy tự tính')]);

    if (f.kind === 'date') return at('info', [T.data('gear'), T.text('để trống = hôm nay')]);

    if (f.required) return at('bad', []);
    return at('', []);
  }

  if (f.kind === 'catalog') {
    const values = f.values || [];
    if (values.some((v) => same(v, value)))
      return at('ok', [T.ico(ICON.done, COLORS.ok), T.text(`đúng dm: ${value}`)]);

    const near = fuzzyMatchAll(value, values);
    if (near.length === 1)
      return at(
        'warn',
        [T.ico('triangle-exclamation', COLORS.warn), T.text(`dm ghi là “${near[0]}” — bấm để dùng`)],
        { options: near }
      );
    if (near.length > 1)
      return at(
        'warn',
        [T.ico('triangle-exclamation', COLORS.warn), T.text(`${near.length} khả năng trong dm:`)],
        { options: near.slice(0, 8) }
      );
    return at(
      'bad',
      [T.ico(ICON.block, COLORS.bad), T.text(`“${value}” không có trong ${f.ref || 'dm'} — engine sẽ CHẶN`)],
      { options: values.slice(0, 8) }
    );
  }

  if (f.kind === 'date') {
    const vn = normalizeDate(value);
    return parseVNDate(vn) !== null
      ? at('ok', [T.ico(ICON.done, COLORS.ok), T.text(vn)])
      : at('bad', [T.ico(ICON.block, COLORS.bad), T.text('ngày không hợp lệ — chọn từ lịch')]);
  }

  if (f.kind === 'money') {
    if (value.toLowerCase() === 'all' && f.code === 'payment_amount')
      return at('ok', [T.ico(ICON.done, COLORS.ok), T.text('“all” = trả hết gốc còn lại')]);
    return isMoney(value)
      ? at('ok', [T.ico(ICON.done, COLORS.ok), T.text(money(value))])
      : at('bad', [
          T.ico(ICON.block, COLORS.bad),
          T.text('tiền chỉ gồm chữ số (có thể dấu chấm), hoặc 80m / 800k'),
        ]);
  }

  if (f.kind === 'checkbox') {
    const parts =
      value === 'x'
        ? [T.ico(ICON.done, COLORS.ok), T.text('x')]
        : [T.ico('triangle-exclamation', COLORS.warn), T.text('ô Ẩn chỉ nhận “x”')];
    return at(value === 'x' ? 'ok' : 'warn', parts);
  }

  if (TEXT_KINDS[f.kind] && (f.values || []).length) {
    const values = f.values;

    const hit = values.find((v) => foldCase(v) === foldCase(value));
    if (hit) {
      return hit === String(value).trim()
        ? at('ok', [T.ico(ICON.done, COLORS.ok), T.text('đã có trên sổ')])
        : at(
            'warn',
            [T.ico('triangle-exclamation', COLORS.warn), T.text(`sẽ ghi là “${hit}” (khác hoa/thường)`)],
            { options: [hit] }
          );
    }
    const near = fuzzyMatchAll(value, values);
    if (near.length)
      return at('info', [T.ico('magnifying-glass'), T.text(`${near.length} giá trị đã có trên sổ:`)], {
        options: near.slice(0, 8),
      });
    return at('info', [T.data('sparkles'), T.text('chưa có trên sổ — vẫn ghi được')], {
      options: values.slice(0, 8),
    });
  }

  return at('ok', []);
}

const pctText = (n) => `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;

export function feeHint(code, values, raw) {
  const v = values || {};
  const value = String(raw ?? '').trim();
  if (!value || !/^(payment_amount|fee_amount|fee_percent|expected_refund|actual_refund|profit)$/.test(code))
    return null;

  const amount = parseMoney(v.amount);
  const paidTyped = parseMoney(value);

  const paidNow = String(v.payment_amount ?? '').trim();
  const paidKnown = paidNow && isMoney(paidNow) && paidNow.toLowerCase() !== 'all';
  const feeFromFields =
    parseMoney(v.fee_amount) || (amount && paidKnown ? Math.max(0, amount - parseMoney(paidNow)) : 0);

  if (code === 'payment_amount') {
    if (!amount || value.toLowerCase() === 'all' || !isMoney(value)) return null;
    const fee = amount - paidTyped;
    return fee <= 0
      ? [T.data('receipt'), T.text('không có phí — % Trừ = 0')]
      : [T.data('receipt'), T.text('gợi ý % Trừ ≈ '), T.strong(pctText((fee / amount) * 100))];
  }

  if (code === 'fee_amount') {
    if (!amount || !isMoney(value)) return null;
    return [T.data('receipt'), T.text('gợi ý % Trừ ≈ '), T.strong(pctText((paidTyped / amount) * 100))];
  }

  if (code === 'fee_percent') {
    const pct = Number(value.replace(',', '.'));
    if (!amount || Number.isNaN(pct) || pct < 0) return null;
    const fee = Math.round((amount * pct) / 100);
    return [T.data('money-bill-transfer'), T.text('gợi ý Tiền trả ≈ '), T.strong(money(amount - fee))];
  }

  if (code === 'expected_refund' || code === 'actual_refund') {
    if (!isMoney(value)) return null;
    const fee = parseMoney(v.fee_amount) || feeFromFields;
    if (!fee) return null;
    return [
      T.data('receipt'),
      T.text('phí '),
      T.strong(money(fee)),
      T.text(' · '),
      T.data('coins'),
      T.text('lợi nhuận ≈ '),
      T.strong(money(paidTyped - fee)),
    ];
  }

  if (code === 'profit') {
    const actual = String(v.actual_refund ?? '').trim();
    const hasActual = actual && isMoney(actual);
    const refund = hasActual ? parseMoney(actual) : parseMoney(v.expected_refund);
    const fee = parseMoney(v.fee_amount);
    if (!refund || !fee) return null;
    return [
      T.data('coins'),
      T.text(`máy tính: hoàn ${hasActual ? 'thực' : 'dự kiến'} − phí ≈ `),
      T.strong(money(refund - fee)),
    ];
  }

  return null;
}

const MSG_DA = 'gd-msg min-h-4 mt-1 mb-0 text-[11.5px] font-normal leading-[1.4]';
const MSG_INK = {
  ok: 'text-skin-accent',
  warn: 'text-skin-warn',
  bad: 'text-skin-bad',
  info: 'text-skin-muted',
  loading: 'text-skin-muted',
};
export const msgCls = (level = 'info') =>
  `${MSG_DA} ${MSG_INK[level] ? level : 'info'} ${MSG_INK[level] || MSG_INK.info}`;

export const PAYBACK_HINT =
  'Mặc định lọc dòng CHƯA trả và do BÊN THỨ 3 tiêu — chip Trạng thái trả: Tất cả / chưa trả / đã trả · chip Người tiêu: Tất cả / tự tiêu / bên thứ 3. Bảng xếp theo NGÀY TRẢ. Bấm một dòng trong bảng → hộp trả nợ mở ra. Tiền trả gõ “all” = trả hết gốc còn lại (máy tự tính), ngày trả trống = hôm nay.';

export const EVENT_HINT = {
  create: {
    parts: [
      T.ico(ICON.done, COLORS.ok),
      T.text('Ghi 1 dòng MỚI ngay dưới dòng cuối. Ngày trống = hôm nay; id do máy sinh.'),
    ],
    cls: msgCls('info'),
  },
  payback: {
    parts: [
      T.ico(ICON.done, COLORS.ok),
      T.text('Đang lọc dòng CHƯA trả do bên thứ 3 tiêu — bấm ? ở khối “Chọn dòng trên sổ” để xem đủ luật.'),
    ],
    cls: msgCls('info'),
  },
  update: {
    parts: [
      T.ico(ICON.done, COLORS.ok),
      T.text(
        'Sửa 1 dòng: bấm dòng ở bước 3 → hộp sửa mở ra, đổi ô cần đổi — chỉ ô ĐÃ ĐỔI được ghi, các ô khác giữ nguyên.'
      ),
    ],
    cls: msgCls('info'),
  },
  delete: {
    parts: [
      T.ico('triangle-exclamation', COLORS.warn),
      T.text(
        'Xoá hẳn dòng khỏi sheet — KHÔNG hoàn tác được. Xem kỹ popup cho chắc đúng dòng rồi mới bấm xoá.'
      ),
    ],
    cls: msgCls('warn'),
  },
};

export const tableLoading = () => ({ parts: [T.text('Đang đọc sổ…')], cls: msgCls('loading') });
export const tableError = (message) => ({
  parts: [T.ico(ICON.block, COLORS.bad), T.text(String(message))],
  cls: msgCls('bad'),
});

export function tableOkay(table, fields) {
  const list = fields || [];
  const dm = list.filter((f) => f.kind === 'catalog');
  const dmCount = dm.reduce((n, f) => Math.max(n, f.values.length), 0);
  const text =
    `${table} · ${list.length} ô · ${list.filter((f) => f.required).length} ô bắt buộc` +
    (dm.length ? ` · ${dm.map((f) => `${f.label} theo ${f.ref}`).join(', ')} (${dmCount} giá trị)` : '');
  return { parts: [T.ico(ICON.done, COLORS.ok), T.text(text)], cls: msgCls('ok') };
}

export function pickedMsg(row, { action, fields = [] } = {}) {
  const payLabel = fields.find((f) => f.code === 'payment_date')?.label;
  const paidOn = action === 'payback' ? String(row?.cells?.[payLabel] || '').trim() : '';
  const parts = [T.ico('thumbtack'), T.text(`Đã chọn dòng ${row?.row ?? ''} · id ${row?.id}`)];
  if (action === 'payback') parts.push(T.text(' — nhập tiền trả trong hộp'));
  if (paidOn) {
    parts.push(
      T.text(' · '),
      T.ico('triangle-exclamation', COLORS.warn),
      T.text(`dòng ĐÃ trả ngày ${paidOn} — form điền sẵn đúng dòng này; đổi ô nào là sửa ô đó`)
    );
  }
  return { parts, cls: msgCls(paidOn ? 'warn' : 'ok') };
}

export const pickedNone = (action = '') =>
  action === 'create' ? { parts: [T.text('Tạo GD mới — không cần chọn dòng.')], cls: msgCls('info') } : null;

export function step3Hidden({ action = 'create', focus = false, listingOnly = false } = {}) {
  if (listingOnly) return true;
  if (focus) return action !== 'create';
  return action === 'update' || action === 'payback';
}

const PAYBACK_CELLS = ['payment_date', 'payment_amount'];

const HAND_EDITABLE = ['payment_date', 'payment_amount'];
export function lockedCell(field, action) {
  return Boolean(field && field.fillback && action === 'update' && !HAND_EDITABLE.includes(field.code));
}

export function cellsFor(fields, action) {
  const all = (fields || []).filter((f) => f.code !== 'id' && f.code !== 'hide');
  if (action === 'delete') return { main: [], advanced: [] };
  if (action === 'payback') {
    return {
      main: all.filter((f) => PAYBACK_CELLS.includes(f.code)),
      advanced: all.filter((f) => !PAYBACK_CELLS.includes(f.code)),
    };
  }
  return {
    main: all.filter((f) => f.required && !f.auto),
    advanced: all.filter((f) => !(f.required && !f.auto)),
  };
}

export function prefilled(fields, baseline, action = 'update', today = '') {
  const values = {};
  for (const f of fields || []) values[f.code] = baseline?.[f.code] ?? '';
  if (action !== 'update') {
    const { main } = cellsFor(fields, action);
    for (const f of main)
      if (f.kind === 'date' && !String(values[f.code] ?? '').trim()) values[f.code] = today;
  }
  return values;
}

export function changedOf(fields, values, baseline, action = 'update') {
  const cells = values || {};
  const base = baseline || {};
  const out = {};
  for (const f of fields || []) {
    if (!(f.code in cells)) continue;
    const raw = String(cells[f.code] ?? '').trim();
    const before = base[f.code] ?? '';

    if (!raw && action === 'update' && before && !f.required) out[f.code] = '';
    if (!raw) continue;
    const value =
      f.kind === 'date'
        ? normalizeDate(raw)
        : f.kind === 'money' && raw.toLowerCase() !== 'all'
          ? moneyCell(raw)
          : raw;
    const same = f.kind === 'date' ? isoOf(value) === isoOf(before) : value === before;
    if (same && !(action === 'payback' && PAYBACK_CELLS.includes(f.code))) continue;
    out[f.code] = value;
  }
  return out;
}

export function previewReady(pv) {
  const items = (pv && pv.items) || [];
  return (
    items.length > 0 &&
    items.every((i) => !i.error && !(i.missing || []).length && !Object.keys(i.select || {}).length)
  );
}
