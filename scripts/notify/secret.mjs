const fold = (s) => String(s ?? '')
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D')
  .toLowerCase();

export const SECRET_REASON = 'thông báo chứa mã bảo mật (OTP) — hệ thống không lưu, không hiển thị';

const SIGNALS = [
  /(?:^|[^a-z0-9])o\s*\.?\s*t\s*\.?\s*p(?![a-z0-9])/,
  /(?:^|[^a-z0-9])s\s*\.?\s*o\s*\.?\s*t\s*\.?\s*p(?![a-z0-9])/,
  /ma\s*xac\s*thuc/,
  /ma\s*bao\s*mat/,
  /ma\s*kich\s*hoat/,
  /ma\s*dang\s*nhap/,
  /xac\s*thuc\s*giao\s*dich/,
  /verification\s*code/,
  /verify\s*code/,
  /security\s*code/,
  /authentication\s*code/,
  /one[\s-]*time\s*(?:password|code)/,
  /confirm(?:ation)?\s*code/,
];

const CODE = /(?<!\d)\d{6}(?!\d)/;
const MONEY = /vnd|vnđ|₫|so tien giao dich|so du|han muc kha dung/;
const DELIVERY = /(?:^|[^a-z0-9])(?:ma|code|pin|password|mat khau)(?![a-z0-9])/;
const REFERENCE = /giao dich|tham chieu|reference|transaction/;
const SO_OTP = /(?:^|[^a-z0-9])so\s+(?:otp|ma\s+(?:xac|bao|otp|dang|kich|khoi))/;

export function secretOf(text) {
  const raw = String(text ?? '');
  if (!raw.trim()) return { secret: false, kind: '' };
  const t = fold(raw);

  if (SIGNALS.some((re) => re.test(t))) return { secret: true, kind: 'otp' };
  if (SO_OTP.test(t) && CODE.test(raw)) return { secret: true, kind: 'otp' };

  if (MONEY.test(t)) return { secret: false, kind: '' };
  if (REFERENCE.test(t)) return { secret: false, kind: '' };
  if (!CODE.test(raw)) return { secret: false, kind: '' };
  if (DELIVERY.test(t)) return { secret: true, kind: 'code' };
  return { secret: false, kind: '' };
}

export function isSecretNoti(text) {
  return secretOf(text).secret;
}

export function secretRow(row) {
  return secretOf([row?.notificationBody, row?.noti, row?.content, row?.description, row?.reference]
    .filter(Boolean).join('\n')).secret;
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  ok(secretOf('Sacombankpay: Thông báo giao dịch\nNgày 08/12/2026 14:09 thẻ Amex Credit 3537 giao dịch 1,898,181 VND tại VIETNAM AIRLINES M... Mã giao dịch 705333. Hạn mức khả dụng: 39,217,136 VND. Liên hệ 1800585888').secret === false,
    'tin giao dịch thật (có Mã giao dịch 6 số) KHÔNG bị coi là OTP');
  ok(secretOf('TK: 5506061994\nSố tiền GD: -65.000 VND\nSố dư: 9.322.357 VND\nthanh toan the').secret === false,
    'tin TCB bình thường không bị chặn');
  ok(secretOf('Ma OTP cua Quy khach la 123456. Khong chia se ma nay cho bat ky ai.').secret === true, 'OTP 6 số');
  ok(secretOf('sotp: 654321').secret === true, 'sotp 6 số');
  ok(secretOf('So OTP 111222').secret === true, 'So OTP');
  ok(secretOf('S O T P 999888').secret === true, 'OTP viết tách');
  ok(secretOf('Mã xác thực giao dịch của bạn là 456789').secret === true, 'mã xác thực');
  ok(secretOf('Your verification code is 902101').secret === true, 'verification code');
  ok(secretOf('123456 la ma cua ban').secret === true, '6 số kèm chữ "mã"');
  ok(secretOf('Ma giao dich 705333. So du 39.217.136 VND').secret === false, 'mã giao dịch 6 số có số dư VND vẫn lưu được');
  ok(secretOf('').secret === false, 'body rỗng không phải bí mật');
  ok(secretRow({ notificationBody: 'Ma OTP: 123456' }) === true, 'secretRow soi notificationBody');
  ok(secretRow({ notificationBody: 'TK 123', content: '{"noti":"OTP 654321"}' }) === true, 'secretRow soi cả content');
  ok(secretRow({ notificationBody: 'TK: 1\nSố tiền GD: -65.000 VND' }) === false, 'secretRow không báo nhầm');

  console.log('secret selftest OK');
}

if (typeof process !== 'undefined' && process.argv?.[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
