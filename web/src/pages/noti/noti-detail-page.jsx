import { useCallback, useEffect, useState } from 'react';
import { API, CFG, LOGIN_PAGE } from '../../lib/config.js';
import { messageClass, signedMoney } from '../../shared/format.js';
import { ICON } from '../../shared/actions.js';
import { ACTION_BTN, GRID, HINT, OV_WRAP, SECOND_BTN, TABLE_ROWS } from '../../shared/ui/classes.js';
import { Field } from '../../shared/ui/Field.jsx';
import { Header } from '../../shared/ui/Header.jsx';
import { Section, SectionList } from '../../shared/ui/SectionModern.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { AMT_NEG, AMT_POS } from '../../shared/flow.js';
import { maskMoney, readBalanceHidden, saveBalanceHidden } from '../../shared/balance-privacy.js';
import { supportedApps } from '../../../../scripts/notify/app-catalog.mjs';
import { SECRET_REASON } from '../../../../scripts/notify/secret.mjs';

export const SECRET_FALLBACK = SECRET_REASON;

async function callApi(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) {
    window.location.href = `${LOGIN_PAGE}?next=${encodeURIComponent(window.location.pathname)}`;
    return null;
  }
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { error: text }; }
  if (!response.ok) throw new Error(json.error || `HTTP ${response.status}`);
  return json;
}

const BACK_TO_LIST = false;

const homePath = () => {
  const first = (CFG.Pages || [])[0];
  return (first && first.path) || '/';
};

const isIncoming = (row) => {
  const signed = String(row?.signed_amount ?? '').trim();
  if (signed) return !(signed.startsWith('-') || signed.startsWith('−'));
  const plain = String(row?.amount ?? '').trim();
  return !(plain.startsWith('-') || plain.startsWith('−'));
};

const hasText = (v) => String(v ?? '').trim() !== '';

function Field2({
  label, value, mono = false, capitalize = false,
  onLabelClick = null, labelTitle = '', labelPressed = null, labelIcon = null,
}) {
  if (!hasText(value)) return null;
  const inner = (
    <>
      <span className="min-w-0">{label}</span>
      {labelIcon}
    </>
  );
  const labelCls = 'm-0 flex w-auto min-h-[18px] items-center gap-1.5 text-xs font-medium';
  return (
    <div className="min-w-0 space-y-1">
      {onLabelClick ? (
        <button
          type="button"
          className={`${labelCls} font-medium cursor-pointer border-0 bg-transparent p-0 text-skin-faint hover:bg-transparent hover:text-skin-accent [&_svg]:mr-0 [&_svg]:block`}
          onClick={onLabelClick}
          title={labelTitle || undefined}
          aria-label={labelTitle || undefined}
          aria-pressed={labelPressed === null ? undefined : String(labelPressed)}
        >
          {inner}
        </button>
      ) : (
        <p className={`${labelCls} text-skin-faint`}>{inner}</p>
      )}
      {}
      <p className={`m-0 break-words text-sm font-semibold text-skin-ink leading-snug
        ${mono ? 'tabular-nums' : ''} ${capitalize ? 'capitalize' : ''}`.trim()}>
        {value}
      </p>
    </div>
  );
}

function SysRow({ k, v, mono = false, bad = false }) {
  const empty = !hasText(v);
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-skin-muted">{k}</span>
      <span className={`text-right font-medium [overflow-wrap:anywhere]
        ${empty ? 'text-skin-faint' : bad ? 'text-skin-bad' : 'text-skin-ink'}
        ${mono ? 'tabular-nums' : ''}`.trim()}
      >
        {empty ? '—' : v}
      </span>
    </div>
  );
}

export function SecretNote({ note }) {
  return (
    <p
      className="m-0 flex items-start gap-2 rounded-skin border border-skin-warn-line bg-skin-warn-bg p-2 text-[12px] leading-snug text-skin-ink"
      role="note"
    >
      <span className="text-skin-warn"><Icon name="triangle-exclamation" /></span>
      <span>{note || SECRET_REASON}</span>
    </p>
  );
}

export function NotiCard({ row, balHidden = true, onToggleBalance = null }) {
  const [sysOpen, setSysOpen] = useState(false);
  if (!row) return null;
  const isIn = isIncoming(row);
  const amount = row.signed_amount ? signedMoney(row.signed_amount) : String(row.amount || '').trim();
  return (
    <div className="rounded-skin border border-skin-line bg-skin-bg p-5 shadow-skin">
          {}
          <div className="flex items-center justify-between gap-3">
            {}
            <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl ${isIn ? 'bg-skin-accent-bg text-skin-accent' : 'bg-skin-bad-bg text-skin-bad'}`}>
              <Icon name={isIn ? 'arrow-trend-up' : 'arrow-trend-down'} />
            </span>
            {}
            <span className="min-w-0 truncate text-right text-3xl font-bold tracking-tight text-skin-ink"
              title={row.app || undefined}>
              {row.app || row.bank || '—'}
            </span>
          </div>

          <div className="mt-5 space-y-1">
            <p className="m-0 text-xs font-medium text-skin-muted">
              {row.transaction_type || (isIn ? 'Giao dịch vào' : 'Giao dịch ra')}
            </p>
            <p className={`m-0 text-3xl font-bold tracking-tight tabular-nums ${isIn ? AMT_POS : AMT_NEG}`}>
              {amount || '—'}
            </p>
            <p className="m-0 text-xs tabular-nums text-skin-muted">{row.received_at || '—'}</p>
          </div>

          {}
          <div className="mt-5 space-y-5 border-t border-skin-line pt-5">
            {row.secret ? <SecretNote note={row.secret_note} /> : null}
            {hasText(row.description) ? (
              <div className="min-w-0 space-y-1">
                <p className="m-0 text-xs font-medium text-skin-faint">Nội dung giao dịch</p>
                <p className="m-0 break-words text-sm font-semibold leading-relaxed text-skin-ink">
                  {row.description}
                </p>
              </div>
            ) : null}

            {}
            <div className="grid grid-cols-2 gap-x-4 gap-y-5">
              <Field2 label="Tài khoản / thẻ" value={row.account} mono />
              {}
              <Field2
                label="Số dư"
                value={balHidden ? maskMoney(row.balance) : row.balance}
                mono
                onLabelClick={hasText(row.balance) ? onToggleBalance : null}
                labelTitle={balHidden ? 'Hiện số dư' : 'Che số dư'}
                labelPressed={balHidden}
                labelIcon={<Icon name={balHidden ? 'eye' : 'eye-slash'} />}
              />
              <Field2 label="Mã tham chiếu" value={row.reference} mono />
              <Field2 label="Loại thẻ (credit/debit)" value={row.card_type} capitalize />
            </div>
          </div>

          {}
          <div className="mt-5 border-t border-skin-line pt-4">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between bg-transparent border-0 p-0 text-sm text-skin-muted"
              aria-expanded={sysOpen}
              onClick={() => setSysOpen((v) => !v)}
            >
              <span className="flex items-center gap-2">
                <Icon name="circle-info" />
                Thông tin hệ thống
              </span>
              <span className={`text-[12px] leading-none transition-transform ${sysOpen ? 'rotate-180' : ''}`.trim()}>
                <Icon name="chevron-down" />
              </span>
            </button>

            {}
            <div className={`mt-4 space-y-3 rounded-skin bg-skin-fill p-3 text-xs ${sysOpen ? '' : 'hidden'}`.trim()}>
              <SysRow k="id" v={row.id} mono />
              <SysRow k="Ngân hàng" v={row.bank} />
              <SysRow k="Tài khoản / thẻ" v={row.account} mono />
              <SysRow k="Loại giao dịch" v={row.transaction_type} />
              <SysRow k="Tiêu gì" v={row.money_type} />
              <SysRow k="Số tiền" v={row.amount} mono />
              <SysRow k="Số tiền có dấu" v={signedMoney(row.signed_amount)} mono />
              <SysRow k="Số dư" v={row.balance} mono />
              <SysRow k="Nội dung" v={row.description} />
              <SysRow k="Mã tham chiếu" v={row.reference} mono />
              <SysRow k="Ứng dụng" v={row.app} />
              <SysRow k="App key" v={row.app_key} mono />
              <SysRow k="Loại thẻ (credit/debit)" v={row.card_type} />
              <SysRow k="Chủ thẻ" v={row.card_holder} />
              <SysRow k="Đối tượng tiêu" v={row.subject} />
              <SysRow k="Sản phẩm thẻ" v={row.card_product} />
              <SysRow k="Ghi chú" v={row.note} />
              <SysRow k="Thiết bị" v={row.device_detail} />
              <SysRow k="Chưa parse" v={row.unparsed} bad={hasText(row.unparsed)} />
              <SysRow k="Thời điểm nhận" v={row.received_at} mono />
            </div>
          </div>
        </div>
  );
}

export function NotiCardLive({ row }) {
  const [balHidden, setBalHidden] = useState(readBalanceHidden);
  const toggleBalance = () => setBalHidden((v) => { saveBalanceHidden(!v); return !v; });
  return <NotiCard row={row} balHidden={balHidden} onToggleBalance={toggleBalance} />;
}

export function NotiDetail({ id }) {
  const [row, setRow] = useState(null);

  const [typeOptions, setTypeOptions] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [busy, setBusy] = useState(false);

  const [suggest, setSuggest] = useState(null);

  const ASSIGN = ['subject', 'card_holder', 'card_product', 'note'];
  const [form, setForm] = useState({
    app: '', device_detail: '', card_type: '', transaction_type: '', money_type: '', noti: '',
    subject: '', card_holder: '', card_product: '', note: '',
  });
  const [notiEdited, setNotiEdited] = useState(false);

  const [refs, setRefs] = useState({});

  const typeValues = [...new Set([...typeOptions, form.transaction_type].filter(Boolean))];

  const [balHidden, setBalHidden] = useState(readBalanceHidden);
  const toggleBalance = () => setBalHidden((v) => { saveBalanceHidden(!v); return !v; });

  const [applyToApp, setApplyToApp] = useState(false);

  const [armDelete, setArmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const resetForm = (r) => {
    setForm({
      app: r.app || '',
      device_detail: r.device_detail || '',

      card_type: r.card_type_stored ?? r.card_type ?? '',
      transaction_type: r.transaction_type || '',
      money_type: r.money_type || '',
      noti: r.noti || r.notificationBody || '',

      subject: r.subject || '',
      card_holder: r.card_holder || '',
      card_product: r.card_product || '',
      note: r.note || '',
    });
    setNotiEdited(false);
    setApplyToApp(false);
  };

  const loadRefs = async (refresh = false) => {
    const json = await callApi(`/notify/refs${refresh ? '?refresh=1' : ''}`);
    if (!json) return;
    const next = {};
    for (const f of json.fields || []) {
      if (Array.isArray(f.values) && f.values.length) next[f.code] = f.values;
    }
    setRefs(next);
  };

  const reloadRefs = async () => {
    setBusy(true);
    setMessage('Đang tải lại danh mục…');
    setMessageType('');
    try {
      await loadRefs(true);
      setMessage('Đã tải lại danh mục cho 4 ô chọn.');
    } catch (e) {
      setMessage(`Không tải lại được danh mục: ${e.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const json = await callApi(`/notify/${encodeURIComponent(id)}`);
      if (!json) return;
      setRow(json);
      loadRefs().catch(() => {});
      setTypeOptions(json.type_options || []);
      resetForm(json);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    document.title = `Thông báo ${id} — noti`;
    load();
  }, [load]);

  const suggestParse = async () => {
    setBusy(true);
    setMessage('Đang bóc lại…');
    setMessageType('');
    setSuggest(null);
    try {
      const json = await callApi(`/notify/${encodeURIComponent(id)}/parse`);
      if (!json) return;
      if (!json.supported) {
        setMessage(`App '${json.app_key || 'không rõ'}' chưa có parser — không có gì để gợi ý.`, 'error');
        return;
      }
      if (json.parse_error) {
        setMessage(`Parser không đọc được body này: ${json.parse_error}`, 'error');
        return;
      }
      setSuggest(json);
      setMessage(json.changes
        ? `Có ${json.changes} trường sẽ đổi nếu áp.`
        : 'Dòng đã khớp parser hiện tại — không có gì đổi.');
    } catch (e) {
      setMessage(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!form.noti.trim()) {
      setMessage('Nội dung noti không được trống', 'error');
      return;
    }
    setBusy(true);
    setMessage('Đang lưu…');
    setMessageType('');
    try {

      const json = await callApi('/notify', {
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
      if (!json) return;
      if (json.skipped) {
        setMessage(json.reason || 'Không lưu được thay đổi.', 'error');
        return;
      }
      setRow(json);
      resetForm(json);
      setSuggest(null);
      setMessage(
        json.card_type_note
          || 'Đã lưu. Các trường dẫn xuất (số tiền, số dư…) đã được tính lại từ nội dung.',
        json.card_type_note ? 'error' : '',
      );
    } catch (e) {
      setMessage(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!armDelete) { setArmDelete(true); return; }
    setArmDelete(false);
    setBusy(true);
    setMessage('Đang xoá…');
    setMessageType('');
    try {
      const out = await callApi(`/notify?id=${encodeURIComponent(id)}&confirm=1`, { method: 'DELETE' });
      if (!out) return;
      setDeleted(true);
    } catch (e) {
      setMessage(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (deleted) {
    return (
      <main className="page items-start">
        <section className="login-card max-w-none">
          <Header icon="bell" title="Đã xoá" sub={`id ${id}`} />
          <p className="cf-ov-legend">Thông báo này đã bị xoá khỏi danh sách.</p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page items-start">
        <section className="login-card max-w-none">
          <Header icon="bell" title="Thông báo" sub={id} />
          <p className="error">{error}</p>
          {BACK_TO_LIST ? <p><a href="../noti">← Danh sách thông báo</a></p> : null}
        </section>
      </main>
    );
  }
  if (!row) {
    return (
      <main className="page items-start">
        <section className="login-card max-w-none">
          <Header icon="bell" title="Thông báo" sub={id} />
          <p className="cf-ov-legend">Đang tải…</p>
        </section>
      </main>
    );
  }

  const amount = String(row.signed_amount || row.amount || '').trim();
  const isIn = isIncoming(row);

  return (
    <main className="page items-start">
      <section className="login-card max-w-none">
        <Header icon="bell" title={row.app || 'Thông báo'} sub={`id ${row.id}`}>
          {}
          <a className={`${SECOND_BTN} mt-0 inline-flex items-center gap-1.5 no-underline`} href={homePath()}>
            <Icon name="house" /> Trang chủ
          </a>
          {}
          {BACK_TO_LIST ? (
            <a className={`${SECOND_BTN} mt-0 inline-flex items-center gap-1.5 no-underline`} href="../noti">
              <Icon name="table-list" /> Danh sách
            </a>
          ) : null}
        </Header>

        {}
        <SectionList>
          <NotiCard row={row} balHidden={balHidden} onToggleBalance={toggleBalance} />

          {row.secret ? (
            <Section id="secret" icon="ban" title="Không hiển thị, không sửa" open>
              <p className={HINT}>
                Nội dung gốc không được đọc ra trình duyệt nên không có gì để sửa.
                Dòng này vẫn xoá được.
              </p>
              <div className="flex flex-wrap gap-2 mt-2.5">
                <button
                  type="button"
                  className={`w-auto mt-0 py-1.5 px-3.5 rounded-skin-pill border bg-skin-bg text-[15px]
                    leading-[1.2] font-semibold cursor-pointer ml-auto
                    ${armDelete
                      ? 'border-skin-bad bg-skin-bad-bg text-skin-bad'
                      : 'border-skin-line text-skin-muted hover:border-skin-bad hover:text-skin-bad'}`}
                  disabled={busy || undefined}
                  onClick={remove}
                  title={armDelete ? 'Bấm lần nữa để xoá thật' : 'Xoá thông báo này'}
                >
                  <Icon name={armDelete ? ICON.block : ICON.delete} /> {armDelete ? 'Bấm lần nữa để XOÁ' : 'Xoá'}
                </button>
              </div>
              <p className={messageClass(message, messageType)} aria-live="polite">{message}</p>
            </Section>
          ) : (
          <Section id="edit" icon="pen" title="Sửa" open>
            <div className={GRID}>
              <Field
                id="d-type"
                label="Loại (nhãn phân loại thông báo)"
                wrapClass="gd-field"
                attrs={{ type: 'text', autoComplete: 'off', placeholder: 'Tiêu dùng · Thanh toán thẻ · Chuyển nội bộ…' }}
                value={form.transaction_type}
                onInput={(raw) => setForm((f) => ({ ...f, transaction_type: raw }))}
                chipId={typeValues.length ? 'o-type' : null}
                chips={typeValues.map((v) => ({
                  label: v,
                  data: { 'data-field': 'transaction_type', 'data-value': v },
                }))}
              />
              {}
              {refs.money_type?.length ? (
                <Field
                  id="d-money-type"
                  label="Tiêu gì?"
                  wrapClass="gd-field"
                  attrs={{ type: 'text', autoComplete: 'off', placeholder: 'Ẩm thực · Shopee · siêu thị…' }}
                  value={form.money_type}
                  onInput={(raw) => setForm((f) => ({ ...f, money_type: raw }))}
                  chipId="o-money-type"
                  chips={[...(form.money_type && !refs.money_type.includes(form.money_type)
                    ? [form.money_type] : []), ...refs.money_type].map((v) => ({
                    label: v,
                    data: { 'data-field': 'money_type', 'data-value': v },
                  }))}
                />
              ) : null}
              <div>
                <label htmlFor="d-card">Loại thẻ (credit/debit)</label>
                <select id="d-card" value={form.card_type} onChange={(e) => setForm((f) => ({ ...f, card_type: e.target.value }))}>
                  <option value="">— chưa chọn —</option>
                  <option value="credit">credit (tín dụng)</option>
                  <option value="debit">debit (ghi nợ)</option>
                </select>
                {}
                {row.card_type_masked ? (
                  <p className="m-0 mt-1 text-[11.5px] text-skin-warn">
                    <Icon name="triangle-exclamation" /> Đang ghi <b>{row.card_type_stored || '—'}</b> nhưng rule
                    theo app đè thành <b>{row.card_type}</b>. Tick ô bên dưới để lựa chọn này thắng rule.
                  </p>
                ) : null}
                {}
                <label className="mt-2 flex items-start gap-2 text-[12px] text-skin-ink cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={applyToApp}
                    onChange={(e) => setApplyToApp(e.target.checked)}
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
                <label htmlFor="d-app">Ứng dụng gửi</label>
                <select id="d-app" value={form.app} onChange={(e) => setForm((f) => ({ ...f, app: e.target.value }))}>
                  <option value="">(khác / chưa có parser)</option>
                  {supportedApps().map((a) => <option key={a.key} value={a.label}>{a.label}</option>)}
                  {}
                  {form.app && !supportedApps().some((a) => a.label === form.app) ? (
                    <option value={form.app}>{form.app}</option>
                  ) : null}
                </select>
              </div>
              <div>
                <label htmlFor="d-device">Thiết bị</label>
                <input id="d-device" type="text" autoComplete="off" value={form.device_detail}
                  onChange={(e) => setForm((f) => ({ ...f, device_detail: e.target.value }))} />
              </div>

              {}
              {ASSIGN.map((code) => {
                const labels = {
                  subject: 'Đối tượng tiêu',
                  card_holder: 'Chủ thẻ',
                  card_product: 'Sản phẩm thẻ',
                  note: 'Ghi chú',
                };
                const values = refs[code] || [];

                const extra = form[code] && !values.includes(form[code]) ? [form[code]] : [];
                return (
                  <Field
                    key={code}
                    id={`d-${code}`}
                    label={labels[code]}
                    wrapClass="gd-field"

                    attrs={{ type: 'text', autoComplete: 'off', placeholder: code === 'note' ? 'ăn trưa…' : '' }}
                    value={form[code]}
                    onInput={(raw) => setForm((f) => ({ ...f, [code]: raw }))}

                    chipId={values.length || extra.length ? `o-${code}` : null}
                    chips={[...extra, ...values].map((v) => ({
                      label: v,
                      data: { 'data-field': code, 'data-value': v },
                    }))}
                  />
                );
              })}

              <div className="col-span-full">
                <label htmlFor="d-noti">Nội dung noti (sửa thì server đọc lại số tiền / số dư / tài khoản)</label>
                <textarea id="d-noti" rows={6} spellCheck={false} className="w-full font-mono"
                  value={form.noti}
                  onChange={(e) => { setForm((f) => ({ ...f, noti: e.target.value })); setNotiEdited(true); }} />
                {notiEdited ? <p className={HINT}>Nội dung đã đổi — Lưu sẽ bóc lại toàn bộ trường dẫn xuất.</p> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <button type="button" className={ACTION_BTN} disabled={busy || undefined} onClick={save}>
                <Icon name={ICON.done} /> Lưu
              </button>
              {}
              <button type="button" className={`${SECOND_BTN} mt-0`} disabled={busy || undefined} onClick={suggestParse}>
                <Icon name={ICON.preview} /> Gợi ý parse
              </button>
              <button type="button" className={`${SECOND_BTN} mt-0`} disabled={busy || undefined} onClick={load}>
                <Icon name="arrows-rotate" /> Nạp lại
              </button>
              {}
              <button type="button" className={`${SECOND_BTN} mt-0`} disabled={busy || undefined} onClick={reloadRefs}>
                <Icon name="tags" /> Tải lại ref
              </button>
              {}
              <button
                type="button"
                className={`w-auto mt-0 py-1.5 px-3.5 rounded-skin-pill border bg-skin-bg text-[15px]
                  leading-[1.2] font-semibold cursor-pointer ml-auto
                  ${armDelete
                    ? 'border-skin-bad bg-skin-bad-bg text-skin-bad'
                    : 'border-skin-line text-skin-muted hover:border-skin-bad hover:text-skin-bad'}`}
                disabled={busy || undefined}
                onClick={remove}
                title={armDelete ? 'Bấm lần nữa để xoá thật' : 'Xoá thông báo này'}
              >
                <Icon name={armDelete ? ICON.block : ICON.delete} /> {armDelete ? 'Bấm lần nữa để XOÁ' : 'Xoá'}
              </button>
            </div>
            <p className={messageClass(message, messageType)} aria-live="polite">{message}</p>

            {}
            {suggest && suggest.changes ? (
              <div className="mt-2.5">
                <p className="cf-ov-legend">
                  Bóc lại bằng parser hiện tại — {suggest.changes} trường sẽ đổi:
                </p>
                <div className={OV_WRAP}>
                  <table className={TABLE_ROWS}>
                    <thead><tr><th>Trường</th><th>Bây giờ</th><th>Nếu áp</th></tr></thead>
                    <tbody>
                      {Object.entries(suggest.diff || {}).map(([k, d]) => (
                        <tr key={k}>
                          <td><span className="block text-[11px] text-skin-muted">{k}</span></td>
                          <td className="tabular-nums text-skin-muted">{d.now || '—'}</td>
                          <td className="tabular-nums font-semibold">{d.next || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    type="button"
                    className={`${ACTION_BTN} mt-0`}
                    disabled={busy || undefined}
                    onClick={save}
                  >
                    <Icon name={ICON.done} /> Áp dụng (bấm Lưu để ghi)
                  </button>
                  <button type="button" className={`${SECOND_BTN} mt-0`} onClick={() => setSuggest(null)}>
                    <Icon name="xmark" /> Bỏ gợi ý
                  </button>
                </div>
                <p className={HINT}>
                  Gợi ý KHÔNG tự ghi — bấm <b>Lưu</b> (hoặc nút trên) mới ghi. Body đang lưu vẫn là thứ
                  được bóc lại, nên sửa ô “Nội dung noti” trước rồi gợi ý lại là chạy trên nội dung mới.
                </p>
              </div>
            ) : null}
          </Section>
          )}
        </SectionList>
      </section>
    </main>
  );
}
