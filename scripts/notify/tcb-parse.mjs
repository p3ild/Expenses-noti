import { normText } from '../core-engine/string-util.mjs';

const AMOUNT_LABELLED = /Số tiền GD:[ \t]*([+\-−])[ \t]*(?:VND[ \t]*)?([+\-−]?[ \t]*[\d.,]+)[ \t]*(?:VND|VNĐ|đ)?/i;

const AMOUNT_LABELLED_PLAIN = /So tien GD:[ \t]*([+\-−])[ \t]*([+\-−]?[ \t]*[\d.,]+)[ \t]*(?:VND|VNĐ|đ)?/i;

const AMOUNT_BARE = /(?:^|\n)[ \t]*([+\-−])[ \t]*VND[ \t]*([\d.,]+)/i;

export function convertNotiTcb(body) {
  if (typeof body !== 'string') {
    throw new TypeError('Expected notification body text');
  }

  const text = body
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .trim();

  const lines = text.split('\n');

  const find = (re) => lines.find((l) => re.test(normText(l))) ?? null;

  const accountLine = find(/(?:tk|tai khoan)[ \t]*:?[ \t]*\d/i);
  const cardLine = find(/^the[ \t]+\d[\d .]*\d[ \t]*$/i);
  const balanceLine = find(/so du[ \t]*:?[ \t]*(?:vnd[ \t]*)?[\d.,]/i);
  const limitLine = find(/han muc (?:kha dung|con lai)[ \t]*:?[ \t]*(?:vnd[ \t]*)?[\d.,]/i);

  const amtMatch = text.match(AMOUNT_LABELLED) || text.match(AMOUNT_LABELLED_PLAIN);
  const bareMatch = amtMatch ? null : text.match(AMOUNT_BARE);

  if (!amtMatch && !bareMatch) {
    throw new Error('Invalid TCB notification format (thiếu số tiền)');
  }

  const account = accountLine
    ? ((accountLine.match(/(\d+)/) || [])[1] ?? '')
    : ((cardLine?.match(/(\d{4,})[ \t]*$/) || [])[1] ?? '');

  let sign, rawAmount;
  if (amtMatch) {
    sign = amtMatch[1];
    rawAmount = amtMatch[2];
  } else {
    sign = bareMatch[1];
    rawAmount = bareMatch[2];
  }
  const amount = Number(String(rawAmount).replace(/[.,]/g, ''));
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid amount');

  const isIn = sign === '+';

  const balanceRaw = (
    balanceLine?.match(/Số dư[ \t]*:?[ \t]*([^\n]+)/i)?.[1]
    ?? balanceLine?.match(/So du[ \t]*:?[ \t]*([^\n]+)/i)?.[1]
    ?? ''
  ).trim();

  const balNum = (balanceRaw.replace(/^VND[ \t]*/i, '').match(/^[\d.,]+/)?.[0] ?? '');
  const limitRaw = (
    limitLine?.match(/Hạn mức[ \t]+(?:khả dụng|còn lại)[ \t]*:?[ \t]*([^\n]+)/i)?.[1]
    ?? limitLine?.match(/Han muc[ \t]+(?:kha dung|con lai)[ \t]*:?[ \t]*([^\n]+)/i)?.[1]
    ?? ''
  ).trim();
  const limitNum = (limitRaw.replace(/^VND[ \t]*/i, '').match(/^[\d.,]+/)?.[0] ?? '');
  const balance = balNum
    ? Number(balNum.replace(/[.,]/g, ''))
    : (limitNum ? Number(limitNum.replace(/[.,]/g, '')) : null);

  const LABEL_RES = [
    /(?:Tài khoản|Tai khoan|TK)[ \t]*:?[ \t]*\d+/gi,
    /(?:Số tiền GD|So tien GD):[ \t]*[+\-−]?[ \t]*(?:VND[ \t]*)?[\d.,]+[ \t]*(?:VND|VNĐ|đ)?/gi,
    /(?:Hạn mức khả dụng|Hạn mức còn lại|Han muc kha dung|Han muc con lai)[ \t]*:?[ \t]*(?:VND[ \t]*)?[\d.,]+[ \t]*(?:VND|VNĐ|đ)?/gi,
    /^[ \t]*Thẻ[ \t]+\d[\d .]*\d[ \t]*$/gim,
    /^[ \t]*The[ \t]+\d[\d .]*\d[ \t]*$/gim,
    /[+\-−][ \t]*VND[ \t]*[\d.,]+/gi,
    /(?:Số dư|So du)[ \t]*:?[ \t]*(?:VND[ \t]*)?[\d.,]+[ \t]*(?:VND|VNĐ|đ)?/gi,
  ];
  const stripLabels = (s) => LABEL_RES.reduce((acc, re) => acc.replace(re, ' '), s);
  const description = stripLabels(text)
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
    .trim();

  const reference = description.match(
    /M[aã][ \t]+tham[ \t]+chi[eế]u[ \t]*:?[ \t]*([A-Z0-9-]+)/i,
  )?.[1] ?? null;

  const posMatch = description.match(
    /GD THE QUA POS\s+SO THE\s+([0-9.*]+)\s+NGAY\s+(\d{1,2}\/\d{1,2}\/\d{4})?/i,
  );
  const card = posMatch ? posMatch[1] : '';

  const tid = (description.match(/\bTID\s+([A-Z0-9]+)/i) || [])[1] ?? '';
  const appcode = (description.match(/\bAPPCODE\s+([A-Z0-9]+)/i) || [])[1] ?? '';
  const cardPayment = Boolean(limitLine) || /thẻ tín dụng/i.test(text);

  return {
    bank: 'TCB',
    account,
    amount,
    signed_amount: isIn ? amount : -amount,
    balance,
    description,
    reference: reference || tid || null,

    ...(posMatch || cardPayment ? { card_type: 'credit' } : {}),

    ...(posMatch ? { card, appcode: appcode || null } : {}),
    ...(cardLine && !posMatch ? { card: account } : {}),
  };
}

export const parseTCBNotification = convertNotiTcb;

export function selftest() {
  const ok = (cond, msg) => {
    if (!cond) throw new Error(msg);
  };

  {
    const out = convertNotiTcb(
      'Tài khoản: 19001234567\n' +
      'Số tiền GD: - 80,000 VND\n' +
      'Số dư: 5,120,000 VND\n' +
      'Mã tham chiếu: ABC123XYZ\n',
    );
    ok(out.bank === 'TCB', 'bank = TCB');
    ok(out.account === '19001234567', `account (got ${out.account})`);
    ok(!('type' in out), 'không suy type (tạm thời)');
    ok(out.amount === 80000, `amount 80000 (got ${out.amount})`);
    ok(out.signed_amount === -80000, `signed_amount âm (got ${out.signed_amount})`);
    ok(out.balance === 5120000, `balance (got ${out.balance})`);
    ok(out.description === 'Mã tham chiếu: ABC123XYZ', `description (got ${JSON.stringify(out.description)})`);
    ok(out.reference === 'ABC123XYZ', `reference (got ${out.reference})`);
  }

  {
    const out = convertNotiTcb(
      'Tài khoản: 123\nSố tiền GD: + 1,380,378\nSố dư: 1,380,378',
    );
    ok(!('type' in out), 'không suy type (tạm thời)');
    ok(out.amount === 1380378, `amount (got ${out.amount})`);
    ok(out.signed_amount === 1380378, 'signed_amount dương');
    ok(out.balance === 1380378, 'balance');
    ok(out.description === '', 'không tường thuật → description rỗng');
    ok(out.reference === null, 'không mã tham chiếu → null');
  }

  {
    const out = convertNotiTcb(
      'Tài khoản : 42\r\nSố tiền GD: − 200,000 đ\r\nSố dư: 1.000.000đ\r\nnội dung chuyển khoản',
    );
    ok(out.signed_amount === -200000, 'dấu − (U+2212) = tiền ra');
    ok(out.amount === 200000, `amount (got ${out.amount})`);

    ok(out.balance === 1000000, `balance 1.000.000đ (got ${out.balance})`);
    ok(out.description === 'nội dung chuyển khoản', 'tường thuật giữ nguyên');
  }

  {
    const out = convertNotiTcb(
      '- VND 10,000\n' +
      'Tài khoản: 5506061994\n' +
      'Số dư: VND 59,593,875\n' +
      'LAM PHUONG DUY chuyen',
    );
    ok(out.account === '5506061994', `account (got ${out.account})`);
    ok(!('type' in out), 'không suy type (tạm thời)');
    ok(out.amount === 10000, `amount 10000 (got ${out.amount})`);
    ok(out.signed_amount === -10000, `signed_amount âm (got ${out.signed_amount})`);
    ok(out.balance === 59593875, `balance 59,593,875 (got ${out.balance})`);
    ok(out.description === 'LAM PHUONG DUY chuyen', `description (got ${JSON.stringify(out.description)})`);
    ok(out.reference === null, 'không mã tham chiếu → null');
  }

  {
    const out = convertNotiTcb('+ VND 1,380,378\nTài khoản: 9\nSố dư: VND 1,380,378');
    ok(out.signed_amount === 1380378 && out.amount === 1380378 && out.balance === 1380378, `kiểu 2 tiền vào (got ${JSON.stringify(out)})`);
    ok(out.description === '', 'kiểu 2 không tường thuật → rỗng');
  }

  {
    const out = convertNotiTcb(
      '- VND 59,000\nTài khoản: 5506061994\nSố dư: VND 57,444,875\n'
      + 'GD THE QUA POS SO THE 489044...6677 NGAY 02/12/2026 TAI CIRCLE KHN2157 HA NOI VN '
      + 'APPCODE 424230 TID 20309373',
    );
    ok(out.card === '489044...6677', `POS: mã thẻ che (got ${out.card})`);
    ok(out.appcode === '424230', `POS: APPCODE (got ${out.appcode})`);
    ok(out.reference === '20309373', `POS: TID làm mã tham chiếu (got ${out.reference})`);
    ok(out.card_type === 'credit', `POS: gợi ý card_type credit (got ${out.card_type})`);
    ok(out.signed_amount === -59000, 'POS: mua hàng = tiền ra');
  }

  {
    const out = convertNotiTcb('Tài khoản: 1\nSố tiền GD: - 10,000 VND\nSố dư: 90,000 VND\nchuyen tien');
    ok(!('card_type' in out) && !('card' in out), 'CK trơn: không gợi ý card_type/không có card');
  }

  {
    const out = convertNotiTcb(
      '- VND 25,000\nTài khoản: 5506061994 Số dư: VND 57,493,875 Devpild transfers money quickly via Zalo',
    );
    ok(out.account === '5506061994', `gộp 1 dòng: account (got ${out.account})`);
    ok(out.amount === 25000 && out.signed_amount === -25000, 'gộp 1 dòng: amount/signed');
    ok(out.balance === 57493875, `gộp 1 dòng: balance (got ${out.balance})`);
    ok(out.description === 'Devpild transfers money quickly via Zalo', `gộp 1 dòng: description (got ${JSON.stringify(out.description)})`);
  }

  {
    const out = convertNotiTcb(
      'Tài khoản: 7\nSố tiền GD: - 1,000\nSố dư: 9,000\nMa tham chieu: VN-99',
    );
    ok(out.reference === 'VN-99', `reference không dấu (got ${out.reference})`);
  }

  {
    const out = convertNotiTcb('+ VND 110,821\nTing ting! Lợi nhuận Sinh lời tự động đã về');
    ok(out.amount === 110821, `sinh lời: amount (got ${out.amount})`);
    ok(out.signed_amount === 110821, 'sinh lời: tiền VÀO (dấu +)');
    ok(out.account === '', `sinh lời: không có tài khoản → '' (got ${JSON.stringify(out.account)})`);
    ok(out.balance === null, `sinh lời: không có số dư → null (got ${out.balance})`);
    ok(out.description === 'Ting ting! Lợi nhuận Sinh lời tự động đã về',
      `sinh lời: tường thuật giữ nguyên (got ${JSON.stringify(out.description)})`);
    ok(out.reference === null, 'sinh lời: không mã tham chiếu');
  }

  {
    const out = convertNotiTcb('Tài khoản: 123\nSố tiền GD: + 500,000');
    ok(out.amount === 500000 && out.balance === null, 'thiếu số dư vẫn parse');
  }

  {
    const out = convertNotiTcb(
      'TK 5506061994 \nSo tien GD: -35,000 VND \nSo du: 10,741,357 VND\n'
      + 'LAM PHUONG DUY chuyen tien. Ma tham chieu 051824',
    );
    ok(out.account === '5506061994', `không dấu: account (got ${JSON.stringify(out.account)})`);
    ok(out.signed_amount === -35000, `không dấu: tiền ra 35.000 (got ${out.signed_amount})`);
    ok(out.balance === 10741357, `không dấu: số dư (got ${out.balance})`);
    ok(out.reference === '051824', `không dấu: mã tham chiếu (got ${JSON.stringify(out.reference)})`);
    ok(out.description === 'LAM PHUONG DUY chuyen tien. Ma tham chieu 051824',
      `không dấu: tường thuật sạch nhãn (got ${JSON.stringify(out.description)})`);
  }

  {
    const out = convertNotiTcb(
      '+ VND 16,980,000\nThẻ 4 .... .... 9510\nSố tiền GD: + VND 16,980,000\n'
      + 'Hạn mức khả dụng: VND 108,000,000\nThanh toán dư nợ thẻ tín dụng ngày 12/12/2026',
    );
    ok(out.account === '9510', `thẻ tín dụng: số thẻ cuối (got ${JSON.stringify(out.account)})`);
    ok(out.balance === 108000000, `thẻ tín dụng: hạn mức khả dụng → balance (got ${out.balance})`);
    ok(out.card_type === 'credit', `thẻ tín dụng: card_type credit (got ${out.card_type})`);
    ok(out.signed_amount === 16980000, 'thẻ tín dụng: thanh toán vào thẻ = tiền vào');
    ok(out.description === 'Thanh toán dư nợ thẻ tín dụng ngày 12/12/2026',
      `thẻ tín dụng: bỏ nhãn khỏi nội dung (got ${JSON.stringify(out.description)})`);
  }

  {
    let t = '';
    try { convertNotiTcb(123); } catch (e) { t = e.constructor.name; }
    ok(t === 'TypeError', `phi chuỗi → TypeError (got ${t})`);
    let f = '';
    try { convertNotiTcb('không phải thông báo TCB'); } catch (e) { f = e.constructor.name; }
    ok(f === 'Error', `sai định dạng → Error (got ${f})`);
  }

  console.log('tcb-parse selftest OK');
}

if (process.argv[1] === new URL(import.meta.url).pathname && process.argv.includes('--selftest')) {
  selftest();
}
