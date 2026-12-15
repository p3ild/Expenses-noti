const money = (s) => Number(String(s).replace(/[.,]/g, ''));

const SPEND = /\bthẻ\s+(.+?)\s+(\d{4,6})\s+giao dịch\s+([+\-−]?)\s*([\d.,]+)\s*(?:VND|VNĐ|₫)([\s\S]*)$/i;

const PAY = /\bthanh toán\s+([+\-−]?)\s*([\d.,]+)\s*(?:VND|VNĐ|₫)\s+vào thẻ\s+(.+?)\s+(\d{4,6})/i;

const TRANSFER = /\bchuyển\s+([+\-−]?)\s*([\d.,]+)\s*(?:VND|VNĐ|₫)\s+vào thẻ\s+(.+?)\s+(\d{4,6})([\s\S]*)$/i;

const REF = /Mã giao dịch\s+([A-Za-z0-9]{4,})/i;

const CREDIT_LIMIT = /Hạn mức khả dụng\s*:\s*(?:VND\s*)?([\d.,]+)/i;

const AVAIL_BALANCE = /Số dư khả dụng\s*:\s*(?:VND\s*)?([\d.,]+)/i;

const TAIL_CUT = /Mã giao dịch|Hạn mức|Số dư khả dụng|Liên hệ/i;

const squash = (s) => String(s).replace(/\s+/g, ' ').trim();

const cleanMerchant = (s) => {
  const t = squash(s);
  return t.endsWith('.') && t[t.length - 2] !== '.' ? t.slice(0, -1).trimEnd() : t;
};

const merchantOf = (tail) => {
  const head = String(tail).split(TAIL_CUT)[0] ?? '';
  return cleanMerchant(head.replace(/^\s*(?:tại|Tại|TAI)\s+/i, ''));
};

export function isSacombankCard(body) {
  const text = typeof body === 'string' ? body.normalize('NFC') : '';
  return SPEND.test(text) || PAY.test(text) || TRANSFER.test(text);
}

export function convertNotiSacombankCard(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }
  const text = body.normalize('NFC').replace(/\r\n?/g, '\n').trim();

  const spend = text.match(SPEND);
  const pay = spend ? null : text.match(PAY);
  const transfer = spend || pay ? null : text.match(TRANSFER);
  if (!spend && !pay && !transfer) {
    throw new Error('Invalid SACOMBANK card notification format (không thấy giao dịch thẻ)');
  }

  const cardName = squash(spend ? spend[1] : pay ? pay[3] : transfer[3]);
  const account = spend ? spend[2] : pay ? pay[4] : transfer[4];

  const amount = money(spend ? spend[4] : pay ? pay[2] : transfer[2]);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

  const limitRaw = (text.match(CREDIT_LIMIT) || [])[1] ?? '';
  const balRaw = (text.match(AVAIL_BALANCE) || [])[1] ?? '';
  const balance = limitRaw ? money(limitRaw) : (balRaw ? money(balRaw) : null);

  const transferTail = transfer
    ? cleanMerchant(String(transfer[5] ?? '').replace(/^\s*[-–—]\s*/, ''))
    : '';
  const merchant = spend ? merchantOf(spend[5]) : transferTail;
  const reference = (text.match(REF) || [])[1] ?? null;

  const card_type = /credit|\bcre\b/i.test(cardName) || limitRaw ? 'credit' : 'debit';

  return {
    bank: 'SACOMBANK',
    account,
    card_type,
    amount,
    signed_amount: spend ? -amount : amount,
    balance,
    description: merchant || `Thanh toán vào thẻ ${cardName} ${account}`,
    reference,
  };
}

export function selftest() {
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  {
    const body = 'Sacombankpay: Thông báo giao dịch\n'
      + 'Ngày 08/12/2026 14:09 thẻ Amex Credit 3537 giao dịch 1,898,181 VND tại VIETNAM AIRLINES M... '
      + 'Mã giao dịch 705333. Hạn mức khả dụng: 39,217,136 VND. Liên hệ 1800585888/+842835266060';
    ok(isSacombankCard(body), 'isSacombankCard nhận ra thông báo chi tiêu thẻ');
    const r = convertNotiSacombankCard(body);
    ok(r.bank === 'SACOMBANK', `bank (got ${r.bank})`);
    ok(r.account === '3537', `số thẻ (got ${r.account})`);
    ok(r.card_type === 'credit', `thẻ Credit → credit (got ${r.card_type})`);
    ok(r.amount === 1898181, `amount (got ${r.amount})`);
    ok(r.signed_amount === -1898181, `chi tiêu → âm (got ${r.signed_amount})`);
    ok(r.balance === 39217136, `hạn mức khả dụng vào balance (got ${r.balance})`);
    ok(r.description === 'VIETNAM AIRLINES M...', `nội dung = nơi chi tiêu (got ${JSON.stringify(r.description)})`);
    ok(r.reference === '705333', `mã giao dịch (got ${r.reference})`);
  }

  {
    const body = 'Sacombankpay: Thông báo\n'
      + 'Ngày 07/12/2026 09:01 Cảm ơn Quý khách đã thanh toán 2,000 VND vào thẻ Amex Platinum Credit 3537.'
      + 'Số dư khả dụng: 41,177,994 VND. Liên hệ 1800585888/+842835266060';
    ok(isSacombankCard(body), 'isSacombankCard nhận ra thông báo thanh toán vào thẻ');
    const r = convertNotiSacombankCard(body);
    ok(r.account === '3537', `số thẻ (got ${r.account})`);
    ok(r.card_type === 'credit', `thẻ Credit → credit (got ${r.card_type})`);
    ok(r.amount === 2000 && r.signed_amount === 2000, `tiền vào thẻ → dương (got ${r.signed_amount})`);
    ok(r.balance === 41177994, `số dư khả dụng vào balance (got ${r.balance})`);
    ok(r.description === 'Thanh toán vào thẻ Amex Platinum Credit 3537',
      `nội dung (got ${JSON.stringify(r.description)})`);
    ok(r.reference === null, `không có mã giao dịch → null (got ${r.reference})`);
  }

  {
    const body = 'Sacombankpay: Thông báo giao dịch\n'
      + 'Ngày 08/12/2026 14:09 thẻ Visa Debit 8842 giao dịch -250,000 VND tại GRAB . Mã giao dịch AB1234.';
    const r = convertNotiSacombankCard(body);
    ok(r.card_type === 'debit', `không có Credit/Hạn mức → debit (got ${r.card_type})`);
    ok(r.amount === 250000 && r.signed_amount === -250000, `dấu trừ trong body không nhân đôi (got ${r.signed_amount})`);
    ok(r.balance === null, 'không có số dư → null');
    ok(r.description === 'GRAB', `nội dung cắt dấu chấm cuối (got ${JSON.stringify(r.description)})`);
  }

  {
    const body = 'Sacombankpay: Thông báo giao dịch\n'
      + 'Ngày 08/12/2026 14:09 thẻ Amex Credit 3537 giao dịch 55,000 VND tại SHOPEEPAY.';
    const r = convertNotiSacombankCard(body);
    ok(r.amount === 55000, `thiếu Mã giao dịch vẫn bóc được tiền (got ${r.amount})`);
    ok(r.reference === null, 'thiếu Mã giao dịch → reference null');
    ok(r.description === 'SHOPEEPAY', `nội dung (got ${JSON.stringify(r.description)})`);
  }

  {
    const nfd = ('Sacombankpay: Thông báo\nNgày 05/12/2026 12:22 Cảm ơn Quý khách đã thanh toán 2,000 VND '
      + 'vào thẻ VS payWave Cre Platinum Cashback 2927.Số dư khả dụng: 30,002,000 VND. '
      + 'Liên hệ 1800585888/+842835266060').normalize('NFD');
    ok(isSacombankCard(nfd), 'chuỗi dấu rời (NFD) vẫn nhận ra thông báo thanh toán vào thẻ');
    const r = convertNotiSacombankCard(nfd);
    ok(r.account === '2927' && r.amount === 2000, `NFD bóc được thẻ + tiền (got ${JSON.stringify([r.account, r.amount])})`);
  }

  {
    const body = 'Sacombankpay: Thông báo\n'
      + '11/12/26 21:01 Chuyển 680,000VND vào thẻ VS payWave Cre Platinum Cashback 2927 '
      + '- HOAN TIEN GD KY TBGD 11.2026';
    ok(isSacombankCard(body), 'isSacombankCard nhận ra lệnh Chuyển vào thẻ');
    const r = convertNotiSacombankCard(body);
    ok(r.account === '2927', `chuyển vào thẻ: số thẻ (got ${r.account})`);
    ok(r.card_type === 'credit', `chuyển vào thẻ: Cre → credit (got ${r.card_type})`);
    ok(r.amount === 680000 && r.signed_amount === 680000, `chuyển vào thẻ: tiền vào (got ${r.signed_amount})`);
    ok(r.balance === null, 'chuyển vào thẻ: không có số dư → null');
    ok(r.description === 'HOAN TIEN GD KY TBGD 11.2026',
      `chuyển vào thẻ: nội dung (got ${JSON.stringify(r.description)})`);
  }

  {
    ok(!isSacombankCard('SACOMBANK PAY: Thông báo giao dịch\nNgày 05/12/2026 12:21 TK: 021406061994. PS: +10,000 VND.'),
      'thông báo tài khoản có PS: không bị nhận nhầm');
    ok(!isSacombankCard(123) && !isSacombankCard(''), 'đầu vào không phải chuỗi → false');

    let t = '';
    try { convertNotiSacombankCard(123); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let a = '';
    try { convertNotiSacombankCard('Sacombankpay: Thông báo giao dịch không có thẻ'); } catch { a = 'err'; }
    ok(a === 'err', 'thiếu giao dịch thẻ → ném');
  }

  console.log('sacombank-card-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
