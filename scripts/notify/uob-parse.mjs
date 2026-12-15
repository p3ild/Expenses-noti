const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const CARD = /so cuoi\s+(\d{4,6})/i;

const AMOUNT = /giao dich\s+([\d.,]+)\s*(?:VND|VNĐ|₫)/i;

const DAY = /vao ngay\s+(\d{1,2}\/\d{1,2}\/\d{4})/i;

export function convertNotiUob(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const card = (text.match(CARD) || [])[1] ?? '';
  if (!card) throw new Error('Invalid UOB notification format (thiếu số thẻ)');

  const amtMatch = text.match(AMOUNT);
  if (!amtMatch) throw new Error('Invalid UOB notification format (thiếu số tiền GD)');
  const amount = money(amtMatch[1]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

  const day = (text.match(DAY) || [])[1] ?? '';
  const description = [`Thẻ UOB ${card}`, day].filter(Boolean).join(' · ');

  return {
    bank: 'UOB',
    account: card,
    card_type: 'credit',
    amount,
    signed_amount: -amount,
    balance: null,
    description,
    reference: null,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const body = 'unialerts@uobgroup.com\n'
      + '[English below] Kinh gui Quy khach, The cua Quy khach voi so cuoi 2689 da thuc hien '
      + 'giao dich 6004000 VND vao ngay 10/12/2026. Neu Quy khach can them thong tin lien quan '
      + 'den giao dich tren, vui long';
    const r = convertNotiUob(body);
    ok(r.bank === 'UOB', 'bank = UOB');
    ok(r.account === '2689', `số thẻ cuối (got ${r.account})`);
    ok(r.card_type === 'credit', 'thẻ UOB → credit');
    ok(r.amount === 6004000, `amount (got ${r.amount})`);
    ok(r.signed_amount === -6004000, 'giao dịch thẻ → âm');
    ok(r.description === 'Thẻ UOB 2689 · 10/12/2026', `nội dung (got ${JSON.stringify(r.description)})`);
    ok(r.reference === null, 'không có mã tham chiếu → null');
  }

  {
    let t = '';
    try { convertNotiUob(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiUob('giao dich 1,000 VND'); } catch { a = 'err'; }
    ok(a === 'err', 'thiếu số thẻ → ném');
    let b = '';
    try { convertNotiUob('so cuoi 2689'); } catch { b = 'err'; }
    ok(b === 'err', 'thiếu số tiền → ném');
  }

  console.log('uob-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
