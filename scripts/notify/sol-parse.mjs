const money = (s) => Number(String(s).replace(/[.,]/g, ''));

export function convertNotiSol(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const account = (text.match(/Tài khoản\s+([0-9*xX]+)/i) || [])[1] ?? '';
  if (!account) throw new Error('Invalid SOL notification format (thiếu tài khoản)');

  const amtMatch = text.match(/thay đổi\s*([+\-−])\s*(?:VND\s*)?([\d.,]+)/i);
  if (!amtMatch) throw new Error('Invalid SOL notification format (thiếu số tiền)');
  const amount = money(amtMatch[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');
  const isIn = amtMatch[1] === '+';

  const balRaw = (text.match(/Số dư khả dụng\s*:\s*(?:VND\s*)?([\d.,]+)/i) || [])[1] ?? '';
  const balance = balRaw ? money(balRaw) : null;

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const balLineAt = lines.findIndex((l) => /Số dư khả dụng\s*:/i.test(l));
  let description = '';
  if (balLineAt >= 0) {

    description = lines.slice(balLineAt + 1).join(' ');

    if (!description) {
      const tail = lines[balLineAt].replace(/^.*?Số dư khả dụng\s*:\s*(?:VND\s*)?[\d.,]+\s*\.?/i, '');
      description = tail.trim();
    }
  }

  description = description.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();

  const reference = (description.match(/\b(FT\d{6,})\b/i) || [])[1] || null;

  return {
    bank: 'SOL',
    account,
    amount,
    signed_amount: isIn ? amount : -amount,
    balance,
    description,
    reference,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const out = convertNotiSol(
      'Thông báo ghi có\n'
      + 'Tài khoản **1367 thay đổi +  VND 13,667,000.\n'
      + 'Số dư khả dụng: VND 16,667,423.\n'
      + 'LAM PHUONG DUY;Thanh toan shinhan t10 FT26337480350378',
    );
    ok(out.bank === 'SOL', 'bank = SOL');
    ok(out.account === '**1367', `tài khoản che (got ${out.account})`);
    ok(out.amount === 13667000, `amount (got ${out.amount})`);
    ok(out.signed_amount === 13667000, `ghi có → dương (got ${out.signed_amount})`);
    ok(out.balance === 16667423, `số dư khả dụng (got ${out.balance})`);
    ok(out.reference === 'FT26337480350378', `mã FT (got ${out.reference})`);
    ok(out.description === 'LAM PHUONG DUY;Thanh toan shinhan t10 FT26337480350378',
      `nội dung (got ${JSON.stringify(out.description)})`);
  }

  {
    const out = convertNotiSol(
      'Thông báo ghi nợ\n'
      + 'Tài khoản **1367 thay đổi  - VND 16,667,000.\n'
      + 'Số dư khả dụng: VND 423.\n'
      + ' Credit Payment by USER',
    );
    ok(out.signed_amount === -16667000, `ghi nợ → âm (got ${out.signed_amount})`);
    ok(out.balance === 423, `số dư (got ${out.balance})`);
    ok(out.description === 'Credit Payment by USER', `nội dung (got ${JSON.stringify(out.description)})`);
    ok(out.reference === null, 'không có FT → null');
  }

  {
    const out = convertNotiSol(
      'Thông báo ghi có\nTài khoản **1367 thay đổi - VND 5,000.\nSố dư khả dụng: VND 1,000.',
    );
    ok(out.signed_amount === -5000, `dấu quyết định, không theo chữ (got ${out.signed_amount})`);
    ok(out.description === '', 'không có dòng nội dung → rỗng');
  }

  {
    const out = convertNotiSol(
      'Thông báo ghi có Tài khoản **1367 thay đổi + VND 3,000,000. '
      + 'Số dư khả dụng: VND 3,000,423. Disbursement From Credit Card',
    );
    ok(out.amount === 3000000 && out.signed_amount === 3000000, `gộp 1 dòng: amount (got ${out.amount})`);
    ok(out.balance === 3000423, `gộp 1 dòng: số dư (got ${out.balance})`);
    ok(out.description === 'Disbursement From Credit Card', `gộp 1 dòng: nội dung (got ${JSON.stringify(out.description)})`);
  }

  {
    let t = '';
    try { convertNotiSol(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiSol('thay đổi + VND 5,000'); } catch (e) { a = 'err'; }
    ok(a === 'err', 'thiếu tài khoản → ném');
    let b = '';
    try { convertNotiSol('Tài khoản **1367'); } catch (e) { b = 'err'; }
    ok(b === 'err', 'thiếu số tiền → ném');
  }

  console.log('sol-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
