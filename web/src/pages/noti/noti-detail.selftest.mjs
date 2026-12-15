import { createElement as h } from 'react';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importJsx, unescapeReact } from '../../shared/ui/jsx-harness.mjs';

globalThis.window = { APP_CONFIG: {} };

const { NotiCard, renderToStaticMarkup } = await importJsx(
  new URL('./noti-detail-page.jsx', import.meta.url)
);
const src = fs.readFileSync(new URL('./noti-detail-page.jsx', import.meta.url), 'utf8');

const html = (El, props) => unescapeReact(renderToStaticMarkup(h(El, props)));

const ROW = {
  id: 'abc123',
  app: 'Techcombank',
  bank: 'TCB',
  account: '5506061994',
  transaction_type: 'thanh toán thẻ',
  money_type: 'siêu thị',
  amount: '65.000',
  signed_amount: '-65.000',
  balance: '9.322.357',
  reference: '270712',
  card_type: 'debit',
  description: 'Devpild transfers money quickly via Zalo',
  received_at: '02/12/2026 13:27:34',
};

const hidden = html(NotiCard, { row: ROW, balHidden: true, onToggleBalance: () => {} });
const label = hidden.match(/<button[^>]*>[\s\S]*?Số dư[\s\S]*?<\/button>/);

assert(label, 'nhãn "Số dư" là nút bấm được (ẩn/hiện số dư ngay trên dòng nhãn)');
assert.match(label[0], /aria-pressed="true"/, 'nút nhãn báo đúng trạng thái đang che số dư');
assert.match(label[0], /aria-label="Hiện số dư"/, 'nút nhãn mang nhãn trợ năng "Hiện số dư"');
assert.match(
  label[0],
  /data-icon="eye"/,
  'icon mắt nằm CẠNH chữ nhãn, không phải một nút riêng dưới giá trị'
);

assert(!/<p[^>]*>\s*\*\*\*[\s\S]{0,80}<button/.test(hidden), 'giá trị số dư không còn chứa nút nào');
assert.equal((hidden.match(/\*+/g) || []).length, 1, 'đang che số dư: in một dãy dấu sao thay cho số dư');

const shown = html(NotiCard, { row: ROW, balHidden: false, onToggleBalance: () => {} });
assert(shown.includes('9.322.357'), 'bỏ che: in số dư thật');
assert.match(shown, /aria-pressed="false"/, 'bỏ che: nút nhãn báo aria-pressed=false');
assert.match(shown, /aria-label="Che số dư"/, 'bỏ che: nhãn trợ năng đổi thành "Che số dư"');
assert.match(shown, /data-icon="eye-slash"/, 'bỏ che: icon đổi sang eye-slash');

const noBalance = html(NotiCard, {
  row: { ...ROW, balance: '' },
  balHidden: true,
  onToggleBalance: () => {},
});
assert(!/aria-label="(Hiện|Che) số dư"/.test(noBalance), 'không có số dư thì không có nút bật/tắt số dư');

assert(hidden.includes('−65.000'), 'số tiền âm in dấu − (không phải dấu -)');
const incoming = html(NotiCard, {
  row: { ...ROW, amount: '1.380.378', signed_amount: '1.380.378' },
  balHidden: true,
  onToggleBalance: () => {},
});
assert(incoming.includes('+1.380.378'), 'số tiền dương in kèm dấu +');
assert.match(src, /signedMoney\(row\.signed_amount\)/, 'số tiền hiển thị qua signedMoney (một chỗ thêm dấu)');

assert.match(
  src,
  /const json = await callApi\(`\/notify\/\$\{encodeURIComponent\(id\)\}`\);/,
  'trang chi tiết tải ĐÚNG một thông báo theo id, không kéo cả danh sách'
);
assert.match(
  src,
  /setTypeOptions\(json\.type_options \|\| \[\]\)/,
  'danh sách Loại lấy từ type_options của chính response by-id'
);
assert.doesNotMatch(src, /callApi\('\/notify'\)/, 'không còn gọi cả danh sách rồi tự tìm dòng');

assert.match(
  src,
  /<SysRow k="Tiêu gì" v=\{row\.money_type\} \/>/,
  'thông tin hệ thống có dòng Tiêu gì đọc cột money_type'
);
assert.match(
  src,
  /<SysRow k="Loại thẻ \(credit\/debit\)" v=\{row\.card_type\} \/>/,
  'thông tin hệ thống có dòng Loại thẻ (credit/debit)'
);
assert.match(
  src,
  /<SysRow k="Sản phẩm thẻ" v=\{row\.card_product\} \/>/,
  'thông tin hệ thống có dòng Sản phẩm thẻ'
);
assert.match(src, /money_type: r\.money_type \|\| ''/, 'form nạp ô Tiêu gì từ cột money_type');
assert.match(src, /money_type: form\.money_type/, 'payload Lưu gửi money_type');
assert.match(src, /value=\{form\.money_type\}/, 'ô Tiêu gì? bind form.money_type');
assert.doesNotMatch(
  src,
  /label="Tiêu gì\?"[\s\S]{0,500}form\.transaction_type/,
  'ô Tiêu gì? không bind lẫn sang form.transaction_type'
);
assert.match(
  src,
  /'data-field': 'money_type', 'data-value': v/,
  'chip của ô Tiêu gì? ghi data-field money_type'
);
assert(
  src.includes('refs.money_type') && !src.includes('refs.transaction_type'),
  'gợi ý "Tiêu gì?" đọc refs.money_type, không mượn transaction_type của GD'
);
assert(
  src.includes('id="d-type"') && src.includes("'data-field': 'transaction_type', 'data-value': v"),
  'ô Loại trên trang chi tiết dùng chip transaction_type, không còn select'
);

for (const label of [
  'Ứng dụng gửi',
  'Thiết bị',
  'Loại (nhãn phân loại thông báo)',
  'Loại thẻ (credit/debit)',
  'Tiêu gì?',
  'Đối tượng tiêu',
  'Chủ thẻ',
  'Sản phẩm thẻ',
  'Ghi chú',
  'Nội dung noti (sửa thì server đọc lại số tiền / số dư / tài khoản)',
]) {
  assert(src.includes(label), `form Sửa trên trang chi tiết có nhãn "${label}" khớp popup`);
}
const detailOrder = ['d-type', 'd-money-type', 'd-card', 'd-app', 'd-device'];
for (let i = 1; i < detailOrder.length; i += 1) {
  assert(
    src.indexOf(`id="${detailOrder[i - 1]}"`) < src.indexOf(`id="${detailOrder[i]}"`),
    `trang chi tiết xếp ô ${detailOrder[i - 1]} trước ô ${detailOrder[i]}`
  );
}
assert(
  src.indexOf('id="d-device"') < src.indexOf('id={`d-${code}`}') &&
    src.indexOf('id={`d-${code}`}') < src.indexOf('id="d-noti"'),
  'trang chi tiết xếp các ô gán ref trước ô nội dung noti'
);
assert(!src.includes('Loại thẻ (gán)'), 'trang chi tiết không còn nhãn Loại thẻ (gán) trùng tên');

const SECRET = {
  ...ROW,
  description: '',
  noti: '',
  notificationBody: '',
  content: '',
  reference: '',
  secret: true,
  secret_note: 'thông báo chứa mã bảo mật (OTP) — hệ thống không lưu, không hiển thị',
};
const secretCard = html(NotiCard, { row: SECRET, balHidden: true, onToggleBalance: () => {} });
assert(secretCard.includes(SECRET.secret_note), 'dòng bí mật: thẻ bày lời nhắn thay cho nội dung giao dịch');
assert(
  !secretCard.includes('Nội dung giao dịch'),
  'dòng bí mật: thẻ không bày mục "Nội dung giao dịch" rỗng'
);
assert.match(
  src,
  /\{row\.secret \? \(\s*\n\s*<Section id="secret"/,
  'trang chi tiết thay mục Sửa bằng mục "Không hiển thị, không sửa" cho dòng bí mật'
);
assert.match(
  src,
  /\) : \(\s*\n\s*<Section id="edit" icon="pen" title="Sửa" open>/,
  'trang chi tiết chỉ bày form Sửa cho dòng thường (dòng bí mật đi nhánh kia)'
);

console.log('noti-detail selftest OK');
