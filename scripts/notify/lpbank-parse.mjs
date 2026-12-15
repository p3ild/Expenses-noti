const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const AMOUNT = /Số tiền GD\s*:\s*([+\-−])\s*([\d.,]+)/i;

export function convertNotiLpbank(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const amtMatch = text.match(AMOUNT);
  if (!amtMatch) throw new Error('Invalid LPBank notification format (thiếu Số tiền GD)');
  const amount = money(amtMatch[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');
  const isIn = amtMatch[1] === '+';

  const account = (text.match(/Tài khoản\s*:\s*([0-9*xX]+)/i) || [])[1]
    || (text.match(/Thẻ\s*:\s*([0-9*xX*]+)/i) || [])[1]
    || '';
  if (!account) throw new Error('Invalid LPBank notification format (thiếu tài khoản/thẻ)');

  const balRaw = (text.match(/Số dư\s*:\s*(?:VND\s*)?([\d.,]+)/i) || [])[1] ?? '';
  const limitRaw = (text.match(/Hạn mức còn lại\s*:\s*(?:VND\s*)?([\d.,]+)/i) || [])[1] ?? '';
  const creditLimit = limitRaw ? money(limitRaw) : null;
  const balance = balRaw ? money(balRaw) : creditLimit;

  const card_type = creditLimit === null ? 'debit' : 'credit';

  const description = (text.match(/Nội dung\s*:\s*([\s\S]*)$/i) || [])[1]?.trim() ?? '';

  const desc = description.replace(/\s+/g, ' ').replace(/\s\.$/, '').trim();

  const reference = (desc.match(/\b(FT\d{6,})\b/i) || [])[1] || null;

  return {
    bank: 'LPB',
    account,
    card_type,
    amount,
    signed_amount: isIn ? amount : -amount,
    balance,

    credit_limit: creditLimit,
    description: desc,
    reference,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const out = convertNotiLpbank(
      'LPBank: Thông báo biến động số dư\n'
      + '04/12/2026 | 15:08 | Tài khoản: 0376531367 | Số tiền GD: +8,851,000 | '
      + 'Số dư: 8,851,000 VND | Nội dung: Thanh toan the lp -8002 -1648. cashback 800 FT26338070286042',
    );
    ok(out.bank === 'LPB', 'bank = LPB');
    ok(out.card_type === 'debit', `TK thanh toán → debit (got ${out.card_type})`);
    ok(out.account === '0376531367', `tài khoản (got ${out.account})`);
    ok(out.amount === 8851000 && out.signed_amount === 8851000, `tiền vào (got ${out.signed_amount})`);
    ok(out.balance === 8851000, `số dư (got ${out.balance})`);
    ok(out.credit_limit === null, 'không Hạn mức → credit_limit null');
    ok(out.reference === 'FT26338070286042', `mã FT (got ${out.reference})`);
    ok(out.description.startsWith('Thanh toan the lp -8002 -1648. cashback 800 FT26338070286042'),
      `nội dung (got ${JSON.stringify(out.description)})`);
  }

  {
    const out = convertNotiLpbank(
      'LPBank: Thông báo biến động số dư thẻ\n'
      + 'Thời gian giao dịch: 04.12.26 15:09. Thẻ: 3567***2350. Số tiền GD: +8,850,900VND. '
      + 'Hạn mức còn lại: 91,998,999VND. Nội dung: LPBank_APP, VNM',
    );
    ok(out.card_type === 'credit', `có Hạn mức → credit (got ${out.card_type})`);
    ok(out.account === '3567***2350', `số thẻ che nguyên dạng (got ${out.account})`);
    ok(out.amount === 8850900 && out.signed_amount === 8850900, `tiền vào (got ${out.signed_amount})`);
    ok(out.balance === 91998999, `hạn mức còn lại vào balance (got ${out.balance})`);
    ok(out.credit_limit === 91998999, `hạn mức còn lại (got ${out.credit_limit})`);
    ok(out.description === 'LPBank_APP, VNM', `nội dung (got ${JSON.stringify(out.description)})`);
    ok(out.reference === null, 'không có FT → null');
  }

  {
    const out = convertNotiLpbank(
      'LPBank: Thông báo biến động số dư\n'
      + '04/12/2026 | 15:09 | Tài khoản: 0376531367 | Số tiền GD: -8,850,900 | '
      + 'Số dư: 100 VND | Nội dung: Thanh toan du no ky sao ke thang 11 2026 the tin dung JCB Ultimate '
      + '356772 2350 Ma GD tren he thong Lpbank Plus',
    );
    ok(out.card_type === 'debit', `không Hạn mức → debit (got ${out.card_type})`);
    ok(out.signed_amount === -8850900, `tiền ra (got ${out.signed_amount})`);
    ok(out.balance === 100, `số dư (got ${out.balance})`);

    ok(out.card_type === 'debit', 'chữ "thẻ tín dụng" trong nội dung KHÔNG lái loại thẻ');
  }

  {
    const out = convertNotiLpbank('Tài khoản: 1 | Số tiền GD: −5,000 VNĐ | Số dư: 1.000');
    ok(out.signed_amount === -5000, `dấu − Unicode (got ${out.signed_amount})`);
    ok(out.balance === 1000, `số dư (got ${out.balance})`);
  }

  {
    let t = '';
    try { convertNotiLpbank(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiLpbank('Tài khoản: 1 | Số dư: 5,000'); } catch (e) { a = 'err'; }
    ok(a === 'err', 'thiếu số tiền → ném');
    let b = '';
    try { convertNotiLpbank('Số tiền GD: +5,000'); } catch (e) { b = 'err'; }
    ok(b === 'err', 'thiếu tài khoản → ném');
  }

  console.log('lpbank-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
