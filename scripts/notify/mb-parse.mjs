const SEG = /\|\s*([A-ZĐ]{2})\s*:\s*([^|]*)/g;

const money = (s) => Number(String(s).replace(/[.,]/g, ''));

export function convertNotiMb(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }

  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  if (/KHÔNG THÀNH CÔNG|that bai|bị từ chối/i.test(text)) {
    const fail = text.match(
      /The\s+([A-Za-z0-9_]+)\s*\[([0-9xX*.]+)\]\s*\[([^\]]+)\]\s*\[([^\]]+)\]\s*(?:tại\s*\[([^\]]+)\])?/i,
    );
    if (!fail) throw new Error('Invalid MB failed-transaction format');
    const [, product, cardNo, when, amtRaw, merchant] = fail;

    const signed = amtRaw.match(/^\s*([+\-−])?\s*([\d.,]+)/);
    if (!signed) throw new Error('Invalid MB failed-transaction amount');
    const amt = money(signed[2]);
    if (!Number.isSafeInteger(amt) || amt <= 0) throw new Error('Invalid amount');
    const desc = [merchant && `tại ${merchant}`, `${when.trim()}`].filter(Boolean).join(' · ');
    return {
      bank: 'MB',
      account: cardNo,
      card_type: 'credit',
      amount: amt,
      signed_amount: signed[1] === '+' ? amt : -amt,
      balance: null,
      description: desc,
      reference: null,
      failed: true,
      product,
    };
  }

  if (/SD THE\s*\[|Hạn mức còn lại/i.test(text)) {
    const account = (text.match(/(?:SD THE|số thẻ)\s*\[?([0-9xX*.]+)\]?/i) || [])[1] || '';
    if (!account) throw new Error('Invalid MB credit format (thiếu số thẻ)');
    const seg = {};
    SEG.lastIndex = 0;
    for (let m = SEG.exec(text); m; m = SEG.exec(text)) seg[m[1].toUpperCase()] = m[2].trim();
    const amtMatch = text.match(/Số tiền GD\s*:\s*([+\-−])\s*([\d.,]+)/i);
    if (!amtMatch) throw new Error('Invalid MB credit format (thiếu số tiền)');
    const amt = money(amtMatch[2]);
    if (!Number.isSafeInteger(amt) || amt <= 0) throw new Error('Invalid amount');

    const limitRaw = (text.match(/Hạn mức còn lại\s*:\s*(?:VND\s*)?([\d.,]+)/i) || [])[1] || '';
    const description = (text.match(/Nội dung (?:giao dịch|GD)\s*:\s*([^|]+)/i) || [])[1]?.trim() || '';
    const when = (text.match(/Ngày GD\s*:\s*\[([^\]]+)\]/i) || [])[1] || '';
    return {
      bank: 'MB',
      account,
      card_type: 'credit',
      amount: amt,
      signed_amount: amtMatch[1] === '+' ? amt : -amt,
      balance: limitRaw ? money(limitRaw) : null,
      description: [description, when].filter(Boolean).join(' · '),
      reference: null,
      product: (text.match(/\bMB\s+([A-Za-z0-9_]+)\s*:/i) || [])[1] || '',
    };
  }

  const account = (text.match(/TK\s+([0-9xX*]+)/i) || [])[1] || '';
  if (!account) throw new Error('Invalid MB notification format (thiếu TK)');

  const seg = {};
  SEG.lastIndex = 0;
  for (let m = SEG.exec(text); m; m = SEG.exec(text)) seg[m[1].toUpperCase()] = m[2].trim();

  const gd = seg.GD || '';
  const gdMatch = gd.match(/([+\-−])\s*([\d.,]+)\s*(?:VND|VNĐ|₫)?/i);
  if (!gdMatch) throw new Error('Invalid MB notification format (thiếu số tiền GD)');
  const amount = money(gdMatch[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');
  const isIn = gdMatch[1] === '+';

  const sdMatch = (seg.SD || '').match(/[\d.,]+/);
  const balance = sdMatch ? money(sdMatch[0]) : null;

  const description = seg.ND || seg.TU || '';
  const reference = (description.match(/\b(FT\d{6,})\b/i) || [])[1] || null;

  return {
    bank: 'MB',
    account,

    card_type: 'debit',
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
    const out = convertNotiMb(
      'Thông báo biến động số dư\n'
      + 'TK 03xxx367|GD: +2,000VND 02/12/26 22:07 |SD: 1,635,035VND|'
      + 'TU: LAM PHUONG DUY - 5506061994|ND: LAM PHUONG DUY chuyen test FT26336377195830 k2XP1EVE/701286',
    );
    ok(out.bank === 'MB', 'bank = MB');
    ok(out.card_type === 'debit', `cardType debit (got ${out.card_type})`);
    ok(out.account === '03xxx367', `account che bớt (got ${out.account})`);
    ok(out.amount === 2000, `amount (got ${out.amount})`);
    ok(out.signed_amount === 2000, `signed_amount dương (got ${out.signed_amount})`);
    ok(out.balance === 1635035, `balance (got ${out.balance})`);
    ok(out.reference === 'FT26336377195830', `reference FT… (got ${out.reference})`);
    ok(/LAM PHUONG DUY chuyen test/.test(out.description), `description = ND (got ${out.description})`);
  }

  {
    const out = convertNotiMb(
      'TK 0932111222|GD: −8,001,000VND 02/12/26 21:50 |SD: 83,148,099VND|ND: thanh toan the',
    );
    ok(out.account === '0932111222', `account số (got ${out.account})`);
    ok(out.signed_amount === -8001000 && out.amount === 8001000, `tiền ra (got ${out.signed_amount})`);
    ok(out.balance === 83148099, `balance (got ${out.balance})`);
    ok(out.reference === null, 'không có FT → reference null');
  }

  {
    const out = convertNotiMb('TK 1|GD: +5,000VND 01/12/26 10:00|ND: nhan tien');
    ok(out.balance === null, 'thiếu SD → balance null');
    ok(out.signed_amount === 5000, 'vẫn parse được tiền');
  }

  {
    const out = convertNotiMb(
      'Thông báo biến động số dư\n'
      + 'MB VISA: SD THE [484804....9144]|Ngày GD: [2026-12-05 18:48:10]|Số tiền GD: +2,000 VND|'
      + 'TKTT: 0376531367|Nội dung GD: Giao dịch cộng tiền vào thẻ qua EMB http://bit.ly/Khuyen_mai_the;',
    );
    ok(out.account === '484804....9144', `thẻ: số thẻ (got ${out.account})`);
    ok(out.card_type === 'credit', `thẻ: card_type credit (got ${out.card_type})`);
    ok(out.signed_amount === 2000, 'thẻ: cộng tiền = tiền vào');
    ok(out.balance === null, 'thẻ: không có số dư → null');
    ok(out.description === 'Giao dịch cộng tiền vào thẻ qua EMB http://bit.ly/Khuyen_mai_the; · 2026-12-05 18:48:10',
      `thẻ: Nội dung GD + giờ vào description (got ${JSON.stringify(out.description)})`);
  }

  {
    let t = '';
    try { convertNotiMb(123); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiMb('GD: +2,000VND'); } catch (e) { a = 'err'; }
    ok(a === 'err', 'thiếu TK → ném');
    let b = '';
    try { convertNotiMb('TK 1|SD: 5,000VND'); } catch (e) { b = 'err'; }
    ok(b === 'err', 'thiếu GD → ném');
  }

  console.log('mb-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
