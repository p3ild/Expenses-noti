const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const CARD = /Thẻ tín dụng VIB\s+([0-9xX*]+)/i;

const AMOUNT = /phát sinh\s+([\d.,]+)\s*(?:VND|VNĐ|₫)/i;

const WHEN = /vào lúc\s+(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::\d{2})?/i;

export function convertNotiVib(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const card = (text.match(CARD) || [])[1] ?? '';
  if (!card) throw new Error('Invalid VIB notification format (thiếu số thẻ)');

  const amtMatch = text.match(AMOUNT);
  if (!amtMatch) throw new Error('Invalid VIB notification format (thiếu số tiền GD)');
  const amount = money(amtMatch[1]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

  const when = text.match(WHEN);
  const description = [`Thẻ tín dụng VIB ${card}`, when ? `${when[1]} ${when[2]}` : '']
    .filter(Boolean)
    .join(' · ');

  return {
    bank: 'VIB',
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
    const body = 'Thông báo phát sinh giao dịch\n'
      + 'Thẻ tín dụng VIB 4238***9743, phát sinh 14,943,000 VND vào lúc 2026-12-09 21:19:30';
    const r = convertNotiVib(body);
    ok(r.bank === 'VIB', 'bank = VIB');
    ok(r.account === '4238***9743', `số thẻ che (got ${r.account})`);
    ok(r.card_type === 'credit', 'thẻ tín dụng → credit');
    ok(r.amount === 14943000, `amount (got ${r.amount})`);
    ok(r.signed_amount === -14943000, 'phát sinh → âm');
    ok(r.balance === null, 'không có số dư → null');
    ok(r.description === 'Thẻ tín dụng VIB 4238***9743 · 2026-12-09 21:19',
      `nội dung (got ${JSON.stringify(r.description)})`);
    ok(r.reference === null, 'không có mã tham chiếu → null');
  }

  {
    const r = convertNotiVib('Thẻ tín dụng VIB 4238***9743, phát sinh 55,000 VND vào lúc 2026-12-10 08:00');
    ok(r.amount === 55000, `không giây vẫn khớp giờ (got ${r.amount})`);
    ok(r.description === 'Thẻ tín dụng VIB 4238***9743 · 2026-12-10 08:00',
      `nội dung không giây (got ${JSON.stringify(r.description)})`);
  }

  {
    let t = '';
    try { convertNotiVib(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiVib('phát sinh 1,000 VND'); } catch { a = 'err'; }
    ok(a === 'err', 'thiếu số thẻ → ném');
    let b = '';
    try { convertNotiVib('Thẻ tín dụng VIB 4238***9743'); } catch { b = 'err'; }
    ok(b === 'err', 'thiếu số tiền → ném');
  }

  console.log('vib-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
