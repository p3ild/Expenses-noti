const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const AMOUNT = /PS\s*:\s*([+\-−])\s*([\d.,]+)/i;

const ACCOUNT = /TK\s*:\s*([0-9*xX]+)/i;

const BALANCE = /Số dư khả dụng\s*:\s*(?:VND\s*)?([\d.,]+)/i;

const CARD_NO = /\bthe(?:\s+TD)?\s+(\d{4,6}-\d{4,6})\b/i;

const REF = /\b(FT\d{6,})\b/i;

const STAMP = /Ngày\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})/i;

export function convertNotiSacombank(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const amtMatch = text.match(AMOUNT);
  if (!amtMatch) throw new Error('Invalid SACOMBANK PAY notification format (thiếu PS: số tiền)');
  const amount = money(amtMatch[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');
  const isIn = amtMatch[1] === '+';

  const cardNo = (text.match(CARD_NO) || [])[1] || '';
  const account = (text.match(ACCOUNT) || [])[1] || cardNo;
  if (!account) throw new Error('Invalid SACOMBANK PAY notification format (thiếu TK/thẻ)');

  const balRaw = (text.match(BALANCE) || [])[1] ?? '';
  const balance = balRaw ? money(balRaw) : null;

  const card_type = cardNo ? 'credit' : 'debit';

  const DESC_AFTER_BALANCE = /Số dư khả dụng\s*:\s*[\d.,]+\s*VND\s*\.?([\s\S]*)$/i;
  const afterBalance = (text.match(DESC_AFTER_BALANCE) || [])[1] ?? '';
  let description = afterBalance.trim();
  if (!description) {

    const PS_TAIL = /PS\s*:\s*[+\-−]\s*[\d.,]+\s*VND\s*\.?([\s\S]*)$/i;
    description = ((text.match(PS_TAIL) || [])[1] ?? '').trim();
  }
  const desc = description
    .replace(/^[\s.]+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  const reference = (desc.match(REF) || [])[1] || null;

  return {
    bank: 'SACOMBANK',
    account,
    card_type,
    amount,
    signed_amount: isIn ? amount : -amount,
    balance,
    description: desc,
    reference,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const body = 'SACOMBANK PAY: Thông báo giao dịch\n'
      + 'Ngày 05/12/2026 12:21 TK: 021406061994. PS: +10,000 VND. Số dư khả dụng: 10,319 VND. '
      + 'LAM PHUONG DUY chuyen FT26339005433183 CKN 658043 k2R2Q8XU - LAM PHUONG DUY - Ngan hang TMCP';
    const r = convertNotiSacombank(body);
    ok(r.bank === 'SACOMBANK', `bank (got ${r.bank})`);
    ok(r.account === '021406061994', `account (got ${r.account})`);
    ok(r.amount === 10000, `amount (got ${r.amount})`);
    ok(r.signed_amount === 10000, `signed_amount dương (got ${r.signed_amount})`);
    ok(r.balance === 10319, `balance (got ${r.balance})`);
    ok(r.card_type === 'debit', `không có thẻ → debit (got ${r.card_type})`);
    ok(r.reference === 'FT26339005433183', `reference (got ${r.reference})`);
    ok(/LAM PHUONG DUY chuyen/.test(r.description), `description (got ${JSON.stringify(r.description)})`);
    ok(!/^\./.test(r.description), 'description không mở đầu bằng dấu chấm');
  }

  {
    const body = 'SACOMBANK PAY: Thông báo giao dịch\n'
      + 'Ngày 05/12/2026 12:22 TK: 021406061994. PS: -2,000 VND. Số dư khả dụng: 8,319 VND. '
      + 'EWX892842428 Thanh toan the TD 436438-2927';
    const r = convertNotiSacombank(body);
    ok(r.amount === 2000, `amount (got ${r.amount})`);
    ok(r.signed_amount === -2000, `signed_amount âm (got ${r.signed_amount})`);
    ok(r.card_type === 'credit', `có "the TD" → credit (got ${r.card_type})`);
    ok(r.balance === 8319, `balance (got ${r.balance})`);
    ok(!r.reference, `không có FT → reference null (got ${r.reference})`);
    ok(/EWX892842428/.test(r.description), `description giữ mã tham chiếu ngân hàng (got ${JSON.stringify(r.description)})`);
  }

  {
    const r = convertNotiSacombank('SACOMBANK PAY: Thông báo giao dịch\nNgày 05/12/2026 12:27 TK: 021406061994. '
      + 'PS: −2,000 VND. Số dư khả dụng: 6,319 VND. EWX892867644 Thanh toan the TD 370989-3537');
    ok(r.signed_amount === -2000, `dấu − Unicode (got ${r.signed_amount})`);
    ok(r.card_type === 'credit', 'vẫn nhận ra thẻ');
  }

  {
    let t = '';
    try { convertNotiSacombank('SACOMBANK PAY: nội dung lạ, không có số tiền'); } catch (e) { t = e.message; }
    ok(/thiếu PS/.test(t), `thiếu số tiền → ném (got ${JSON.stringify(t)})`);
    let ty = '';
    try { convertNotiSacombank(123); } catch (e) { ty = e.constructor.name; }
    ok(ty === 'TypeError', `không phải chuỗi → TypeError (got ${ty})`);
  }

  return true;
}

if (process.argv[1] && process.argv[1].endsWith('sacombank-parse.mjs') && process.argv.includes('--selftest')) {
  selftest();
  console.log('sacombank-parse selftest OK');
}
