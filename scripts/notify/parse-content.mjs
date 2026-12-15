import { parseByApp, appKeyForSave } from './apps.mjs';
import { transactionTypeOf } from './rules.mjs';
import { cardTypeOfApp } from './app-card-type.mjs';
import { notificationToRecord } from './store.mjs';

export const PARSED_FIELDS = ['bank', 'account', 'amount', 'signed_amount', 'balance', 'description', 'reference'];

export function parseContent({ noti, app } = {}) {
  const body = String(noti ?? '');
  const byApp = parseByApp({ app, noti: body });
  const appKey = appKeyForSave(app);

  const transaction_type = transactionTypeOf(body);
  const card_type = cardTypeOfApp(appKey, body, '');
  if (!byApp.supported || byApp.parse_error) {
    return {
      app_key: byApp.app_key,
      supported: byApp.supported,
      parsed: null,
      parse_error: byApp.parse_error,
      fields: {},
      card_type,
      card_type_from: card_type ? 'rule' : '',
      transaction_type,
    };
  }

  const shaped = notificationToRecord(byApp.parsed, { body, app, appKey });
  const fields = {};
  for (const k of PARSED_FIELDS) fields[k] = shaped[k] ?? '';

  const effective = card_type || String(byApp.parsed.card_type ?? '').trim();
  return {
    app_key: byApp.app_key,
    supported: byApp.supported,
    parsed: byApp.parsed,
    parse_error: null,
    fields,
    card_type: effective,
    card_type_from: card_type ? 'rule' : (byApp.parsed.card_type ? 'parser' : ''),
    transaction_type,
  };
}

export function parseSavedRow(row) {
  const r = row || {};

  const body = String(r.notificationBody ?? r.noti ?? '');
  return parseContent({ noti: body, app: r.app });
}
