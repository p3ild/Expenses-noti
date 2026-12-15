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
  try {
    json = JSON.parse(text);
  } catch {
    json = { error: text };
  }
  if (!response.ok) throw new Error(json.error || `HTTP ${response.status}`);
  return json;
}

const ROW_DEL =
  'inline-flex items-center justify-center w-7 h-7 mt-0 p-0 cursor-pointer' +
  ' rounded-skin-pill border border-skin-line bg-skin-bg text-skin-muted leading-none' +
  ' hover:bg-skin-bad-bg hover:border-skin-bad hover:text-skin-bad' +
  ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skin-accent';
const HEAD = 'text-[11px] font-semibold text-skin-muted';

const BAD = 'border-skin-bad focus:outline-skin-bad-ring';
const regexOk = (s) => {
  if (!String(s).trim()) return true;
  try {
    new RegExp(s, 'i');
    return true;
  } catch {
    return false;
  }
};

const ROW =
  'flex flex-wrap items-baseline gap-x-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border' +
  ' border-skin-line bg-skin-bg cursor-pointer text-[13px]' +
  ' hover:bg-skin-hover-bg hover:border-skin-hover-ink';

const ROW_ON =
  'flex flex-wrap items-baseline gap-x-2 w-full text-left m-0 py-1.5 px-2 rounded-skin border' +
  ' border-skin-accent bg-skin-accent-bg cursor-pointer text-[13px]';
const APP_TAG = 'font-semibold text-skin-ink';
const RX = 'font-mono text-[12.5px] text-skin-accent';
const TYPE_TAG = 'ml-auto font-semibold tabular-nums';

export function AppCardTypeEditor({ initial, apps, cardTypes, error, onChange }) {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState(null);
  const commit = (next) => {
    setRows(next);
    onChange(next);
  };
  const setField = (i, key, value) => commit(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const remove = (i) => {
    commit(rows.filter((_, j) => j !== i));
    setEditing(null);
  };

  const add = () => {
    const next = [...rows, { app_key: apps[0]?.key || '', match: '', account_match: '', card_type: '' }];
    commit(next);
    setEditing(next.length - 1);
  };

  const labelOf = (key) => (key ? (apps.find((a) => a.key === key) || {}).label || key : 'Mọi app');
  const r = editing === null ? null : rows[editing] || {};
  const bad = !regexOk(r?.match);
  const badAcc = !regexOk(r?.account_match);

  return (
    <div className={`${POP_FORM} pb-3`}>
      {error ? (
        <p className="m-0 mb-2 rounded-skin border border-skin-warn-line bg-skin-warn-bg p-2 text-[12px]">
          <Icon name="triangle-exclamation" /> File loại thẻ đang có lỗi (đã bỏ qua khi đọc): {error} — Lưu
          bảng dưới đây sẽ ghi đè cả file, xoá luôn phần hỏng.
        </p>
      ) : null}

      <p className={HINT}>
        Mỗi dòng là một <b>rule</b>, xét <b>từ trên xuống</b> — dòng đầu khớp là dòng thắng. Bấm một rule để
        sửa ở dưới; app phát hành cả hai loại thẻ thì đặt rule có regex <b>trên</b>
        rule để trống của cùng app. Regex <b>không phân biệt hoa/thường</b> (mặc định).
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
            {row.match ? <span className={RX}>nội dung: {row.match}</span> : null}
            {row.account_match ? <span className={RX}>TK: {row.account_match}</span> : null}
            {!row.match && !row.account_match ? (
              <span className="text-skin-muted text-[11.5px]">(mọi thông báo)</span>
            ) : null}
            <span className={`${TYPE_TAG} ${row.card_type ? '' : 'text-skin-muted'}`}>
              {row.card_type || '(chưa chọn)'} ▸
            </span>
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

      {}
      {editing !== null ? (
        <section className="mt-3 pt-2.5 border-t border-skin-fill-hover">
          <div className="flex items-center gap-2 mb-1">
            <p className="m-0 text-[12.5px] font-semibold text-skin-ink">Sửa rule {editing + 1}</p>
            <button
              type="button"
              className={ROW_DEL}
              title="Xoá rule này"
              aria-label="Xoá rule này"
              onClick={() => remove(editing)}
            >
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
          <label htmlFor="ct-app">Ứng dụng</label>
          <select
            id="ct-app"
            className="w-auto min-w-0 mt-0 py-1 px-1.5 text-[13px]"
            value={r.app_key}
            onChange={(e) => setField(editing, 'app_key', e.target.value)}
          >
            <option value="">Mọi app</option>
            {apps.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
          <label htmlFor="ct-match" className="mt-2">
            Regex nội dung (trống = bỏ lọc)
          </label>
          <input
            id="ct-match"
            type="text"
            className={`font-mono text-[13px] mt-0 ${bad ? BAD : ''}`}
            value={r.match || ''}
            placeholder="GD THE · \bstt\b"
            spellCheck={false}
            aria-invalid={bad || undefined}
            title={bad ? 'Regex không hợp lệ' : 'Regex JavaScript, so với nội dung thông báo'}
            onChange={(e) => setField(editing, 'match', e.target.value)}
          />
          <label htmlFor="ct-acc" className="mt-2">
            Regex tài khoản (trống = bỏ lọc)
          </label>
          <input
            id="ct-acc"
            type="text"
            className={`font-mono text-[13px] mt-0 ${badAcc ? BAD : ''}`}
            value={r.account_match || ''}
            placeholder="^3565 · 1260"
            spellCheck={false}
            aria-invalid={badAcc || undefined}
            title={badAcc ? 'Regex không hợp lệ' : 'Regex JavaScript, so với số tài khoản/thẻ'}
            onChange={(e) => setField(editing, 'account_match', e.target.value)}
          />
          <label htmlFor="ct-type" className="mt-2">
            Loại thẻ (credit/debit)
          </label>
          <select
            id="ct-type"
            className="w-auto min-w-0 mt-0 py-1 px-1.5 text-[13px]"
            value={r.card_type || ''}
            onChange={(e) => setField(editing, 'card_type', e.target.value)}
          >
            <option value="">— chưa chọn —</option>
            {cardTypes.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label || c.value}
              </option>
            ))}
          </select>
          <p className={HINT}>
            Rule khớp khi <b>mọi</b> regex nó khai đều khớp. Để trống cả hai = mọi thông báo của app.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function saveNow(rows) {
  const payload = (rows || [])
    .filter((r) => String(r.card_type ?? '').trim())
    .map((r) => ({
      app_key: r.app_key,
      match: String(r.match ?? '').trim(),
      account_match: String(r.account_match ?? '').trim(),
      card_type: r.card_type,
    }));
  return callApi('/notify/card-type', { method: 'PUT', body: { app_card_type: payload } });
}

export async function openAppCardTypes({ onSaved = null } = {}) {
  const data = await callApi('/notify/card-type');
  const apps = Array.isArray(data.apps) ? data.apps : [];
  const cardTypes = Array.isArray(data.cardTypes) ? data.cardTypes : [];

  const initial = Array.isArray(data.rules)
    ? data.rules.map((r) => ({
        app_key: r.app_key,
        match: String(r.match ?? ''),
        account_match: String(r.account_match ?? ''),
        card_type: r.card_type || '',
      }))
    : apps
        .filter((a) => a.card_type)
        .map((a) => ({
          app_key: a.key,
          match: '',
          account_match: '',
          card_type: a.card_type,
        }));
  const holder = { rows: initial };

  await openPopup({
    eyebrowIcon: <Icon name="credit-card" />,
    eyebrow: 'Loại thẻ theo app',
    hero: 'app · nội dung → credit / debit',

    wide: true,
    body: (
      <AppCardTypeEditor
        initial={initial}
        apps={apps}
        cardTypes={cardTypes}
        error={data.error || ''}
        onChange={(rows) => {
          holder.rows = rows;
        }}
      />
    ),
    actions: [
      { label: 'Huỷ', value: 'cancel' },
      { icon: <Icon name={ICON.done} />, label: 'Lưu', value: 'save' },
    ],

    run: async (chosen) => {
      if (chosen !== 'save') return null;
      const saved = await saveNow(holder.rows);
      const out = await callApi('/notify/card-type/apply', { method: 'POST' });
      await onSaved?.(saved);
      return {
        ok: true,
        message:
          `Đã lưu ${saved.saved ?? holder.rows.length} rule · áp cho ${out.total ?? 0} dòng: ` +
          `${out.changed ?? 0} đổi, ${out.unchanged ?? 0} giữ nguyên.`,
      };
    },
  });
}

export async function openEditCardType({ row, onSaved = null } = {}) {
  const current = String(row?.card_type ?? '');
  let chosen = current;
  let applyToApp = false;
  const body = (
    <div className={`${POP_FORM} pb-3`}>
      <p className={HINT}>
        {row?.app ? (
          <>
            App: <b>{row.app}</b> ·{' '}
          </>
        ) : null}
        {row?.received_at ? <>{row.received_at}</> : null}
        {row?.amount ? (
          <>
            {' '}
            · <b>{row.amount}</b>
          </>
        ) : null}
      </p>
      <label htmlFor="edit-card-type" className="mt-2">
        Loại thẻ (credit/debit)
      </label>
      <select
        id="edit-card-type"
        defaultValue={current}
        onChange={(e) => {
          chosen = e.target.value;
        }}
      >
        <option value="">— chưa chọn —</option>
        <option value="credit">credit (tín dụng)</option>
        <option value="debit">debit (ghi nợ)</option>
      </select>
      {}
      <label className="mt-3 flex items-start gap-2 text-[12.5px] text-skin-ink cursor-pointer">
        <input
          type="checkbox"
          className="mt-0.5"
          defaultChecked={false}
          onChange={(e) => {
            applyToApp = e.target.checked;
          }}
        />
        <span>
          Áp cho <b>cả app {row?.app || ''}</b>
          <span className="block text-skin-muted text-[11.5px]">
            mọi thông báo của app này dùng loại thẻ trên (một luật, không phải sửa từng dòng)
          </span>
        </span>
      </label>
    </div>
  );

  await openPopup({
    eyebrowIcon: <Icon name="credit-card" />,
    eyebrow: 'Sửa phân loại',
    hero: 'Loại thẻ',
    body,
    actions: [
      { label: 'Huỷ', value: 'cancel' },
      { icon: <Icon name={ICON.done} />, label: 'Lưu', value: 'save' },
    ],
    run: async (action) => {
      if (action !== 'save') return null;
      const out = await callApi('/notify', {
        method: 'PUT',
        body: { id: row.id, card_type: chosen, apply_to_app: applyToApp },
      });
      await onSaved?.(out);
      return {
        ok: true,
        message: applyToApp
          ? `Đã đặt ${chosen || '(chưa chọn)'} cho ${out.applied_to_app || 'app'} — mọi dòng của app đổi theo.`
          : `Đã đổi loại thẻ dòng này: ${chosen || '(chưa chọn)'}.`,
      };
    },
  });
}
