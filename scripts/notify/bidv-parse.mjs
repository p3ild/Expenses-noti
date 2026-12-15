const money = (s) => Number(String(s).replace(/[.,]/g, ''));

export function convertNotiBidv(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\s+/g, ' ').trim();

  if (/Tài khoản thanh toán\s*:/i.test(text) && /Số dư cuối\s*:/i.test(text)) {
    const account = text.match(/Tài khoản thanh toán\s*:\s*([0-9xX*]+)/i)?.[1] ?? '';
    const amtMatch = text.match(/Số tiền\s*:\s*([+\-−])\s*([\d.,]+)\s*(?:VND|VNĐ|₫)/i);
    if (!account) throw new Error('Invalid BIDV debit format (thiếu số tài khoản)');
    if (!amtMatch) throw new Error('Invalid BIDV debit format (thiếu số tiền)');
    const amount = money(amtMatch[2]);
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

    const balRaw = text.match(/Số dư cuối\s*:\s*([\d.,]+)/i)?.[1] ?? '';
    const balance = balRaw ? money(balRaw) : null;
    const reference = text.match(/Mã giao dịch\s*:\s*([^\s]+)/i)?.[1] ?? null;
    const description = text.match(/Nội dung giao dịch\s*:\s*([\s\S]*)$/i)?.[1]?.trim() ?? '';

    const at = text.match(/^(\d{1,2}:\d{2})\s+(\d{1,2}\/\d{1,2}\/\d{4})/);
    const when = at ? `${at[2]} ${at[1]}` : '';
    const desc = [description, when].filter(Boolean).join(' · ');

    return {
      bank: 'BIDV',
      account,

      card_type: 'debit',
      amount,
      signed_amount: amtMatch[1] === '+' ? amount : -amount,
      balance,
      description: desc,
      reference,
    };
  }

  const card = text.match(/Thẻ\s+([0-9xX*]+)/i)?.[1] ?? '';
  if (!card) throw new Error('Invalid BIDV notification format (thiếu số thẻ)');

  if (/đến hạn thanh toán|dư nợ sao kê/i.test(text)) {
    const amtRaw = text.match(/dư nợ sao kê\s*:?\s*([\d.,]+)/i)?.[1] ?? '';
    const amount = money(amtRaw);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error('Invalid BIDV statement format (thiếu dư nợ sao kê)');
    }

    const description = text
      .replace(new RegExp(`^Thẻ\\s+${card.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i'), '')
      .replace(/\.?\s*Quý khách vui lòng bỏ qua[^.]*\.?\s*$/i, '')
      .trim();
    return {
      bank: 'BIDV',
      account: card,
      card_type: 'credit',
      amount,
      signed_amount: -amount,
      balance: null,
      description,
      reference: null,
    };
  }

  const amtRaw = text.match(/số tiền\s+([\d.,]+)\s*(?:VND|VNĐ|₫)/i)?.[1] ?? '';
  const amount = money(amtRaw);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('Invalid BIDV notification format (thiếu số tiền GD)');
  }

  const availRaw = text.match(/hạn mức khả dụng[^:]*:\s*([\d.,]+)/i)?.[1] ?? '';
  const balance = availRaw ? money(availRaw) : null;

  const tail = text.split(';').slice(1).map((s) => s.trim()).filter(Boolean);
  const when = tail.find((s) => /^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) ?? '';
  const merchant = tail.filter((s) => s !== when).join('; ');
  const description = [merchant, when].filter(Boolean).join(' · ');

  return {
    bank: 'BIDV',
    account: card,
    card_type: 'credit',
    amount,
    signed_amount: -amount,
    balance,
    description,
    reference: null,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const out = convertNotiBidv(
      'Thẻ 3565xx0675, số tiền 5,000,000 VND, hạn mức khả dụng tạm tính: 14,689,034 VND; '
      + 'ZaloPay*PRUDENTIAL ; 25/11/2026 07:55:00',
    );
    ok(out.bank === 'BIDV', 'bank = BIDV');
    ok(out.card_type === 'credit', `phát sinh: cardType credit (got ${out.card_type})`);
    ok(out.account === '3565xx0675', `số thẻ che (got ${out.account})`);
    ok(out.amount === 5000000, `amount (got ${out.amount})`);
    ok(out.signed_amount === -5000000, `chi tiêu → âm (got ${out.signed_amount})`);
    ok(out.balance === 14689034, `hạn mức khả dụng = số dư (got ${out.balance})`);
    ok(out.description === 'ZaloPay*PRUDENTIAL · 25/11/2026 07:55:00', `mô tả merchant + giờ GD (got ${JSON.stringify(out.description)})`);
    ok(out.reference === null, 'không có mã tham chiếu');
  }

  {
    const out = convertNotiBidv(
      'Thẻ 3565xx0675 đến hạn thanh toán ngày 07/12/2026, dư nợ sao kê: 5,000,000 VND, '
      + 'số tiền thanh toán tối thiểu: 250,000 VND. Quý khách vui lòng bỏ qua thông báo này nếu đã thanh toán',
    );
    ok(out.card_type === 'credit', `sao kê: cardType credit (got ${out.card_type})`);
    ok(out.account === '3565xx0675', `sao kê: số thẻ (got ${out.account})`);
    ok(out.amount === 5000000, `sao kê: dư nợ = amount (got ${out.amount})`);
    ok(out.signed_amount === -5000000, 'sao kê: khoản phải trả → âm');
    ok(out.balance === null, 'sao kê: không có số dư');
    ok(/đến hạn thanh toán ngày 07\/12\/2026/.test(out.description), `sao kê: mô tả có hạn (got ${JSON.stringify(out.description)})`);
    ok(/tối thiểu:\s*250,000/.test(out.description), 'sao kê: mô tả có số tối thiểu');
    ok(!/Quý khách/.test(out.description), 'sao kê: bỏ câu khuyến cáo cuối');
  }

  {
    const out = convertNotiBidv(
      '12:37 26/10/2026 Tài khoản thanh toán: 1260932233 Số tiền: - 11,000 VND '
      + 'Số dư cuối: 123,574 VND Mã giao dịch: 0791Xhsk-8D8eBLQzM '
      + 'Nội dung giao dịch: THU PHI BSMS T09/2026 CIF 9418539',
    );
    ok(out.card_type === 'debit', `debit: cardType (got ${out.card_type})`);
    ok(out.account === '1260932233', `debit: số tài khoản (got ${out.account})`);
    ok(out.amount === 11000 && out.signed_amount === -11000, `debit: tiền ra (got ${out.signed_amount})`);
    ok(out.balance === 123574, `debit: số dư cuối (got ${out.balance})`);
    ok(out.reference === '0791Xhsk-8D8eBLQzM', `debit: mã giao dịch (got ${out.reference})`);
    ok(/THU PHI BSMS T09\/2026/.test(out.description), `debit: nội dung (got ${JSON.stringify(out.description)})`);
    ok(/26\/10\/2026 12:37/.test(out.description), `debit: thời điểm GD đảo về ngày-trước (got ${JSON.stringify(out.description)})`);
  }

  {
    const out = convertNotiBidv(
      '08:00 02/12/2026 Tài khoản thanh toán: 1260932233 Số tiền: + 2,000,000 VND '
      + 'Số dư cuối: 2,123,574 VND Mã giao dịch: ABC1 Nội dung giao dịch: nhan tien',
    );
    ok(out.signed_amount === 2000000, `debit: tiền vào dương (got ${out.signed_amount})`);
    ok(out.balance === 2123574, 'debit: số dư');
  }

  {
    let t = '';
    try { convertNotiBidv(1); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiBidv('số tiền 5,000,000 VND'); } catch (e) { a = 'err'; }
    ok(a === 'err', 'thiếu số thẻ → ném');
    let b = '';
    try { convertNotiBidv('Thẻ 1234'); } catch (e) { b = 'err'; }
    ok(b === 'err', 'thiếu số tiền → ném');
  }

  console.log('bidv-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
