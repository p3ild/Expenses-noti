import { errBody } from './common.mjs';
import { parseByApp, supportedApps, appKeyForSave, appKeyOf } from '../../notify/apps.mjs';
import {
  cardTypeOfApp, readAppCardTypes, saveAppCardTypes, cardTypeError, contentOfRecord, listAppCardTypes, CARD_TYPES, CARD_TYPE_FILE,
} from '../../notify/app-card-type.mjs';
import { notificationToRecord, appendNotification, listNotifications, deleteNotification, updateNotification, updateAllNotifications, findDuplicate, reviveNl } from '../../notify/store.mjs';
import { blockOf, blockError, readBlockRules, saveBlockRules, BLOCK_FILE } from '../../notify/block.mjs';
import { SECRET_REASON, secretOf } from '../../notify/secret.mjs';
import { notiUrl, readSettings, saveSettings, settingsError, SETTINGS_FILE } from '../../notify/settings.mjs';
import { transactionTypeOf, rulesError, readRules, saveRules, RULES_FILE } from '../../notify/rules.mjs';
import { classifyNotifications, TYPE_SPEND, TYPE_CASHBACK } from '../../notify/classify.mjs';

import { parseContent, parseSavedRow, PARSED_FIELDS } from '../../notify/parse-content.mjs';
import { resolveCardType, maskedNote } from '../../notify/resolve-card-type.mjs';

const MONEY_MARK = /vnd|vnđ|₫/i;
const looksLikeMoney = (text) => MONEY_MARK.test(String(text ?? ''));

const cardTypeFor = (appKey, parsed, content) => cardTypeOfApp(appKey, content, String(parsed?.account ?? '').trim()) || String(parsed?.card_type ?? '').trim();

export function registerNotifyRoutes(app, { APP_CONFIG }) {

  const base = `${APP_CONFIG.ApiPath}/notify`;
  const rulesUrl = `${APP_CONFIG.ApiPath}/notify/rules`;
  const cardTypeUrl = `${APP_CONFIG.ApiPath}/notify/card-type`;
  const blockUrl = `${APP_CONFIG.ApiPath}/notify/block`;
  const settingsUrl = `${APP_CONFIG.ApiPath}/notify/settings`;

  const urlOf = (id) => notiUrl(id, { basePath: APP_CONFIG.basePath, fallbackBase: APP_CONFIG.PublicUrl });

  const ASSIGN_FIELDS = ['subject', 'card_holder', 'card_product', 'note'];
  const EDITABLE_FIELDS = ['noti', 'app', 'device_detail', 'card_type', 'transaction_type', 'money_type', 'content', ...ASSIGN_FIELDS];

  const assignOf = (src) => Object.fromEntries(ASSIGN_FIELDS
    .filter((k) => src?.[k] !== undefined)
    .map((k) => [k, String(src[k] ?? '').trim()]));
  const withView = (row) => (row && row.id
    ? { ...row, url: urlOf(row.id), editable: EDITABLE_FIELDS }
    : row);

  const withCardType = (row) => {
    const v = resolveCardType(row);
    const merged = { ...row, card_type: v.card_type, card_type_stored: v.stored, card_type_from: v.from };
    if (v.masked) {
      merged.card_type_masked = true;
      merged.card_type_note = maskedNote(v.stored, v.card_type);
    }
    return withView(merged);
  };

  const help = () => (
    `POST   ${base}              TẠO mới (không có id) — trả id vừa sinh\n` +
    `POST   ${base}  {"id":"…"}    CẬP NHẬT đúng dòng đó, CHỈ trường có trong payload\n` +
    `PUT    ${base}              như POST-có-id (cùng handler)\n` +
    `DELETE ${base}?id=<id>&confirm=1   xoá một dòng đã lưu\n` +
    `GET    ${base}              liệt kê thông báo đã lưu\n` +
    `GET    ${base}/:id          một thông báo (kèm type_options cho ô chọn Loại)\n` +
    `\n  ĐƯỜNG CŨ /api/notify/tcb ĐÃ BỎ — Shortcut trên điện thoại phải sửa URL sang ${base}\n` +
    `\n  Khi CẬP NHẬT: sửa được noti · app · device_detail · card_type · transaction_type · money_type · content.\n` +
    `  gửi 'noti' mới → parse lại theo app rồi trường trong payload đè lên. Không gửi 'noti' → chỉ\n` +
    `  sửa trường người dùng (không parse lại). Trường dẫn xuất từ body (bank/account/amount/\n` +
    `  signed_amount/balance/reference) bị TỪ CHỐI. id không tồn tại → 404.\n` +
    `GET    ${rulesUrl}          luật regex → transaction_type ({ rules: [{match, transaction_type}], error })\n` +
    `PUT    ${rulesUrl}          ghi đè cả danh sách luật: { rules: [{match, transaction_type}] }\n` +
    `POST   ${rulesUrl}/apply     điền transaction_type cho các dòng còn trống theo luật hiện tại\n` +
    `GET    ${cardTypeUrl}       rule loại thẻ theo app ({ apps, rules, cardTypes, error })\n` +
    `PUT    ${cardTypeUrl}       ghi đè cả danh sách RULE: { app_card_type: [{app_key, match, card_type}] }\n` +
    `         match = regex so với NỘI DUNG (rỗng = mọi thông báo của app); rule ĐẦU TIÊN khớp thắng.\n` +
    `         card_type '' = bỏ dòng đó.\n` +
    `POST   ${cardTypeUrl}/apply  tính lại cột card_type cho MỌI dòng đã lưu theo rule hiện tại\n` +
    `PATCH  ${base}              sửa một dòng: { id, card_type } (credit|debit|'')\n` +
    `GET    ${settingsUrl}       cấu hình mục thông báo ({ public_base_url, effective_base_url })\n` +
    `PUT    ${settingsUrl}       { public_base_url } ('' = dùng APP_PUBLIC_URL của .env)\n` +
    `GET    ${blockUrl}          danh sách chặn quảng cáo ({ rules, apps, error })\n` +
    `PUT    ${blockUrl}          ghi đè: { block: [{app_key, match}] } (app_key '' = mọi app)\n` +
    `  POST bị chặn khi khớp danh sách chặn, thiếu dấu hiệu tiền, hoặc TRÙNG dòng trước trong 10 phút\n` +
    `  (saved:false/skipped:true) — ?force=1 bỏ mọi cổng.\n` +
    `  RIÊNG mã bảo mật (OTP): body khớp "otp"/"so OTP"/"mã xác thực"… kèm mã 6 số → KHÔNG BAO GIỜ lưu,\n` +
    `  không hiển thị (saved:false/skipped:true/secret:true). ?force=1 KHÔNG bỏ được cổng này.\n\n` +
    `Post body (JSON): { "noti": "<body thông báo>", "app": "Techcombank", "device_detail": "iPhone" }\n` +
    `  CHỈ LƯU tin liên quan tiền: body có VND/VNĐ/₫ hoặc parser bóc được số tiền. Tin khác → saved:false.\n` +
    `  (bỏ cổng: thêm ?force=1)\n` +
    `  APP QUYẾT PARSER: mỗi app một hàm parse riêng (Techcombank → convertNotiTcb; bí danh tcb).\n` +
    `  App chưa có parser → vẫn lưu, KHÔNG parse, KHÔNG phải lỗi (response supported:false).\n` +
    `  App đang hỗ trợ: ${supportedApps().map((a) => a.key).join(', ')}\n\n` +
    `Định dạng thông báo:\n` +
    `  Tài khoản: <số tài khoản>\n` +
    `  Số tiền GD: <+ | -> <số tiền> [VND]\n` +
    `  Số dư: <số dư> [VND]\n` +
    `  <tường thuật …>\n\n` +
    `Post trả: { bank, account, transaction_type, money_type, card_type, amount, signed_amount, balance, description, reference, app, app_key, device_detail, received_at, unparsed, content, saved, supported, app_assumed, id, row_number, url, editable }\n` +
    `  url      = link xem/sửa thông báo trên giao diện: <gốc>/<basePath>/noti/<id> — gốc lấy từ\n` +
    `             cấu hình /notify/settings, không có thì APP_PUBLIC_URL.\n` +
    `  editable = các trường sửa được bằng POST-có-id (trường parse thì KHÔNG).\n` +
    `  card_type = credit|debit: lựa chọn theo APP (popup "Loại thẻ theo app") đè gợi ý của parser.\n` +
    `  signed_amount âm = tiền RA, dương = tiền VÀO (dấu, không phải loại tài khoản).\n` +
    `  supported:false = app chưa có parser (không phải lỗi). parsed:false = app có parser nhưng body hỏng.\n` +
    `  transaction_type = nhãn phân loại suy từ regex trong NỘI DUNG, theo luật ở ${RULES_FILE}\n` +
    `         (vd regex "\\stt\\s" → "thanh toán thẻ"); không rule nào khớp → rỗng.\n` +
    `  money_type = nhãn "Tiêu gì" do NGƯỜI DÙNG gán (chip lấy từ sổ GD + giá trị đã gán trong noti), KHÔNG suy từ nội dung.`
  );

  app.get(base, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const records = listNotifications().map(withCardType);
      res.json({ count: records.length, notifications: records });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  const EDITABLE = new Set(['noti', 'app', 'device_detail', 'card_type', 'transaction_type', 'money_type', 'content',
    'subject', 'card_holder', 'card_product', 'note']);
  const DERIVED = new Set(['bank', 'account', 'amount', 'signed_amount', 'balance', 'reference']);
  const bool = (v) => ['1', 'true', 'yes'].includes(String(v ?? '').trim().toLowerCase());

  const saveHandler = (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      const force = bool(req.query.force ?? body.force);
      const id = String(req.query.id ?? body.id ?? '').trim();

      const badKeys = Object.keys(body).filter((k) => DERIVED.has(k));
      if (badKeys.length) {
        return res.status(400).json({
          error: `không sửa được trường dẫn xuất từ body: ${badKeys.join(', ')} — sửa 'noti' rồi để server parse lại`,
          editable: [...EDITABLE],
        });
      }

      const dryRun = bool(req.query.dryRun ?? body.dryRun);

      let noti = body.noti ?? body.content;
      if (noti !== undefined && typeof noti !== 'string') {
        return res.status(400).json({ error: "'noti' phải là chuỗi (body thông báo)" });
      }
      if (noti !== undefined) noti = noti.trim();

      if (noti !== undefined && noti !== '' && secretOf(noti).secret) {
        return res.json({
          saved: false, skipped: true, secret: true, reason: SECRET_REASON,
          ...(id ? { id } : {}),
        });
      }
      if (body.content !== undefined && secretOf(body.content).secret) {
        return res.json({
          saved: false, skipped: true, secret: true, reason: SECRET_REASON,
          ...(id ? { id } : {}),
        });
      }

      if (id) {
        const existing = listNotifications().find((r) => String(r.id ?? '').trim() === id);
        if (!existing) return res.status(404).json({ error: `không có thông báo id '${id}'` });

        const patch = {};
        let parsed = null;
        let byApp = null;
        let parseError = null;

        if (noti !== undefined && noti !== '') {
          const appForParse = body.app !== undefined ? body.app : (existing.app || existing.app_key);
          byApp = parseByApp({ app: appForParse, noti });
          parsed = byApp.parsed;
          parseError = byApp.parse_error;

          if (parsed.failed && !force) {
            return res.json({
              saved: false, skipped: true, updated: false,
              reason: 'giao dịch THẤT BẠI (bị từ chối) — không phải biến động số dư, không cập nhật',
              id, notificationBody: noti,
            });
          }
          const blk = blockOf(appKeyForSave(appForParse), noti);
          if (blk.blocked && !force) {
            return res.json({
              saved: false, skipped: true, updated: false,
              reason: 'tin bị chặn (không phải biến động số dư)', blocked_by: blk.rule,
              id, notificationBody: noti,
            });
          }

          const appKey = appKeyForSave(appForParse);
          const tt = transactionTypeOf(parsed.description || '');
          const ct = cardTypeFor(appKey, parsed, contentOfRecord({ description: parsed.description, notificationBody: noti }));
          Object.assign(patch, notificationToRecord(parsed, {
            body: noti,
            content: body.content !== undefined ? String(body.content) : JSON.stringify(body),
            app: body.app !== undefined ? body.app : existing.app,
            appKey,
            deviceDetail: existing.device_detail,
            transactionType: tt,
            moneyType: existing.money_type,
            cardType: ct,

            assign: { ...assignOf(existing), ...assignOf(body) },
          }));

          if (parsed && (parseError || !byApp.supported)) {
            for (const k of DERIVED) delete patch[k];
            delete patch.unparsed;

            delete patch.card_type;
            delete patch.transaction_type;
          }

          if (body.card_type !== undefined) {
            const ct2 = String(body.card_type).trim().toLowerCase();
            if (ct2 && !CARD_TYPES.some((c) => c.value === ct2)) {
              return res.status(400).json({ error: `card_type phải là một trong: ${CARD_TYPES.map((c) => c.value).join(', ')}` });
            }
            patch.card_type = ct2;
          }
          if (body.transaction_type !== undefined) patch.transaction_type = String(body.transaction_type).trim();
          if (body.money_type !== undefined) patch.money_type = String(body.money_type).trim();
          if (body.device_detail !== undefined) patch.device_detail = String(body.device_detail).trim();

          Object.assign(patch, assignOf(body));

          delete patch.received_at;

          if (body.content !== undefined) patch.content = String(body.content);
        } else {

          if (body.app !== undefined) {
            patch.app = String(body.app).trim();
            patch.app_key = appKeyForSave(body.app);
          }
          if (body.device_detail !== undefined) patch.device_detail = String(body.device_detail).trim();
          if (body.card_type !== undefined) {
            const ct = String(body.card_type).trim().toLowerCase();
            if (ct && !CARD_TYPES.some((c) => c.value === ct)) {
              return res.status(400).json({ error: `card_type phải là một trong: ${CARD_TYPES.map((c) => c.value).join(', ')}` });
            }
            patch.card_type = ct;
          }
          if (body.transaction_type !== undefined) patch.transaction_type = String(body.transaction_type).trim();
          if (body.money_type !== undefined) patch.money_type = String(body.money_type).trim();
          if (body.content !== undefined) patch.content = String(body.content);
          Object.assign(patch, assignOf(body));
        }

        const clean = Object.fromEntries(Object.entries(patch).filter(([k, v]) => k !== 'id' && k !== 'row_code' && v !== undefined));
        if (!Object.keys(clean).length) {
          return res.status(400).json({ error: 'payload không có trường nào để cập nhật', editable: [...EDITABLE] });
        }
        if (dryRun) {
          return res.json({ preview: true, updated: false, would_update: clean, id, existing });
        }

        const out = updateNotification(id, clean);

        const applyToAppNow = Object.prototype.hasOwnProperty.call(clean, 'card_type')
          && ['1', 'true', 'yes'].includes(String(body.apply_to_app ?? '').trim().toLowerCase());
        const appKeyForRule = appKeyOf(out.written?.app) || appKeyOf(out.written?.app_key ?? '');
        if (applyToAppNow && appKeyForRule) {
          const kept = listAppCardTypes().filter((r) => r.app_key !== appKeyForRule);
          saveAppCardTypes([...kept, { app_key: appKeyForRule, match: '', card_type: String(clean.card_type ?? '') }]);
        }
        const merged = { ...existing, ...Object.fromEntries(Object.entries(out.written || {}).map(([k, v]) => [k, v])), noti: reviveNl(out.written?.noti) };

        const v = resolveCardType(merged);
        const overridden = Object.prototype.hasOwnProperty.call(clean, 'card_type')
          && merged.card_type && v.card_type && v.card_type !== merged.card_type;
        return res.json(withView({
          ok: true, saved: true, created: false, updated: true, id,
          row_number: out.row_number,
          ...merged,
          card_type: v.card_type,
          card_type_stored: v.stored,
          card_type_from: v.from,
          ...(overridden ? { card_type_masked: true, card_type_note: maskedNote(merged.card_type, v.card_type) } : {}),
          supported: byApp ? byApp.supported : Boolean(existing.app_key),
          parsed: byApp ? (parseError == null && byApp.supported) : true,
          parse_error: parseError,
          ...(rulesError() ? { rules_error: rulesError() } : {}),
        }));
      }

      if (typeof noti !== 'string' || noti === '') {
        return res.status(400).json({ error: "thiếu 'noti' (body thông báo, dạng chuỗi)" });
      }

      const byApp = parseByApp({ app: body.app, noti });
      const parsed = byApp.parsed;
      const parseError = byApp.parse_error;

      if (parsed.failed && !force) {
        return res.json({
          saved: false, skipped: true,
          reason: 'giao dịch THẤT BẠI (bị từ chối) — không phải biến động số dư, không lưu',
          app: body.app ?? '', notificationBody: noti,
          ...(parsed.product ? { product: parsed.product } : {}),
        });
      }

      const blk = blockOf(appKeyForSave(body.app), noti);
      if (blk.blocked && !force) {
        return res.json({
          saved: false, skipped: true, reason: 'tin bị chặn (không phải biến động số dư)',
          blocked_by: blk.rule, app: body.app ?? '', notificationBody: noti,
          ...(blockError() ? { block_error: blockError() } : {}),
        });
      }

      const hasAmount = Number(parsed.amount) > 0;
      const moneyOk = looksLikeMoney(noti) || hasAmount || force;
      if (dryRun) {
        const transactionType = transactionTypeOf(parsed.description || '');
        const appKey = appKeyForSave(body.app);
        const cardTypeContent = contentOfRecord({ description: parsed.description, notificationBody: noti });
        const wouldSave = notificationToRecord(parsed, {
          body: noti, content: JSON.stringify(body), app: body.app,
          appKey,
          deviceDetail: body.device_detail, transactionType,
          cardType: cardTypeFor(appKey, parsed, cardTypeContent),
        });
        return res.json({
          preview: true, saved: false, would_save: moneyOk,
          ...(moneyOk ? {} : { skipped: true, reason: 'body không có VND/VNĐ/₫ và không bóc được số tiền — Lưu sẽ không ghi dòng này' }),
          ...parsed, ...wouldSave,
          card_type_from: cardTypeOfApp(appKey, cardTypeContent, String(parsed?.account ?? '').trim()) ? 'rule' : (parsed?.card_type ? 'parser' : ''),
          app_key: byApp.app_key, supported: byApp.supported, app_assumed: byApp.assumed,
          parsed: parseError == null && byApp.supported, parse_error: parseError,
          ...(rulesError() ? { rules_error: rulesError() } : {}),
        });
      }
      if (!moneyOk) {
        return res.json({
          saved: false,
          skipped: true,
          reason: 'body không có VND/VNĐ/₫ và không bóc được số tiền — không phải biến động số dư, không lưu',
          app: body.app ?? '',
          notificationBody: noti,
        });
      }

      const transactionType = transactionTypeOf(parsed.description || '');

      const appKey = appKeyForSave(body.app);
      const record = notificationToRecord(parsed, {
        body: noti,
        content: JSON.stringify(body),
        app: body.app,
        appKey,
        deviceDetail: body.device_detail,
        transactionType,
        cardType: cardTypeFor(appKey, parsed, contentOfRecord({ description: parsed.description, notificationBody: noti })),

        assign: assignOf(body),
      });

      if (!force) {
        const dup = findDuplicate(record);
        if (dup) {
          return res.json({
            saved: false, skipped: true, duplicate_of: dup.id,
            reason: `trùng dòng ${dup.id} (${dup.received_at}) — không ghi thêm`,
            notificationBody: noti,
          });
        }
      }
      const saved = appendNotification(record);

      const { id: newId, ...stored } = saved.written;

      const warn = rulesError();
      res.json(withView({
        ...parsed,
        ...stored,
        id: newId,
        saved: true,
        created: true,
        updated: false,

        app_key: byApp.app_key,
        supported: byApp.supported,
        app_assumed: byApp.assumed,
        parsed: parseError == null && byApp.supported,
        parse_error: parseError,
        row_number: saved.row_number,
        ...(warn ? { rules_error: warn } : {}),
      }));
    } catch (e) {
      if (e && e.code === 'SECRET') {
        return res.json({ saved: false, skipped: true, secret: true, reason: SECRET_REASON });
      }
      res.status(400).json(errBody(e));
    }
  };

  app.post(base, saveHandler);
  app.put(base, saveHandler);

  app.post(`${base}/parse`, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      const noti = String(body.noti ?? body.content ?? '');
      if (secretOf(noti).secret) {
        return res.json({ ok: true, secret: true, supported: false, fields: {}, error: SECRET_REASON });
      }
      if (!noti.trim()) return res.status(400).json({ error: "thiếu 'noti' (body thông báo cần bóc)" });
      const out = parseContent({ noti, app: body.app });
      res.json({ ok: true, ...out, fields_order: PARSED_FIELDS });
    } catch (e) {
      res.status(400).json(errBody(e));
    }
  });

  app.get(`${base}/:id/parse`, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const id = String(req.params.id ?? '').trim();
      const row = listNotifications().find((r) => String(r.id ?? '').trim() === id);
      if (!row) return res.status(404).json({ error: `không có thông báo id '${id}'` });
      if (row.secret) {
        return res.json({
          ok: true, id, secret: true, supported: false, fields: {}, diff: {}, changes: 0,
          error: SECRET_REASON,
        });
      }

      const out = parseSavedRow(row);
      const diff = {};
      for (const [k, v] of Object.entries(out.fields || {})) {
        const old = String(row[k] ?? '').trim();
        if (String(v ?? '').trim() !== old) diff[k] = { now: old, next: v };
      }
      if (out.card_type && out.card_type !== String(row.card_type ?? '').trim()) {
        diff.card_type = { now: String(row.card_type ?? '').trim(), next: out.card_type };
      }
      if (out.transaction_type !== String(row.transaction_type ?? '').trim()) {
        diff.transaction_type = { now: String(row.transaction_type ?? '').trim(), next: out.transaction_type };
      }
      res.json({ ok: true, id, ...out, diff, changes: Object.keys(diff).length });
    } catch (e) {
      res.status(400).json(errBody(e));
    }
  });

  app.get(rulesUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const out = readRules();
      res.json({ ok: true, ...out, file: RULES_FILE });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  app.put(rulesUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      if (!Array.isArray(body.rules)) {
        return res.status(400).json({ error: "thiếu 'rules' (mảng {match, transaction_type})" });
      }
      const out = saveRules(body.rules);
      res.json({ ok: true, ...out, saved: out.rules.length, file: RULES_FILE });
    } catch (e) {
      const code = e && e.code === 'VALIDATION' ? 400 : 500;
      res.status(code).json(errBody(e));
    }
  });

  app.post(`${rulesUrl}/apply`, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      if (!listNotifications().length) return res.json({ ok: true, total: 0, changed: 0, unchanged: 0 });
      const rows = listNotifications();
      const types = classifyNotifications(rows);
      const byId = new Map(rows.map((r, i) => [String(r.id ?? '').trim(), types[i]]));
      const out = updateAllNotifications((r) => {
        const current = String(r.transaction_type ?? '').trim();
        const next = byId.get(String(r.id ?? '').trim());
        if (next === undefined || next === current) return {};
        const creditFix = current === TYPE_SPEND && next === TYPE_CASHBACK;
        if (current && !creditFix) return {};
        return { transaction_type: next };
      });
      res.json({ ok: true, ...out, applied: out.changed });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  app.get(cardTypeUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      res.json({ ok: true, ...readAppCardTypes(), file: CARD_TYPE_FILE });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  app.put(cardTypeUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      if (!Array.isArray(body.app_card_type)) {
        return res.status(400).json({ error: "thiếu 'app_card_type' (mảng {app_key, match, card_type})" });
      }
      const out = saveAppCardTypes(body.app_card_type);
      res.json({ ok: true, ...out, saved: out.rules.length, file: CARD_TYPE_FILE });
    } catch (e) {
      const code = e && e.code === 'VALIDATION' ? 400 : 500;
      res.status(code).json(errBody(e));
    }
  });

  app.post(`${cardTypeUrl}/apply`, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      if (!listNotifications().length) return res.json({ ok: true, total: 0, changed: 0, unchanged: 0 });
      const out = updateAllNotifications((r) => {
        const next = cardTypeOfApp(r.app_key, contentOfRecord(r), r.account);
        return next ? { card_type: next } : {};
      });
      res.json({ ok: true, ...out, applied: out.changed });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  app.get(blockUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try { res.json({ ok: true, ...readBlockRules(), file: BLOCK_FILE }); }
    catch (e) { res.status(500).json(errBody(e)); }
  });

  app.put(blockUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      if (!Array.isArray(body.block)) return res.status(400).json({ error: "thiếu 'block' (mảng {app_key, match})" });
      const out = saveBlockRules(body.block);
      res.json({ ok: true, ...out, saved: out.rules.length, file: BLOCK_FILE });
    } catch (e) {
      const code = e && e.code === 'VALIDATION' ? 400 : 500;
      res.status(code).json(errBody(e));
    }
  });

  app.get(settingsUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const s = readSettings();
      res.json({
        ok: true,
        ...s,
        effective_base_url: s.public_base_url || APP_CONFIG.PublicUrl || '',
        env_base_url: APP_CONFIG.PublicUrl || '',
        sample_url: urlOf('EXAMPLE'),
        file: SETTINGS_FILE,
      });
    } catch (e) { res.status(500).json(errBody(e)); }
  });

  app.put(settingsUrl, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      const out = saveSettings({ public_base_url: body.public_base_url });
      res.json({
        ok: true,
        ...out,
        effective_base_url: out.public_base_url || APP_CONFIG.PublicUrl || '',
        env_base_url: APP_CONFIG.PublicUrl || '',
        sample_url: urlOf('EXAMPLE'),
        file: SETTINGS_FILE,
      });
    } catch (e) {
      const code = e && e.code === 'VALIDATION' ? 400 : 500;
      res.status(code).json(errBody(e));
    }
  });

  app.get(`${base}/:id`, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const id = String(req.params.id ?? '').trim();
      const all = listNotifications();
      const row = all.find((r) => String(r.id ?? '').trim() === id);
      if (!row) return res.status(404).json({ error: `không có thông báo id '${id}'` });
      const typeOptions = Array.from(new Set(all
        .map((r) => String(r.transaction_type ?? '').trim())
        .filter(Boolean)))
        .sort((a, b) => a.localeCompare(b, 'vi'));
      res.json({ ok: true, ...withCardType(row), type_options: typeOptions });
    } catch (e) {
      res.status(500).json(errBody(e));
    }
  });

  app.patch(base, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      const id = String(req.query.id ?? body.id ?? '').trim();
      if (!id) return res.status(400).json({ error: "thiếu 'id'" });
      const cardType = String(req.query.card_type ?? body.card_type ?? '').trim().toLowerCase();
      const allowed = new Set(CARD_TYPES.map((c) => c.value));
      if (cardType && !allowed.has(cardType)) {
        return res.status(400).json({ error: `card_type phải là một trong: ${[...allowed].join(', ')}` });
      }

      const out = updateNotification(id, { card_type: cardType });
      if (!out.updated) return res.status(404).json({ error: `không có thông báo id '${id}'` });

      let applied = null;
      const applyToApp = ['1', 'true', 'yes'].includes(
        String(req.query.apply_to_app ?? body.apply_to_app ?? '').trim().toLowerCase(),
      );
      if (applyToApp) {
        const appKey = appKeyOf(out.written?.app) || appKeyOf(out.written?.app_key ?? '');
        if (!appKey) return res.status(400).json({ error: `dòng '${id}' không có app trong danh mục — không áp được cho app` });

        const kept = listAppCardTypes().filter((r) => r.app_key !== appKey);
        applied = saveAppCardTypes([...kept, { app_key: appKey, match: '', card_type: cardType }]);
      }

      const v = resolveCardType(out.written || {});
      const masked = Boolean(cardType && v.card_type && cardType !== v.card_type);
      res.json({
        ok: true,
        ...out,
        card_type: v.card_type,
        card_type_stored: v.stored,
        card_type_from: v.from,
        ...(masked ? {
          card_type_masked: true,
          card_type_note: maskedNote(cardType, v.card_type)
            + ' (tick "áp cho cả app" ở hộp Sửa phân loại để cú bấm này thắng rule.)',
        } : {}),
        applied_to_app: applied ? (out.written?.app_key || out.written?.app) : null,
      });
    } catch (e) {
      if (e && e.code === 'SECRET') {
        return res.json({ ok: false, saved: false, skipped: true, secret: true, reason: SECRET_REASON });
      }
      res.status(400).json(errBody(e));
    }
  });

  app.delete(base, (req, res) => {
    if (req.query.help) return res.type('text/plain').send(help());
    try {
      const body = req.body || {};
      const id = String(req.query.id ?? body.id ?? '').trim();
      const confirmed = ['1', 'true', 'yes'].includes(String(req.query.confirm ?? body.confirm ?? '').trim().toLowerCase());
      if (!id) return res.status(400).json({ error: "thiếu 'id' (id dòng cần xoá)" });
      if (!confirmed) return res.status(400).json({ error: 'xoá cần confirm (thao tác không hoàn tác được)' });
      const out = deleteNotification(id);
      if (!out.deleted) return res.status(404).json({ error: `không có thông báo id '${id}'` });
      res.json(out);
    } catch (e) {
      jsonErr(res, e);
    }
  });
}

function jsonErr(res, e) {
  res.status(400).json(errBody(e));
}
