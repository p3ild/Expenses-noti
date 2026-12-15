import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readTsvSheet, V2_DIR } from '../core-engine/v2-tsv.mjs';
import { fmt_vnd } from '../core-engine/query.mjs';
import { generate_id } from '../core-engine/fillback.mjs';
import { nowStamp } from '../core-engine/date-util.mjs';
import { SECRET_REASON, secretRow } from './secret.mjs';
import { normText } from '../core-engine/string-util.mjs';

export const NOTI_TABLE = 'noti_tcb';

const NL_MARK = '\u23ce';
const cell = (v) => String(v ?? '').replace(/\t/g, ' ').replace(/\n/g, NL_MARK);

export const reviveNl = (s) => String(s ?? '').split(NL_MARK).join('\n');

export function notificationToRecord(parsed, { receivedAt, body, content, app, appKey, deviceDetail, transactionType, moneyType, cardType, assign } = {}) {
  const p = parsed || {};
  const money = (n) => (n === null || n === undefined || n === '' ? '' : fmt_vnd(n));
  const record = {
    bank: String(p.bank ?? '').trim(),
    account: String(p.account ?? '').trim(),
    transaction_type: String(transactionType ?? '').trim(),
    money_type: String(moneyType ?? '').trim(),
    amount: money(p.amount),
    signed_amount: money(p.signed_amount),
    balance: money(p.balance),
    description: String(p.description ?? '').trim(),
    reference: p.reference == null ? '' : String(p.reference).trim(),
    received_at: String(receivedAt || nowStamp()).trim(),
    app: String(app ?? '').trim(),

    app_key: String(appKey ?? '').trim(),

    card_type: String(cardType ?? p.card_type ?? '').trim().toLowerCase(),
    device_detail: String(deviceDetail ?? '').trim(),
    notificationBody: String(body ?? '').trim(),

    noti: String(body ?? '').trim(),
    content: content == null ? '' : String(content).trim(),

    subject: String(assign?.subject ?? '').trim(),
    card_holder: String(assign?.card_holder ?? '').trim(),
    card_product: String(assign?.card_product ?? '').trim(),
    note: String(assign?.note ?? '').trim(),
  };
  return { ...record, unparsed: unparsedOf(record) };
}

const UNPARSED_IGNORE = new Set(['id', 'notificationBody', 'noti', 'unparsed', 'received_at', 'description', 'app', 'device_detail', 'content', 'transaction_type', 'money_type', 'app_key', 'card_type',

  'subject', 'card_holder', 'card_product', 'note']);
const UNPARSED_MARK = {
  account: /(?:tai khoan|\btk\b|\bthe\b|so the|sd the)/,
  balance: /(?:so du\s*:|\bsd\s*:|\bhan muc\b|so du kha dung)/,
  amount: /(?:so tien|\bgd\s*:|giao dich)/,
  signed_amount: /(?:so tien|\bgd\s*:|giao dich)/,
};
const UNPARSED_OPTIONAL = new Set(['reference']);
export function unparsedOf(record) {
  const r = record || {};

  if (!String(r.app_key ?? '').trim()) return '';
  const body = normText(r.notificationBody ?? r.noti ?? '');
  return Object.entries(r)
    .filter(([k, v]) => !UNPARSED_IGNORE.has(k) && !UNPARSED_OPTIONAL.has(k) && String(v ?? '').trim() === '')
    .filter(([k]) => !UNPARSED_MARK[k] || UNPARSED_MARK[k].test(body))
    .map(([k]) => k)
    .join(',');
}

function fileOf(dir) {
  return path.join(dir, `${NOTI_TABLE}.tsv`);
}

const SECRET_VISIBLE = new Set(['id', 'row_code', 'app', 'app_key', 'card_type', 'received_at', 'transaction_type', 'money_type', 'device_detail']);

export function listNotifications(dir = V2_DIR) {
  const sheet = readTsvSheet(NOTI_TABLE, dir);
  if (!sheet) return [];
  return sheet.records.map((r) => {
    const row = {
      ...r,
      notificationBody: reviveNl(r.notificationBody),
      noti: reviveNl(r.noti),
      description: reviveNl(r.description),
      content: reviveNl(r.content),
    };
    if (!secretRow(row)) return { ...row, unparsed: unparsedOf(row) };
    const hidden = Object.fromEntries(Object.keys(row)
      .filter((k) => !SECRET_VISIBLE.has(k))
      .map((k) => [k, '']));
    return { ...row, ...hidden, secret: true, secret_note: SECRET_REASON };
  });
}

export function moneyTypeOptions(dir = V2_DIR) {
  const counts = new Map();
  for (const r of listNotifications(dir)) {
    const v = String(r.money_type ?? '').trim();
    if (!v) continue;
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
    .map(([v]) => v);
}

const DUP_WINDOW_MS = 10 * 60 * 1000;

const normBody = (s) => String(s ?? '').replace(/[\s\u23ce]+/g, ' ').trim().toLowerCase();
const stampMs = (s) => {
  const m = String(s ?? '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  return Number.isNaN(d.getTime()) ? null : d.getTime();
};

export function findDuplicate(record, dir = V2_DIR, windowMs = DUP_WINDOW_MS, skipId = '') {
  const key = {
    app_key: String(record?.app_key ?? '').trim(),
    body: normBody(record?.notificationBody),
    amount: String(record?.amount ?? '').trim(),
  };
  if (!key.body) return null;
  const now = stampMs(record?.received_at);
  const skip = String(skipId ?? '').trim();
  for (const r of listNotifications(dir)) {
    if (skip && String(r.id ?? '').trim() === skip) continue;
    if (String(r.app_key ?? '').trim() !== key.app_key) continue;
    if (normBody(r.notificationBody) !== key.body) continue;
    if (String(r.amount ?? '').trim() !== key.amount) continue;
    const t = stampMs(r.received_at);

    if (now === null || t === null || Math.abs(now - t) <= windowMs) return r;
  }
  return null;
}

const secretBlocked = () => {
  const err = new Error(SECRET_REASON);
  err.code = 'SECRET';
  return err;
};

export function appendNotification(record, dir = V2_DIR) {
  if (secretRow(record)) throw secretBlocked();
  const sheet = readTsvSheet(NOTI_TABLE, dir);
  if (!sheet) throw new Error(`Không có file '${NOTI_TABLE}': ${fileOf(dir)}`);
  const { codes, rows, records } = sheet;

  const existing = new Set(records.map((r) => String(r.id ?? '').trim()).filter(Boolean));
  let id = String(record.id ?? '').trim();
  if (!id) {
    do { id = generate_id(); } while (existing.has(id));
  } else if (existing.has(id)) {

    do { id = generate_id(); } while (existing.has(id));
  }

  const rec = { ...record, id };

  const row = codes.map((code) => (code === 'row_code' ? '' : cell(rec[code])));
  rows.push(row);

  const file = fileOf(dir);
  const body = `${rows.map((r) => r.join('\t')).join('\n')}\n`;
  fs.writeFileSync(`${file}.tmp`, body);
  fs.renameSync(`${file}.tmp`, file);

  return { id, row_number: rows.length, written: rec };
}

export function deleteNotification(id, dir = V2_DIR) {
  const want = String(id ?? '').trim();
  if (!want) return { deleted: false, id: want };
  const sheet = readTsvSheet(NOTI_TABLE, dir);
  if (!sheet) throw new Error(`Không có file '${NOTI_TABLE}': ${fileOf(dir)}`);
  const { codes, rows } = sheet;
  const idCol = codes.indexOf('id');
  if (idCol < 0) throw new Error(`Bảng '${NOTI_TABLE}' không có cột id`);

  let last = -1;
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0] ?? '').trim()) last = i;
  const keep = rows.slice(0, last + 1);
  let removed = false;
  for (let i = last + 1; i < rows.length; i++) {
    if (!removed && String(rows[i][idCol] ?? '').trim() === want) { removed = true; continue; }
    keep.push(rows[i]);
  }
  if (!removed) return { deleted: false, id: want };

  const file = fileOf(dir);
  const body = `${keep.map((r) => r.join('\t')).join('\n')}\n`;
  fs.writeFileSync(`${file}.tmp`, body);
  fs.renameSync(`${file}.tmp`, file);
  return { deleted: true, id: want };
}

export function updateNotification(id, patch = {}, dir = V2_DIR) {
  const want = String(id ?? '').trim();
  if (!want) return { updated: false, id: want };
  const sheet = readTsvSheet(NOTI_TABLE, dir);
  if (!sheet) throw new Error(`Không có file '${NOTI_TABLE}': ${fileOf(dir)}`);
  const { codes, rows } = sheet;
  const idCol = codes.indexOf('id');
  if (idCol < 0) throw new Error(`Bảng '${NOTI_TABLE}' không có cột id`);

  let last = -1;
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0] ?? '').trim()) last = i;
  const known = new Set(codes);
  const edits = Object.entries(patch).filter(([k, v]) => known.has(k) && k !== 'id' && k !== 'row_code' && v !== undefined);
  if (!edits.length) return { updated: false, id: want, reason: 'không có cột nào để sửa' };

  const existingRow = rows.find((r) => String(r[idCol] ?? '').trim() === want);
  if (existingRow) {
    const before = Object.fromEntries(codes.map((c, j) => [c, reviveNl(String(existingRow[j] ?? ''))]));
    if (secretRow(before)) throw secretBlocked();
    const wouldBe = { ...before };
    for (const [k, v] of edits) wouldBe[k] = String(v ?? '');
    if (secretRow(wouldBe)) throw secretBlocked();
  }

  let written = null;
  let rowNumber = null;
  for (let i = last + 1; i < rows.length; i++) {
    if (String(rows[i][idCol] ?? '').trim() !== want) continue;
    for (const [k, v] of edits) rows[i][codes.indexOf(k)] = cell(v);
    written = Object.fromEntries(codes.map((c, j) => [c, rows[i][j]]));
    rowNumber = i + 1;
    break;
  }
  if (!written) return { updated: false, id: want };

  const file = fileOf(dir);
  const body = `${rows.map((r) => r.join('\t')).join('\n')}\n`;
  fs.writeFileSync(`${file}.tmp`, body);
  fs.renameSync(`${file}.tmp`, file);
  return { updated: true, id: want, written, row_number: rowNumber };
}

export function updateAllNotifications(patchOf, dir = V2_DIR) {
  const sheet = readTsvSheet(NOTI_TABLE, dir);
  if (!sheet) throw new Error(`Không có file '${NOTI_TABLE}': ${fileOf(dir)}`);
  const { codes, rows } = sheet;
  const known = new Set(codes);
  let last = -1;
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0] ?? '').trim()) last = i;

  let changed = 0;
  let total = 0;
  for (let i = last + 1; i < rows.length; i++) {
    if (!rows[i].some((c) => String(c ?? '').trim())) continue;
    total += 1;
    const rec = Object.fromEntries(codes.map((c, j) => [c, String(rows[i][j] ?? '')]));
    if (secretRow(rec)) continue;
    const patch = patchOf(rec) || {};
    let touched = false;
    for (const [k, v] of Object.entries(patch)) {
      if (!known.has(k) || k === 'id' || k === 'row_code' || v === undefined) continue;
      const value = cell(v);
      if (rows[i][codes.indexOf(k)] === value) continue;
      rows[i][codes.indexOf(k)] = value;
      touched = true;
    }
    if (touched) changed += 1;
  }
  if (changed) {
    const file = fileOf(dir);
    const body = `${rows.map((r) => r.join('\t')).join('\n')}\n`;
    fs.writeFileSync(`${file}.tmp`, body);
    fs.renameSync(`${file}.tmp`, file);
  }
  return { total, changed, unchanged: total - changed };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const body = 'Tài khoản: 19001234567\nSố tiền GD: - 80,000 VND\nSố dư: 5,120,000 VND\nMã tham chiếu: ABC';
    const rec = notificationToRecord(
      { bank: 'TCB', account: '19001234567', type: 'DEBIT', amount: 80000, signed_amount: -80000, balance: 5120000, description: 'Mã tham chiếu: ABC', reference: 'ABC' },
      { receivedAt: '02/12/2026', body },
    );
    ok(rec.amount === '80.000', `amount (got ${rec.amount})`);
    ok(rec.signed_amount === '-80.000', `signed_amount âm (got ${rec.signed_amount})`);
    ok(rec.balance === '5.120.000', `balance (got ${rec.balance})`);
    ok(rec.received_at === '02/12/2026', 'received_at');
    ok(rec.notificationBody === body, 'notificationBody = body gốc');
    ok(rec.noti === body, 'noti = body gốc (cột riêng, cùng giá trị)');
    ok(rec.unparsed === '', `parse đủ → unparsed rỗng (got ${JSON.stringify(rec.unparsed)})`);

    ok(rec.transaction_type === '', 'không có transactionType option → cột transaction_type rỗng');
    ok(rec.money_type === '', 'không có moneyType option → cột money_type rỗng');
    const typed = notificationToRecord({ bank: 'TCB', account: '1', amount: 1, signed_amount: -1, balance: 1, reference: 'R' },
      { receivedAt: 'x', body: 'b', transactionType: 'thanh toán thẻ', moneyType: 'Du lịch' });
    ok(typed.transaction_type === 'thanh toán thẻ', `transactionType option vào record (got ${JSON.stringify(typed.transaction_type)})`);
    ok(typed.money_type === 'Du lịch', `moneyType option vào record (got ${JSON.stringify(typed.money_type)})`);
    ok(typed.unparsed === '', `transaction_type/money_type không tính là chưa parse (got ${JSON.stringify(typed.unparsed)})`);

    const withPayload = notificationToRecord({ bank: 'TCB', account: '1', amount: 1, signed_amount: -1, balance: 1, reference: 'R' },
      { receivedAt: 'x', body: 'b', content: '{"noti":"b","app":"Shortcut"}' });
    ok(withPayload.content === '{"noti":"b","app":"Shortcut"}', `content giữ payload gốc (got ${JSON.stringify(withPayload.content)})`);
    ok(withPayload.unparsed === '', 'content không tính là chưa parse');

    const withApp = notificationToRecord(
      { bank: 'TCB', account: '1', amount: 1, signed_amount: -1, balance: 1, reference: 'R' },
      { receivedAt: 'x', body: 'b', app: 'Shortcut', deviceDetail: "p2ild's iphone" },
    );
    ok(withApp.app === 'Shortcut' && withApp.device_detail === "p2ild's iphone", `app/device_detail vào record (got ${JSON.stringify([withApp.app, withApp.device_detail])})`);
    ok(withApp.unparsed === '', `app/device_detail không tính là chưa parse (got ${JSON.stringify(withApp.unparsed)})`);

    const full = { bank: 'TCB', account: '1', amount: 1, signed_amount: 1, balance: 1, reference: 'R', description: 'd' };
    const noBal = notificationToRecord({ ...full, balance: null }, { receivedAt: 'x', body: 'Số dư: 1 VND', appKey: 'techcombank' });
    ok(noBal.balance === '', 'balance null → ô trống');
    ok(noBal.unparsed === 'balance', `balance thiếu → kể 'balance' (got ${JSON.stringify(noBal.unparsed)})`);
    const noBalLabel = notificationToRecord({ ...full, balance: null }, { receivedAt: 'x', body: 'giao dịch thẻ', appKey: 'techcombank' });
    ok(noBalLabel.unparsed === '', `body không có nhãn số dư → KHÔNG kể 'balance' (got ${JSON.stringify(noBalLabel.unparsed)})`);
    const noRef = notificationToRecord({ ...full, reference: null }, { receivedAt: 'x', body: 'Mã tham chiếu: ABC', appKey: 'techcombank' });
    ok(noRef.reference === '', 'reference null → ô trống');
    ok(noRef.unparsed === '', `reference không tính là chưa parse (got ${JSON.stringify(noRef.unparsed)})`);
    const noRefLabel = notificationToRecord({ ...full, reference: null }, { receivedAt: 'x', body: 'Tài khoản: 1 Số dư: 1', appKey: 'techcombank' });
    ok(noRefLabel.unparsed === '', `body không có nhãn tham chiếu → KHÔNG kể 'reference' (got ${JSON.stringify(noRefLabel.unparsed)})`);

    const noDesc = notificationToRecord({ ...full, description: '' }, { receivedAt: 'x', body: 'b' });
    ok(noDesc.unparsed === '', `thiếu description không tính là chưa parse (got ${JSON.stringify(noDesc.unparsed)})`);

    const unknownApp = notificationToRecord({}, { receivedAt: 'x', body: 'body của app lạ', app: 'LPBank Plus' });
    ok(unknownApp.app_key === '', 'app lạ → app_key rỗng');
    ok(unknownApp.unparsed === '', `app lạ → KHÔNG báo chưa parse (got ${JSON.stringify(unknownApp.unparsed)})`);
  }

  {
    const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'noti-'));
    try {
      fs.copyFileSync(fileOf(V2_DIR), fileOf(tmp));
      const before = listNotifications(tmp).length;
      const body = 'Tài khoản: 123\nSố tiền GD: + 1,380,378\nSố dư: 1,380,378\nnhận tiền';
      const rec = notificationToRecord(
        { bank: 'TCB', account: '123', amount: 1380378, signed_amount: 1380378, balance: 1380378, description: 'nhận tiền', reference: null },
        { receivedAt: '02/12/2026', body, content: '{"noti":"…"}', transactionType: 'hoàn tiền', moneyType: 'siêu thị', appKey: 'techcombank' },
      );
      const out = appendNotification({ ...rec, id: 'TESTID00001' }, tmp);
      ok(out.id === 'TESTID00001', `giữ id đưa vào (got ${out.id})`);
      const after = listNotifications(tmp);
      ok(after.length === before + 1, `thêm đúng 1 dòng (got ${after.length - before})`);
      const got = after.find((r) => r.id === 'TESTID00001');
      ok(got && got.amount === '1.380.378' && got.signed_amount === '1.380.378', `đọc lại amount/signed (got ${JSON.stringify(got)})`);
      ok(got.transaction_type === 'hoàn tiền', `đọc lại transaction_type (got ${JSON.stringify(got.transaction_type)})`);
      ok(got.money_type === 'siêu thị', `đọc lại money_type (got ${JSON.stringify(got.money_type)})`);
      const money = moneyTypeOptions(tmp);
      ok(money.includes('siêu thị'), `moneyTypeOptions gom money_type từ noti (got ${JSON.stringify(money)})`);
      ok(new Set(money).size === money.length, 'moneyTypeOptions không trùng giá trị');
      ok(got.description === 'nhận tiền', 'đọc lại description');
      ok(got.content === '{"noti":"…"}', `đọc lại content (got ${JSON.stringify(got.content)})`);
      ok(got.reference === '', 'reference null lưu thành ô trống');
      ok(got.unparsed === '', `reference trống nhưng body không có nhãn → không báo chưa parse (got ${JSON.stringify(got.unparsed)})`);

      ok(got.notificationBody === body, `body gốc giữ nguyên xuống dòng (got ${JSON.stringify(got.notificationBody)})`);
      ok(got.noti === body, 'noti: cũng giữ xuống dòng thật');
      ok(!/[\u23ce]/.test(got.noti), 'không lộ ký tự đánh dấu ⏎ ra chỗ đọc');

      const dup = appendNotification({ ...rec, id: 'TESTID00001' }, tmp);
      ok(dup.id !== 'TESTID00001', `id trùng → sinh mới (got ${dup.id})`);

      const del = deleteNotification('TESTID00001', tmp);
      ok(del.deleted === true, 'deleteNotification xoá đúng id');
      ok(!listNotifications(tmp).some((r) => r.id === 'TESTID00001'), 'dòng đã xoá không còn');
      ok(listNotifications(tmp).length === before + 1, 'chỉ mất 1 dòng (dòng dup còn lại)');
      ok(deleteNotification('KHONGCO', tmp).deleted === false, 'id lạ → không xoá gì');

      {
        const body = 'Tài khoản: 123\nSố tiền GD: + 1,380,378\nSố dư: 1,380,378\nnhan tien';
        const rec = notificationToRecord(
          { bank: 'TCB', account: '123', amount: 1380378, signed_amount: 1380378, balance: 1380378, reference: 'R' },
          { receivedAt: '03/12/2026 10:00:00', body, appKey: 'techcombank' },
        );
        appendNotification({ ...rec, id: 'DUP00000001' }, tmp);
        const near = { ...rec, id: '', received_at: '03/12/2026 10:03:00' };
        ok(findDuplicate(near, tmp)?.id === 'DUP00000001', 'trùng trong 10 phút → bắt được');
        const far = { ...rec, id: '', received_at: '03/12/2026 18:00:00' };
        ok(findDuplicate(far, tmp) === null, 'cùng body sau 8 tiếng → KHÔNG coi là trùng');
        const otherAmt = { ...rec, id: '', amount: '9.999', received_at: '03/12/2026 10:03:00' };
        ok(findDuplicate(otherAmt, tmp) === null, 'khác số tiền → không trùng');
        const otherApp = { ...rec, id: '', app_key: 'mb', received_at: '03/12/2026 10:03:00' };
        ok(findDuplicate(otherApp, tmp) === null, 'khác app → không trùng');

        ok(findDuplicate(near, tmp, undefined, 'DUP00000001') === null, 'skipId: update chính nó không phải trùng');

        const marked = { ...rec, id: '', notificationBody: body.replace(/\n/g, '\u23ce'), received_at: '03/12/2026 10:04:00' };
        ok(findDuplicate(marked, tmp)?.id === 'DUP00000001', 'xuống dòng `⏎` vẫn khớp `\n` khi so trùng');
        deleteNotification('DUP00000001', tmp);
      }

      {
        const rec2 = notificationToRecord(
          { bank: 'TCB', account: '9', amount: 5000, signed_amount: -5000, balance: 1, reference: 'R', description: 'd' },
          { receivedAt: '03/12/2026 10:00:00', body: 'b', appKey: 'techcombank', cardType: 'credit' },
        );
        const added = appendNotification({ ...rec2, id: 'UPD00000001' }, tmp);
        ok(added.written.card_type === 'credit', 'record mới có card_type credit');
        const up = updateNotification('UPD00000001', { card_type: 'debit' }, tmp);
        ok(up.updated === true && up.written.card_type === 'debit', `updateNotification đổi card_type (got ${JSON.stringify(up)})`);
        ok(Number.isInteger(up.row_number) && up.row_number > 0, `updateNotification trả row_number (got ${up.row_number})`);
        const after2 = listNotifications(tmp).find((r) => r.id === 'UPD00000001');
        ok(after2.card_type === 'debit' && after2.amount === '5.000' && after2.bank === 'TCB',
          `update giữ nguyên cột khác (got ${JSON.stringify({ c: after2.card_type, a: after2.amount })})`);
        ok(updateNotification('KHONGCO', { card_type: 'debit' }, tmp).updated === false, 'id lạ → không sửa gì');
        ok(updateNotification('UPD00000001', { khong_co_cot: 'x' }, tmp).updated === false, 'cột lạ → không sửa gì');
        deleteNotification('UPD00000001', tmp);
      }

      {
        const before2 = listNotifications(tmp);

        const out2 = updateAllNotifications((r) => ({ card_type: String(r.description ?? '').includes('abc') ? 'credit' : 'debit' }), tmp);
        ok(out2.total === before2.length, `updateAllNotifications xét mọi dòng (got ${out2.total}/${before2.length})`);
        ok(out2.changed + out2.unchanged === out2.total, 'changed + unchanged = total');
        const after3 = listNotifications(tmp);
        ok(after3.every((r) => r.card_type === 'credit' || r.card_type === 'debit'), 'mọi dòng đã có loại thẻ');
        ok(after3.every((r) => (String(r.description ?? '').includes('abc') ? r.card_type === 'credit' : r.card_type === 'debit')), 'giá trị khớp luật');

        const again = updateAllNotifications((r) => ({ card_type: String(r.description ?? '').includes('abc') ? 'credit' : 'debit' }), tmp);
        ok(again.changed === 0, `chạy lại không đổi gì (got ${again.changed})`);
        ok(after3.length === listNotifications(tmp).length, 'không thêm/bớt dòng nào');
      }      {
        const otpBody = 'Sacombankpay: Ma xac thuc giao dich cua ban la 482913. Khong chia se ma nay.';
        const otpRec = notificationToRecord({}, { receivedAt: '03/12/2026 10:00:00', body: otpBody, appKey: 'sacombank-card' });
        let threw = null;
        try { appendNotification({ ...otpRec, id: 'OTP00000001' }, tmp); } catch (e) { threw = e; }
        ok(threw && threw.code === 'SECRET', `appendNotification chặn body OTP (got ${threw && threw.code})`);

        const sheet = readTsvSheet(NOTI_TABLE, tmp);
        const codes = sheet.codes;
        const raw = Object.fromEntries(codes.map((c) => [c, '']));
        raw.id = 'OTP00000002';
        raw.notificationBody = otpBody;
        raw.noti = otpBody;
        raw.app_key = 'sacombank-card';
        raw.received_at = '03/12/2026 10:05:00';
        fs.writeFileSync(fileOf(tmp),
          `${sheet.rows.map((r) => r.join('\t')).join('\n')}\n${codes.map((c) => cell(raw[c])).join('\t')}\n`);

        const listed = listNotifications(tmp).find((r) => r.id === 'OTP00000002');
        ok(listed && listed.secret === true, 'listNotifications đánh dấu dòng OTP là secret');
        ok(listed.noti === '' && listed.notificationBody === '' && listed.content === '' && listed.description === '',
          `listNotifications KHÔNG trả nội dung của dòng OTP (got ${JSON.stringify({ n: listed.noti, b: listed.notificationBody })})`);
        ok(String(listed.secret_note || '').length > 0, 'dòng OTP kèm lời nhắn secret_note');
        ok(!JSON.stringify(listed).includes('482913'), 'không lộ mã OTP trong bản ghi đọc ra');

        let editThrew = null;
        try { updateNotification('OTP00000002', { card_type: 'credit' }, tmp); } catch (e) { editThrew = e; }
        ok(editThrew && editThrew.code === 'SECRET', `updateNotification chặn sửa dòng OTP (got ${editThrew && editThrew.code})`);
        ok(deleteNotification('OTP00000002', tmp).deleted === true, 'dòng OTP vẫn xoá được');

        const plainBody = 'TK: 123\nSố tiền GD: -65.000 VND\nMã giao dịch 705333. Liên hệ 1800585888';
        const plainRec = notificationToRecord({ amount: 65000 }, { receivedAt: '03/12/2026 10:06:00', body: plainBody, appKey: 'techcombank' });
        ok(secretRow(plainRec) === false, 'body giao dịch thường (có mã 6 số + hotline) KHÔNG bị coi là OTP');
      }

    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  console.log('store selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
