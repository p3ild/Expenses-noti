import { useRef, useState } from 'react';
import { openPopup } from '../../shared/popup.js';
import { ICON } from '../../shared/actions.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { HINT, POP_FORM } from '../../shared/ui/classes.js';

const cfg = () => (typeof window === 'undefined' ? {} : window.APP_CONFIG || {});

async function callRules(method, body, suffix = '') {
  const response = await fetch(`${cfg().ApiPath || '/api'}/notify/rules${suffix}`, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) {
    window.location.href = `${cfg().LoginPath || '/'}?next=${encodeURIComponent(window.location.pathname)}`;
    throw new Error('cần đăng nhập');
  }
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { error: text }; }
  if (!response.ok) throw new Error(json.error || `HTTP ${response.status}`);
  return json;
}

export async function openNotiRules({ typeHints = [], onSaved = null } = {}) {
  const data = await callRules('GET');
  const rules = Array.isArray(data.rules) ? data.rules : [];

  const holder = { rows: rules.map(toRow) };
  const hints = [...new Set([
    ...rules.map((r) => r.transaction_type).filter(Boolean),
    ...typeHints.map((t) => String(t ?? '').trim()).filter(Boolean),
  ])].sort((a, b) => a.localeCompare(b, 'vi'));

  await openPopup({
    eyebrowIcon: <Icon name="tags" />,
    eyebrow: 'Luật phân loại',
    hero: `Nội dung → TransactionType`,

    wide: true,
    body: (
      <RulesEditor
        initial={holder.rows}
        hints={hints}
        error={data.error || ''}
        onChange={(rows) => { holder.rows = rows; }}

      />
    ),
    actions: [
      { label: 'Huỷ', value: 'cancel' },
      { icon: <Icon name={ICON.reload} />, label: 'Chạy dòng trống', value: 'apply' },
      { icon: <Icon name={ICON.done} />, label: 'Lưu', value: 'save' },
    ],

    run: async (chosen) => {
      if (chosen === 'apply') {
        const out = await callRules('POST', null, '/apply');
        await onSaved?.(null);
        return {
          ok: true,
          message: `Điền dòng trống theo luật đã lưu: ${out.changed ?? 0} dòng, ${out.unchanged ?? 0} giữ nguyên.`,
        };
      }
      if (chosen !== 'save') return null;
      const saved = await saveRulesNow(holder.rows);
      const out = await callRules('POST', null, '/apply');
      await onSaved?.(saved);
      return {
        ok: true,
        message: `Đã lưu ${saved.saved ?? holder.rows.length} luật · điền dòng trống: `
          + `${out.changed ?? 0} dòng, ${out.unchanged ?? 0} giữ nguyên.`,
      };
    },
  });
}

function saveRulesNow(rows) {
  const payload = (rows || [])
    .map((r) => ({ match: String(r.match ?? '').trim(), transaction_type: String(r.type ?? '').trim() }))
    .filter((r) => r.match || r.transaction_type);
  return callRules('PUT', { rules: payload });
}

const toRow = (r) => ({ match: String(r.match ?? ''), type: String(r.transaction_type ?? '') });

const regexOk = (s) => {
  if (!String(s).trim()) return true;
  try { new RegExp(s, 'i'); return true; } catch { return false; }
};

const GRID = 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 items-center';
const HEAD = 'text-[11px] font-semibold text-skin-muted';

const ROW_DEL = 'inline-flex items-center justify-center w-7 h-7 mt-0 p-0 cursor-pointer'
  + ' rounded-skin-pill border border-skin-line bg-skin-bg text-skin-muted leading-none'
  + ' hover:bg-skin-bad-bg hover:border-skin-bad hover:text-skin-bad'
  + ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skin-accent';

const BAD = 'border-skin-bad focus:outline-skin-bad-ring';

const ROW = 'flex items-baseline gap-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border'
  + ' border-skin-line bg-skin-bg cursor-pointer text-[13px]'
  + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink';

const ROW_ON = 'flex items-baseline gap-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border'
  + ' border-skin-accent bg-skin-accent-bg cursor-pointer text-[13px]';
const RULE_VAL = 'font-mono text-[13px] text-skin-accent';
const ARROW = 'ml-auto text-skin-muted text-[11px]';

export function RulesEditor({ initial, hints, error, onChange }) {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState(null);
  const listId = useRef(`noti-rule-types-${Math.random().toString(36).slice(2, 8)}`).current;

  const commit = (next) => { setRows(next); onChange(next); };
  const edit = (i, key, value) => commit(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const remove = (i) => { commit(rows.filter((_, j) => j !== i)); setEditing(null); };

  const add = () => { const next = [...rows, { match: '', type: '' }]; commit(next); setEditing(next.length - 1); };

  const cur = editing === null ? null : (rows[editing] || {});

  return (
    <div className={`${POP_FORM} pb-3`}>
      {error ? (
        <p className="m-0 mb-2 rounded-skin border border-skin-warn-line bg-skin-warn-bg p-2 text-[12px]">
          <Icon name="triangle-exclamation" /> File luật đang có lỗi (đã bỏ qua khi đọc): {error}
          {' '}— Lưu bảng dưới đây sẽ ghi đè cả file, xoá luôn phần hỏng.
        </p>
      ) : null}

      <p className={HINT}>
        Rule <b>đầu tiên khớp</b> là rule thắng — dòng trên cùng mạnh nhất. Bấm một rule để sửa ở
        dưới; regex so với nội dung đã bóc tách (không phân biệt hoa/thường).
      </p>

      <div className="mt-2">
        {rows.length === 0 ? (
          <p className="m-0 py-1 text-[12.5px] text-skin-muted">Chưa có luật nào — bấm “Thêm luật”.</p>
        ) : null}
        {rows.map((r, i) => (
          <button
            key={i}
            type="button"
            className={`${i === editing ? ROW_ON : ROW} ${i ? 'mt-1' : ''}`}
            title="Sửa rule này"
            aria-pressed={i === editing ? 'true' : 'false'}
            onClick={() => setEditing(i)}
          >
            <span className="text-skin-muted text-[11px] tabular-nums w-4">{i + 1}</span>
            <span className={RULE_VAL}>{r.match || '(rỗng = mọi nội dung)'}</span>
            <span className="text-skin-muted text-[12px]">→</span>
            <span className="font-semibold">{r.type || '(chưa có loại)'}</span>
            <span className={ARROW}>{r.match && !regexOk(r.match) ? '⚠ regex sai' : 'Sửa ▸'}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="w-auto mt-2.5 py-1 px-2.5 bg-skin-bg border border-dashed border-skin-line
          text-skin-muted text-[12px] cursor-pointer hover:bg-skin-hover-bg hover:text-skin-hover-ink"
        onClick={add}
      >
        <Icon name={ICON.create} /> Thêm luật
      </button>

      {}
      {editing !== null ? (
        <section className="mt-3 pt-2.5 border-t border-skin-fill-hover">
          <div className="flex items-center gap-2 mb-1">
            <p className="m-0 text-[12.5px] font-semibold text-skin-ink">Sửa rule {editing + 1}</p>
            <button type="button" className={ROW_DEL} title="Xoá rule này" aria-label="Xoá rule này"
              onClick={() => remove(editing)}>
              <Icon name={ICON.delete} />
            </button>
            <button
              type="button"
              className="ml-auto w-auto mt-0 py-1 px-2.5 bg-skin-bg border border-skin-line
                text-skin-muted text-[12px] font-semibold cursor-pointer rounded-skin-pill
                hover:bg-skin-hover-bg hover:text-skin-hover-ink"
              onClick={() => setEditing(null)}
            >
              <Icon name="xmark" /> Đóng
            </button>
          </div>
          {}
          <label htmlFor="rule-match">Input (regex)</label>
          <input
            id="rule-match"
            type="text"
            className={`font-mono text-[13px] mt-0 ${regexOk(cur.match) ? '' : BAD}`}
            value={cur.match ?? ''}
            placeholder="\\stt\\s"
            spellCheck={false}
            aria-invalid={regexOk(cur.match) ? undefined : true}
            title="Regex JavaScript, so với nội dung thông báo (trống = mọi nội dung)"
            onChange={(e) => edit(editing, 'match', e.target.value)}
          />
          <label htmlFor="rule-type" className="mt-2">TransactionType</label>
          <input
            id="rule-type"
            type="text"
            className="text-[13px] mt-0"
            value={cur.type ?? ''}
            list={listId}
            placeholder="thanh toán thẻ"
            onChange={(e) => edit(editing, 'type', e.target.value)}
          />
          <p className={HINT}>Regex trống = áp cho mọi nội dung. Gõ một TransactionType mới = tạo loại mới.
            Lưu/Chạy dòng trống chỉ điền các dòng đang trống — không ghi đè nhãn đã có, trừ Tiêu dùng trên thẻ credit → Tiêu hoàn.</p>
          <datalist id={listId}>
            {hints.map((t) => <option key={t} value={t} />)}
          </datalist>
        </section>
      ) : null}
    </div>
  );
}
