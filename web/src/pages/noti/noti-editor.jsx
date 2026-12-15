import { useState } from 'react';
import { supportedApps } from '../../../../scripts/notify/app-catalog.mjs';
import { ICON } from '../../shared/actions.js';
import { signedMoney } from '../../shared/format.js';
import { msgCls } from '../../shared/gd-render.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { Field } from '../../shared/ui/Field.jsx';
import {
  GRID,
  HINT,
  OV_WRAP,
  POP_AMOUNT,
  POP_DATE,
  POP_FORM,
  POP_SEC_TITLE,
  TABLE_ROWS,
} from '../../shared/ui/classes.js';
import { NotiCardLive, SECRET_FALLBACK, SecretNote } from './noti-detail-page.jsx';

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

const ASSIGN = ['subject', 'card_holder', 'card_product', 'note'];
const ASSIGN_LABEL = {
  subject: 'Đối tượng tiêu',
  card_holder: 'Chủ thẻ',
  card_product: 'Sản phẩm thẻ',
  note: 'Ghi chú',
};

const formOf = (row) => ({
  app: row?.app || '',
  device_detail: row?.device_detail || '',
  card_type: row?.card_type_stored ?? row?.card_type ?? '',
  transaction_type: row?.transaction_type || '',
  money_type: row?.money_type || '',
  noti: row?.noti || row?.notificationBody || '',
  subject: row?.subject || '',
  card_holder: row?.card_holder || '',
  card_product: row?.card_product || '',
  note: row?.note || '',
});

const refsOf = (json) => {
  const out = {};
  for (const f of json?.fields || []) {
    if (Array.isArray(f.values) && f.values.length) out[f.code] = f.values;
  }
  return out;
};

export function NotiEditForm({
  initial,
  baseline = null,
  refs = {},
  types = [],
  cardTypeNote = '',
  onChange,
}) {
  const [form, setForm] = useState(initial);
  const [applyToApp, setApplyToApp] = useState(false);

  const set = (key, value) => {
    const next = { ...form, [key]: value };
    setForm(next);
    onChange?.(next, applyToApp);
  };
  const setApply = (apply) => {
    setApplyToApp(apply);
    onChange?.(form, apply);
  };

  const apps = supportedApps();
  const typeValues = [...new Set([...types, form.transaction_type].filter(Boolean))];
  const notiEdited = form.noti !== (baseline ?? initial).noti;

  return (
    <div className={GRID}>
      <Field
        id="ne-type"
        label="Loại (nhãn phân loại thông báo)"
        wrapClass="gd-field"
        attrs={{
          type: 'text',
          autoComplete: 'off',
          placeholder: 'Tiêu dùng · Thanh toán thẻ · Chuyển nội bộ…',
        }}
        value={form.transaction_type}
        onInput={(raw) => set('transaction_type', raw)}
        chipId={typeValues.length ? 'ne-o-type' : null}
        chips={typeValues.map((v) => ({
          label: v,
          data: { 'data-field': 'transaction_type', 'data-value': v },
        }))}
      />
      {refs.money_type?.length ? (
        <Field
          id="ne-money-type"
          label="Tiêu gì?"
          wrapClass="gd-field"
          attrs={{ type: 'text', autoComplete: 'off', placeholder: 'Ẩm thực · Shopee · siêu thị…' }}
          value={form.money_type}
          onInput={(raw) => set('money_type', raw)}
          chipId="ne-o-money-type"
          chips={[
            ...(form.money_type && !refs.money_type.includes(form.money_type) ? [form.money_type] : []),
            ...refs.money_type,
          ].map((v) => ({
            label: v,
            data: { 'data-field': 'money_type', 'data-value': v },
          }))}
        />
      ) : null}
      <div>
        <label htmlFor="ne-card">Loại thẻ (credit/debit)</label>
        <select id="ne-card" value={form.card_type} onChange={(e) => set('card_type', e.target.value)}>
          <option value="">— chưa chọn —</option>
          <option value="credit">credit (tín dụng)</option>
          <option value="debit">debit (ghi nợ)</option>
        </select>
        {cardTypeNote ? (
          <p className="m-0 mt-1 text-[11.5px] text-skin-warn">
            <Icon name="triangle-exclamation" /> {cardTypeNote}
          </p>
        ) : null}
        <label className="mt-2 flex items-start gap-2 text-[12px] text-skin-ink cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={applyToApp}
            onChange={(e) => setApply(e.target.checked)}
          />
          <span>
            Áp cho <b>cả app {form.app || ''}</b>
            <span className="block text-skin-muted text-[11px]">
              lựa chọn trên thành rule của app — mọi thông báo của app đổi theo
            </span>
          </span>
        </label>
      </div>
      <div>
        <label htmlFor="ne-app">Ứng dụng gửi</label>
        <select id="ne-app" value={form.app} onChange={(e) => set('app', e.target.value)}>
          <option value="">(khác / chưa có parser)</option>
          {apps.map((a) => (
            <option key={a.key} value={a.label}>
              {a.label}
            </option>
          ))}
          {form.app && !apps.some((a) => a.label === form.app) ? (
            <option value={form.app}>{form.app}</option>
          ) : null}
        </select>
      </div>
      <div>
        <label htmlFor="ne-device">Thiết bị</label>
        <input
          id="ne-device"
          type="text"
          autoComplete="off"
          value={form.device_detail}
          onChange={(e) => set('device_detail', e.target.value)}
        />
      </div>
      {ASSIGN.map((code) => {
        const values = refs[code] || [];
        const extra = form[code] && !values.includes(form[code]) ? [form[code]] : [];
        return (
          <Field
            key={code}
            id={`ne-${code}`}
            label={ASSIGN_LABEL[code]}
            wrapClass="gd-field"
            attrs={{ type: 'text', autoComplete: 'off', placeholder: code === 'note' ? 'ăn trưa…' : '' }}
            value={form[code]}
            onInput={(raw) => set(code, raw)}
            chipId={values.length || extra.length ? `ne-o-${code}` : null}
            chips={[...extra, ...values].map((v) => ({
              label: v,
              data: { 'data-field': code, 'data-value': v },
            }))}
          />
        );
      })}
      <div className="col-span-full">
        <label htmlFor="ne-noti">Nội dung noti (sửa thì server đọc lại số tiền / số dư / tài khoản)</label>
        <textarea
          id="ne-noti"
          rows={6}
          spellCheck={false}
          className="w-full font-mono"
          value={form.noti}
          onChange={(e) => set('noti', e.target.value)}
        />
        {notiEdited ? (
          <p className={HINT}>Nội dung đã đổi — Lưu sẽ bóc lại toàn bộ trường dẫn xuất.</p>
        ) : null}
      </div>
    </div>
  );
}

const cardTypeNoteOf = (row) =>
  row?.card_type_masked
    ? `Đang ghi ${row.card_type_stored || '—'} nhưng rule theo app đè thành ${row.card_type}. Tick ô dưới để lựa chọn này thắng rule.`
    : '';

export function notiDetailSpec(row, { onDone = null } = {}) {
  const id = String(row?.id ?? '').trim();
  const url = row?.url || `${cfg().NotiPath || ''}/${encodeURIComponent(id)}`;

  let fresh = row;
  let refs = {};
  let types = Array.isArray(row?.type_options) ? row.type_options : [];
  let form = formOf(row);
  let applyToApp = false;
  let gen = 0;
  let touched = false;
  let loading = false;
  let loaded = false;
  let tried = false;
  let message = '';
  let messageType = '';
  let suggest = null;
  let armedDelete = false;
  let hubRef = null;

  const formEl = () =>
    fresh?.secret ? (
      <div key={`secret-${gen}`} className={`${POP_FORM} pb-3`}>
        <p className={`${POP_SEC_TITLE} mb-1.5`}>
          <Icon name="ban" /> Không hiển thị, không sửa
        </p>
        <SecretNote note={fresh.secret_note || SECRET_FALLBACK} />
        <p className={HINT}>
          Nội dung gốc không được đọc ra trình duyệt nên không có gì để sửa. Dòng này vẫn xoá được.
        </p>
      </div>
    ) : (
      <div key={`form-${gen}`} className={POP_FORM}>
        <p className={`${POP_SEC_TITLE} mb-1.5`}>
          <Icon name={ICON.update} /> Sửa
        </p>
        <NotiEditForm
          initial={form}
          baseline={formOf(fresh)}
          refs={refs}
          types={types}
          cardTypeNote={cardTypeNoteOf(fresh)}
          onChange={(next, apply) => {
            form = next;
            applyToApp = apply;
            touched = true;
          }}
        />
      </div>
    );

  const msgEl = () => (
    <p key="msg" className={`${msgCls(messageType)} px-4`} aria-live="polite">
      {messageType === 'bad' ? <Icon name={ICON.fail} /> : null}
      {message}
    </p>
  );

  const suggestEl = () =>
    suggest && suggest.changes ? (
      <div key="suggest" className={`${POP_FORM} pb-3`}>
        <p className={POP_SEC_TITLE}>
          <Icon name={ICON.preview} /> Bóc lại bằng parser hiện tại — {suggest.changes} trường sẽ đổi
        </p>
        <div className={OV_WRAP}>
          <table className={TABLE_ROWS}>
            <thead>
              <tr>
                <th>Trường</th>
                <th>Bây giờ</th>
                <th>Nếu áp</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(suggest.diff || {}).map(([k, d]) => (
                <tr key={k}>
                  <td>
                    <span className="block text-[11px] text-skin-muted">{k}</span>
                  </td>
                  <td className="tabular-nums text-skin-muted">{d.now || '—'}</td>
                  <td className="tabular-nums font-semibold">{d.next || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={HINT}>
          Gợi ý KHÔNG tự ghi — bấm <b>Lưu</b> mới ghi. Body đang lưu mới là thứ được bóc lại, nên sửa ô “Nội
          dung noti” rồi gợi ý lại là chạy trên nội dung mới.
        </p>
      </div>
    ) : null;

  const bodyNow = () =>
    [
      <div key="card" className="px-4 pt-3">
        <NotiCardLive row={fresh} />
      </div>,
      formEl(),
      msgEl(),
      suggestEl(),
    ].filter(Boolean);

  const loadAction = () => {
    if (loading || (!loaded && !tried)) {
      return {
        value: 'load',
        label: 'Đang tải đầy đủ…',
        icon: <Icon name={ICON.busy} />,
        keepOpen: true,
        disabled: true,
      };
    }
    if (!loaded) {
      return { value: 'load', label: 'Tải lại đầy đủ', icon: <Icon name={ICON.load} />, keepOpen: true };
    }
    return { value: 'load', label: 'Nạp lại', icon: <Icon name={ICON.reload} />, keepOpen: true };
  };

  const deleteAction = () => ({
    value: 'delete',
    label: armedDelete ? 'Bấm lần nữa để XOÁ' : 'Xoá',
    icon: <Icon name={armedDelete ? ICON.block : ICON.delete} />,
    kind: 'danger',
    keepOpen: true,
  });

  const actionsNow = () =>
    fresh?.secret
      ? [[deleteAction(), { href: url, label: 'Mở trang riêng', icon: <Icon name="file-pen" /> }]]
      : [
          [loadAction()],
          [
            { value: 'suggest', label: 'Gợi ý parse', icon: <Icon name={ICON.preview} />, keepOpen: true },
            suggest && suggest.changes
              ? { value: 'suggest-clear', label: 'Bỏ gợi ý', icon: <Icon name="xmark" />, keepOpen: true }
              : null,
            { value: 'refs', label: 'Tải lại ref', icon: <Icon name="tags" />, keepOpen: true },
            deleteAction(),
            { href: url, label: 'Mở trang riêng', icon: <Icon name="file-pen" /> },
            { value: 'save', label: 'Lưu', icon: <Icon name={ICON.done} /> },
          ].filter(Boolean),
        ];

  const repaint = () => {
    hubRef?.setBody(bodyNow());
    hubRef?.setActions(actionsNow());
  };

  const say = (text, type = '') => {
    message = text;
    messageType = type;
    repaint();
  };

  const load = async (hub = hubRef) => {
    if (hub) hubRef = hub;
    if (loading) return;
    loading = true;
    hub?.setBusy({ value: 'load', label: 'Đang tải đầy đủ…' });
    repaint();
    try {
      const [one, refJson] = await Promise.all([
        callApi(`/notify/${encodeURIComponent(id)}`),
        callApi('/notify/refs').catch(() => null),
      ]);
      if (one) fresh = one;
      refs = refsOf(refJson);
      if (Array.isArray(fresh?.type_options)) types = fresh.type_options;
      loaded = true;
      suggest = null;
      message = '';
      messageType = '';
      if (!touched) {
        gen += 1;
        form = formOf(fresh);
        applyToApp = false;
      }
    } catch (error) {
      message = error.message;
      messageType = 'bad';
    } finally {
      loading = false;
      tried = true;
      hub?.setBusy(null);
      repaint();
    }
  };

  const reloadRefs = async () => {
    hubRef?.setBusy({ value: 'refs' });
    try {
      refs = refsOf(await callApi('/notify/refs?refresh=1'));
      say('Đã tải lại danh mục cho các ô chọn.');
    } catch (error) {
      say(`Không tải lại được danh mục: ${error.message}`, 'bad');
    } finally {
      hubRef?.setBusy(null);
    }
  };

  const suggestParse = async () => {
    suggest = null;
    hubRef?.setBusy({ value: 'suggest' });
    say('Đang bóc lại…');
    try {
      const json = await callApi(`/notify/${encodeURIComponent(id)}/parse`);
      if (!json) return;
      if (json.secret) {
        say(json.error || SECRET_FALLBACK, 'bad');
        return;
      }
      if (!json.supported) {
        say(`App '${json.app_key || 'không rõ'}' chưa có parser — không có gì để gợi ý.`, 'bad');
        return;
      }
      if (json.parse_error) {
        say(`Parser không đọc được body này: ${json.parse_error}`, 'bad');
        return;
      }
      suggest = json;
      say(
        json.changes
          ? `Có ${json.changes} trường sẽ đổi nếu áp.`
          : 'Dòng đã khớp parser hiện tại — không có gì đổi.'
      );
    } catch (error) {
      say(error.message, 'bad');
    } finally {
      hubRef?.setBusy(null);
    }
  };

  const amount = row?.signed_amount ? signedMoney(row.signed_amount) : String(row?.amount ?? '').trim();

  return {
    wide: true,
    eyebrowIcon: <Icon name="bell" />,
    eyebrow: 'Thông báo',
    hero: (
      <>
        {amount ? <b className={POP_AMOUNT}>{amount}</b> : null}
        {row?.received_at ? <span className={POP_DATE}>{row.received_at}</span> : null}
      </>
    ),
    body: bodyNow(),
    actions: actionsNow(),
    onMount: (dialog, hub) => {
      if (!id) return;
      hubRef = hub;
      dialog.addEventListener('click', (event) => {
        const btn = event.target.closest('.pop-foot [data-value]');
        if (!btn || !btn.hasAttribute('data-keep-open')) return;
        const value = btn.dataset.value;
        if (value === 'load') {
          load();
          return;
        }
        if (value === 'refs') {
          reloadRefs();
          return;
        }
        if (value === 'suggest') {
          suggestParse();
          return;
        }
        if (value === 'suggest-clear') {
          suggest = null;
          message = '';
          messageType = '';
          repaint();
          return;
        }
        if (value !== 'delete') return;
        if (!armedDelete) {
          armedDelete = true;
          repaint();
          return;
        }
        armedDelete = false;
        const live = dialog.querySelector('.pop-foot [data-value="delete"]');
        if (!live) return;
        live.removeAttribute('data-keep-open');
        live.click();
      });
      if (!fresh?.secret) load(hub);
    },
    run: async (chosen) => {
      if (chosen === 'delete') {
        await callApi(`/notify?id=${encodeURIComponent(id)}&confirm=1`, { method: 'DELETE' });
        if (onDone) await onDone();
        return { ok: true, message: `Đã xoá thông báo ${id}.` };
      }
      if (chosen !== 'save') return null;
      if (fresh?.secret) return { ok: false, message: fresh.secret_note || SECRET_FALLBACK };
      if (!String(form.noti ?? '').trim()) return { ok: false, message: 'Nội dung noti không được trống' };
      const out = await callApi('/notify', {
        method: 'POST',
        body: {
          id,
          noti: form.noti,
          app: form.app,
          device_detail: form.device_detail,
          card_type: form.card_type,
          transaction_type: form.transaction_type,
          money_type: form.money_type,
          subject: form.subject,
          card_holder: form.card_holder,
          card_product: form.card_product,
          note: form.note,
          ...(applyToApp ? { apply_to_app: true } : {}),
        },
      });
      if (out?.skipped) return { ok: false, message: out.reason || 'Không lưu được thay đổi.' };
      if (onDone) await onDone();
      return {
        ok: true,
        message:
          out?.card_type_note ||
          'Đã lưu. Các trường dẫn xuất (số tiền, số dư…) đã được tính lại từ nội dung.',
      };
    },
  };
}
