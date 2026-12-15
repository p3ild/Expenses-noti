const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const ACCOUNT = /Tài khoản\s*:\s*([0-9xX*]+)/i;

const AMOUNT = /Giao dịch\s*:\s*([+\-−])\s*([\d.,]+)\s*(?:VND|VNĐ|₫)/i;

const BALANCE = /Số dư\s*:\s*([\d.,]+)\s*(?:VND|VNĐ|₫)/i;

const DESC = /Nội dung\s*:\s*([^\n]+)/i;

const REF = /Số tham chiếu\s*:\s*([A-Za-z0-9-]+)/i;

export function convertNotiEximbank(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const account = (text.match(ACCOUNT) || [])[1] ?? '';
  if (!account) throw new Error('Invalid Eximbank notification format (thiếu tài khoản)');

  const amtMatch = text.match(AMOUNT);
  if (!amtMatch) throw new Error('Invalid Eximbank notification format (thiếu số tiền GD)');
  const amount = money(amtMatch[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

  const balRaw = (text.match(BALANCE) || [])[1] ?? '';
  const balance = balRaw ? money(balRaw) : null;

  const description = ((text.match(DESC) || [])[1] ?? '').trim();
  const reference = (text.match(REF) || [])[1] ?? null;

  return {
    bank: 'EXIMBANK',
    account,
    card_type: 'debit',
    amount,
    signed_amount: amtMatch[1] === '+' ? amount : -amount,
    balance,
    description,
    reference,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const body = 'Thông báo Eximbank\nEximbank Thủ Đô: 10/12/2026 02:00\n'
      + 'Tài khoản: 0376531367\nGiao dịch: -1,000 VND\nSố dư: 63,086 VND\n'
      + 'Nội dung: VAT TAX FOR VND\nSố tham chiếu: S21907389';
    const r = convertNotiEximbank(body);
    ok(r.bank === 'EXIMBANK', 'bank = EXIMBANK');
    ok(r.account === '0376531367', `tài khoản (got ${r.account})`);
    ok(r.card_type === 'debit', 'tài khoản thanh toán → debit');
    ok(r.amount === 1000, `amount (got ${r.amount})`);
    ok(r.signed_amount === -1000, 'dấu trừ → âm');
    ok(r.balance === 63086, `số dư (got ${r.balance})`);
    ok(r.description === 'VAT TAX FOR VND', `nội dung (got ${JSON.stringify(r.description)})`);
    ok(r.reference === 'S21907389', `mã tham chiếu (got ${r.reference})`);
  }

  {
    const r = convertNotiEximbank('Eximbank\nTài khoản: 123\nGiao dịch: + 2,000,000 VND\n'
      + 'Số dư: 2,123,574 VND\nNội dung: nhan tien');
    ok(r.signed_amount === 2000000, `tiền vào dương (got ${r.signed_amount})`);
    ok(r.reference === null, 'không có mã tham chiếu → null');
  }

  {
    let t = '';
    try { convertNotiEximbank(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiEximbank('Giao dịch: -1,000 VND'); } catch { a = 'err'; }
    ok(a === 'err', 'thiếu tài khoản → ném');
    let b = '';
    try { convertNotiEximbank('Tài khoản: 123'); } catch { b = 'err'; }
    ok(b === 'err', 'thiếu số tiền → ném');
  }

  console.log('eximbank-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
