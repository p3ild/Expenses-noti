import { useState } from 'react';
import { openPopup } from '../../shared/popup.js';
import { ICON } from '../../shared/actions.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { HINT, POP_FORM } from '../../shared/ui/classes.js';

const cfg = () => (typeof window === 'undefined' ? {} : window.APP_CONFIG || {});

async function callApi(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${cfg().ApiPath || '/api'}${path}`, {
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

const ROW = 'flex items-baseline gap-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border'
  + ' border-skin-line bg-skin-bg cursor-pointer text-[13px]'
  + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink';
const ROW_ON = 'flex items-baseline gap-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border'
  + ' border-skin-accent bg-skin-accent-bg cursor-pointer text-[13px]';
const APP_TAG = 'font-semibold text-skin-ink';
const RX = 'font-mono text-[12.5px] text-skin-bad';
const ROW_DEL = 'inline-flex items-center justify-center w-7 h-7 mt-0 p-0 cursor-pointer'
  + ' rounded-skin-pill border border-skin-line bg-skin-bg text-skin-muted leading-none'
  + ' hover:bg-skin-bad-bg hover:border-skin-bad hover:text-skin-bad'
  + ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skin-accent';
const BAD = 'border-skin-bad focus:outline-skin-bad-ring';
const regexOk = (s) => { if (!String(s).trim()) return true; try { new RegExp(s, 'i'); return true; } catch { return false; } };

export function BlockEditor({ initial, apps, error, onChange }) {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState(null);
  const commit = (next) => { setRows(next); onChange(next); };
  const setField = (i, key, value) => commit(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const remove = (i) => { commit(rows.filter((_, j) => j !== i)); setEditing(null); };
  const add = () => { const next = [...rows, { app_key: '', match: '' }]; commit(next); setEditing(next.length - 1); };

  const labelOf = (key) => (key ? (apps.find((a) => a.key === key) || {}).label || key : 'Mọi app');
  const cur = editing === null ? null : rows[editing] || {};
  const bad = !regexOk(cur?.match);

  return (
    <div className={`${POP_FORM} pb-3`}>
      {error ? (
        <p className="m-0 mb-2 rounded-skin border border-skin-warn-line bg-skin-warn-bg p-2 text-[12px]">
          <Icon name="triangle-exclamation" /> File chặn đang có lỗi (đã bỏ qua khi đọc): {error}
        </p>
      ) : null}

      <p className={HINT}>
        Rule khớp <b>app + body</b> là <b>không lưu</b> — dùng cho quảng cáo ưu đãi, tin tỷ giá,
        thông báo hệ thống. Bấm một rule để sửa ở dưới. App để <b>Mọi app</b> = áp cho mọi ứng dụng.
        Regex <b>không phân biệt hoa/thường</b> (mặc định).
      </p>

      <div className="mt-2">
        {rows.length === 0 ? (
          <p className="m-0 py-1 text-[12.5px] text-skin-muted">Chưa có rule nào — bấm “Thêm rule”.</p>
        ) : null}
        {rows.map((row, i) => (
          <button
            key={i}
            type="button"
            className={`${i === editing ? ROW_ON : ROW} ${i ? 'mt-1' : ''}`}
            title="Sửa rule này"
            aria-pressed={i === editing ? 'true' : 'false'}
            onClick={() => setEditing(i)}
          >
            <span className="text-skin-muted text-[11px] tabular-nums w-4">{i + 1}</span>
            <span className={APP_TAG}>{labelOf(row.app_key)}</span>
            <span className={RX}>{row.match || '(chưa có regex)'}</span>
            <span className="ml-auto text-skin-muted text-[11px]">Sửa ▸</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="w-auto mt-2.5 py-1 px-2.5 bg-skin-bg border border-dashed border-skin-line
          text-skin-muted text-[12px] cursor-pointer hover:bg-skin-hover-bg hover:text-skin-hover-ink"
        onClick={add}
      >
        <Icon name={ICON.create} /> Thêm rule
      </button>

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
          <label htmlFor="blk-app">Ứng dụng</label>
          <select
            id="blk-app"
            className="w-auto min-w-0 mt-0 py-1 px-1.5 text-[13px]"
            value={cur?.app_key || ''}
            onChange={(e) => setField(editing, 'app_key', e.target.value)}
          >
            <option value="">Mọi app</option>
            {apps.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
          <label htmlFor="blk-match" className="mt-2">Regex body (so với toàn bộ body gốc)</label>
          <input
            id="blk-match"
            type="text"
            className={`font-mono text-[13px] mt-0 ${bad ? BAD : ''}`}
            value={cur?.match || ''}
            placeholder="Kèo hời|Ưu đãi|hoàn \d+%"
            spellCheck={false}
            aria-invalid={bad || undefined}
            title={bad ? 'Regex không hợp lệ' : 'Regex JavaScript, so với toàn bộ body gốc'}
            onChange={(e) => setField(editing, 'match', e.target.value)}
          />
          <p className={HINT}>Khớp là KHÔNG lưu dòng đó. Regex hỏng thì nút Lưu từ chối ghi.</p>
        </section>
      ) : null}
    </div>
  );
}

export async function openBlockRules({ onSaved = null } = {}) {
  const data = await callApi('/notify/block');
  const apps = Array.isArray(data.apps) ? data.apps : [];
  const rules = Array.isArray(data.rules) ? data.rules : [];
  const holder = {
    rows: rules.map((r) => ({ app_key: r.app_key || '', match: String(r.match ?? '') })),
  };

  await openPopup({
    eyebrowIcon: <Icon name="ban" />,
    eyebrow: 'Chặn quảng cáo',
    hero: 'app · body → không lưu',
    wide: true,
    body: (
      <BlockEditor
        initial={holder.rows}
        apps={apps}
        error={data.error || ''}
        onChange={(rows) => { holder.rows = rows; }}
      />
    ),
    actions: [
      { label: 'Huỷ', value: 'cancel' },
      { icon: <Icon name={ICON.done} />, label: 'Lưu', value: 'save' },
    ],
    run: async (chosen) => {
      if (chosen !== 'save') return null;
      const payload = holder.rows
        .map((r) => ({ app_key: r.app_key || '', match: String(r.match ?? '').trim() }))
        .filter((r) => r.match);
      const saved = await callApi('/notify/block', { method: 'PUT', body: { block: payload } });
      await onSaved?.(saved);
      return { ok: true, message: `Đã lưu ${saved.saved ?? payload.length} rule chặn.` };
    },
  });
}
