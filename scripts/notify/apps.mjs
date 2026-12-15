import { APPS, appKeyOf, supportedApps } from './app-catalog.mjs';
import { convertNotiTcb } from './tcb-parse.mjs';
import { convertNotiMb } from './mb-parse.mjs';
import { convertNotiBidv } from './bidv-parse.mjs';
import { convertNotiSol } from './sol-parse.mjs';
import { convertNotiSacombank } from './sacombank-parse.mjs';
import { convertNotiSacombankCard, isSacombankCard } from './sacombank-card-parse.mjs';
import { convertNotiLpbank } from './lpbank-parse.mjs';
import { convertNotiVib } from './vib-parse.mjs';
import { convertNotiEximbank } from './eximbank-parse.mjs';
import { convertNotiUob } from './uob-parse.mjs';

function convertNotiSacombankAny(body) {
  const text = typeof body === 'string' ? body : '';
  if (/\bPS\s*:/i.test(text)) return convertNotiSacombank(body);
  if (isSacombankCard(text)) return convertNotiSacombankCard(body);
  return convertNotiSol(body);
}

const PARSERS = {
  techcombank: convertNotiTcb,
  mb: convertNotiMb,
  bidv: convertNotiBidv,
  sacombank: convertNotiSacombankAny,
  lpbank: convertNotiLpbank,
  vib: convertNotiVib,
  eximbank: convertNotiEximbank,
  uob: convertNotiUob,
};

export { APPS, appKeyOf, supportedApps };

export const DEFAULT_APP_KEY = '';

export function parseByApp({ app, noti } = {}) {
  const explicitKey = appKeyOf(app);
  const assumed = !String(app ?? '').trim() && DEFAULT_APP_KEY !== '';
  const app_key = explicitKey || (assumed ? DEFAULT_APP_KEY : '');
  const parse = PARSERS[app_key];

  if (!parse) {
    return { app_key, supported: false, assumed: false, parsed: {}, parse_error: null };
  }
  try {
    return { app_key, supported: true, assumed, parsed: parse(noti), parse_error: null };
  } catch (e) {

    return { app_key, supported: true, assumed, parsed: {}, parse_error: e.message || String(e) };
  }
}

export function appKeyForSave(app) {
  return appKeyOf(app);
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  const TCB = 'Tài khoản: 1\nSố tiền GD: - 10,000 VND\nSố dư: 90,000 VND\nchuyen tien';

  {
    const out = parseByApp({ app: 'Techcombank', noti: TCB });
    ok(out.app_key === 'techcombank' && out.supported && out.parsed.amount === 10000,
      `Techcombank → convertNotiTcb (got ${JSON.stringify(out)})`);
    ok(out.parse_error === null && out.assumed === false, 'app rõ ràng: không đoán, không lỗi');
  }
  {
    const out = parseByApp({ app: 'tcb', noti: TCB });
    ok(out.app_key === 'techcombank' && out.parsed.amount === 10000, 'bí danh tcb');
  }
  {
    const out = parseByApp({ app: 'TPBank', noti: 'no format' });
    ok(out.app_key === '' && out.supported === false && out.parse_error === null,
      `app lạ → không parse, KHÔNG phải lỗi (got ${JSON.stringify(out)})`);
    ok(Object.keys(out.parsed).length === 0, 'app lạ → parsed rỗng');
  }
  {

    const out = parseByApp({ app: '', noti: TCB });
    ok(out.app_key === '' && out.supported === false && out.assumed === false,
      `thiếu app → không đoán (got ${JSON.stringify({ k: out.app_key, s: out.supported })})`);
  }
  {
    const out = parseByApp({ app: 'Techcombank', noti: 'không phải thông báo' });
    ok(out.supported === true && out.parse_error !== null && Object.keys(out.parsed).length === 0,
      'app đúng nhưng body hỏng → có parse_error');
  }
  {
    const MB = 'TK 03xxx367|GD: +2,000VND 02/12/26 22:07 |SD: 1,635,035VND|ND: chuyen test FT26336377195830';
    const out = parseByApp({ app: 'MB Bank', noti: MB });
    ok(out.app_key === 'mb' && out.supported && out.parsed.amount === 2000 && out.parsed.bank === 'MB',
      `MB Bank → convertNotiMb (got ${JSON.stringify(out)})`);
    ok(parseByApp({ app: 'mbbank', noti: MB }).app_key === 'mb', 'bí danh mbbank');
    const BIDV = 'Thẻ 3565xx0675, số tiền 5,000,000 VND, hạn mức khả dụng tạm tính: 14,689,034 VND; '
      + 'ZaloPay*PRUDENTIAL ; 25/11/2026 07:55:00';
    const bo = parseByApp({ app: 'BIDV', noti: BIDV });
    ok(bo.app_key === 'bidv' && bo.supported && bo.parsed.amount === 5000000 && bo.parsed.bank === 'BIDV',
      `BIDV → convertNotiBidv (got ${JSON.stringify(bo)})`);
    ok(parseByApp({ app: 'smartbanking', noti: BIDV }).app_key === 'bidv', 'bí danh smartbanking');
    const SOL = 'Thông báo ghi có\nTài khoản **1367 thay đổi +  VND 13,667,000.\n'
      + 'Số dư khả dụng: VND 16,667,423.\nLAM PHUONG DUY;Thanh toan shinhan t10 FT26337480350378';
    const so = parseByApp({ app: 'SOL VN', noti: SOL });
    ok(so.app_key === 'sacombank' && so.supported && so.parsed.amount === 13667000 && so.parsed.bank === 'SOL',
      `SOL VN → convertNotiSol (got ${JSON.stringify(so)})`);
    ok(parseByApp({ app: 'Sacombank', noti: SOL }).app_key === 'sacombank', 'nhãn Sacombank');
    const SACOM_CARD = 'Sacombankpay: Thông báo giao dịch\n'
      + 'Ngày 08/12/2026 14:09 thẻ Amex Credit 3537 giao dịch 1,898,181 VND tại VIETNAM AIRLINES M... '
      + 'Mã giao dịch 705333. Hạn mức khả dụng: 39,217,136 VND. Liên hệ 1800585888/+842835266060';
    const sc = parseByApp({ app: 'SACOMBANK PAY', noti: SACOM_CARD });
    ok(sc.app_key === 'sacombank' && sc.supported && sc.parsed.amount === 1898181
      && sc.parsed.account === '3537' && sc.parsed.card_type === 'credit',
    `SACOMBANK PAY thẻ → convertNotiSacombankCard (got ${JSON.stringify(sc)})`);
    const SACOM_PAY = 'SACOMBANK PAY: Thông báo giao dịch\n'
      + 'Ngày 05/12/2026 12:21 TK: 021406061994. PS: +10,000 VND. Số dư khả dụng: 10,319 VND. chuyen tien';
    const sp = parseByApp({ app: 'SACOMBANK PAY', noti: SACOM_PAY });
    ok(sp.parsed.bank === 'SACOMBANK' && sp.parsed.account === '021406061994',
      `có PS: vẫn đi convertNotiSacombank (got ${JSON.stringify(sp.parsed)})`);
    const LPB = 'LPBank: Thông báo biến động số dư thẻ\nThời gian giao dịch: 04.12.26 15:09. '
      + 'Thẻ: 3567***2350. Số tiền GD: +8,850,900VND. Hạn mức còn lại: 91,998,999VND. '
      + 'Nội dung: LPBank_APP, VNM';
    const lo = parseByApp({ app: 'LPBank Plus', noti: LPB });
    ok(lo.app_key === 'lpbank' && lo.supported && lo.parsed.amount === 8850900 && lo.parsed.bank === 'LPB',
      `LPBank Plus → convertNotiLpbank (got ${JSON.stringify(lo)})`);
    ok(lo.parsed.card_type === 'credit', 'LPBank thẻ có Hạn mức → parser gợi ý credit');
    ok(parseByApp({ app: 'lpbank', noti: LPB }).app_key === 'lpbank', 'bí danh lpbank');
  }
  ok(appKeyOf('  TechComBank ') === 'techcombank', 'cắt khoảng trắng + không phân biệt hoa/thường');
  ok(appKeyOf('zzz') === '', 'app lạ → rỗng');
  ok(supportedApps().length === 8
    && ['techcombank', 'mb', 'bidv', 'sacombank', 'lpbank', 'vib', 'eximbank', 'uob']
      .every((k) => supportedApps().some((a) => a.key === k)),
  'supportedApps kể techcombank + mb + bidv + sacombank + lpbank + vib + eximbank + uob');

  {
    const VIB = 'Thông báo phát sinh giao dịch\n'
      + 'Thẻ tín dụng VIB 4238***9743, phát sinh 14,943,000 VND vào lúc 2026-12-09 21:19:30';
    const v = parseByApp({ app: 'Max', noti: VIB });
    ok(v.app_key === 'vib' && v.supported && v.parsed.amount === 14943000, `Max → vib (got ${JSON.stringify(v.app_key)})`);
    ok(parseByApp({ app: 'VIB', noti: VIB }).app_key === 'vib', 'nhãn VIB');

    const EXIM = 'Thông báo Eximbank\nEximbank Thủ Đô: 10/12/2026 02:00\nTài khoản: 0376531367\n'
      + 'Giao dịch: -1,000 VND\nSố dư: 63,086 VND\nNội dung: VAT TAX FOR VND\nSố tham chiếu: S21907389';
    const e = parseByApp({ app: 'Eximbank EDigi', noti: EXIM });
    ok(e.app_key === 'eximbank' && e.supported && e.parsed.amount === 1000, `Eximbank EDigi → eximbank (got ${JSON.stringify(e.app_key)})`);

    const UOB = 'unialerts@uobgroup.com\nKinh gui Quy khach, The cua Quy khach voi so cuoi 2689 '
      + 'da thuc hien giao dich 6004000 VND vao ngay 10/12/2026.';
    const u = parseByApp({ app: 'UOB TMRW VN', noti: UOB });
    ok(u.app_key === 'uob' && u.supported && u.parsed.amount === 6004000, `UOB TMRW VN → uob (got ${JSON.stringify(u.app_key)})`);
  }

  ok(supportedApps().every((a) => parseByApp({ app: a.label, noti: TCB }).supported || a.key === 'mb'),
    'app trong danh mục đều có parser');

  const list = supportedApps();

  for (const a of list) {
    ok(appKeyOf(a.key) === a.key, `tự nhận khoá: ${a.key}`);
    ok(appKeyOf(a.label) === a.key, `nhãn "${a.label}" phải khớp app ${a.key}`);
  }

  const owner = new Map();
  for (const a of list) {
    for (const name of new Set([a.key, ...a.aliases].map((n) => n.toLowerCase()))) {
      if (owner.has(name) && owner.get(name) !== a.key) {
        throw new Error(`bí danh "${name}" của ${a.key} trùng app ${owner.get(name)}`);
      }
      owner.set(name, a.key);
    }
  }

  for (const { key } of list) ok(typeof PARSERS[key] === 'function', `APPS.${key} thiếu parser`);

  console.log('apps selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
