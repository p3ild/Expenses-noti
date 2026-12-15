import assert from 'node:assert/strict';
import { NO_TYPE, notiFiltered } from './noti-filter.js';

const ROWS = [
  { id: 'a', received_at: '16/12/2026 10:00:00', app: 'Techcombank', account: '5506 0619 94', transaction_type: 'thanh toán thẻ', money_type: '', card_type: 'credit', device_detail: 'iPhone', unparsed: '', note: 'ăn trưa' },
  { id: 'b', received_at: '15/12/2026 09:00:00', app: 'MB Bank', account: '9704 2222 2350', transaction_type: '', money_type: '', card_type: 'debit', device_detail: 'iPhone', unparsed: 'số dư', note: '' },
  { id: 'c', received_at: '', app: '', account: '', transaction_type: '', money_type: '', card_type: '', device_detail: '', unparsed: '', note: 'Shopee' },
  { id: 'd', received_at: '14/12/2026 08:00:00', app: 'Techcombank', account: '5506061994', transaction_type: 'thanh toán thẻ', money_type: 'Cafe', card_type: '', device_detail: 'Android', unparsed: 'OTP', note: '' },
];

const ids = (list) => list.map((r) => r.id).join(',');

assert.equal(ids(notiFiltered(ROWS, {})), 'a,b,d,c', 'không lọc: sắp mới nhất trước, dòng không ngày xuống cuối');

assert.equal(ids(notiFiltered(ROWS, { parse: 'unparsed' })), 'b,d', 'lọc tình trạng parse');
assert.equal(ids(notiFiltered(ROWS, { type: NO_TYPE })), 'b,c', 'lọc (chưa phân loại) khi cả transType lẫn moneyType đều rỗng');
assert.equal(ids(notiFiltered(ROWS, { type: 'thanh toán thẻ' })), 'a,d', 'lọc đúng loại');
assert.equal(ids(notiFiltered(ROWS, { type: 'Cafe' })), 'd', 'loại gộp: khớp cả moneyType');
assert.equal(ids(notiFiltered(ROWS, { type: `Cafe${' · '}thanh toán thẻ` })), 'a,d',
  'loại gộp: chip transType và moneyType đứng chung một ô');
assert.equal(ids(notiFiltered(ROWS, { device: 'iPhone' })), 'a,b', 'lọc theo thiết bị');
assert.equal(ids(notiFiltered(ROWS, { device: NO_TYPE })), 'c', 'lọc (chưa rõ) thiết bị');
assert.equal(ids(notiFiltered(ROWS, { device: `iPhone${' · '}Android` })), 'a,b,d', 'thiết bị: chọn nhiều giá trị');
assert.equal(ids(notiFiltered(ROWS, { card: NO_TYPE })), 'd,c', 'lọc (chưa chọn) loại thẻ');
assert.equal(ids(notiFiltered(ROWS, { app: NO_TYPE })), 'c', 'lọc (chưa rõ) ứng dụng');
assert.equal(ids(notiFiltered(ROWS, { app: 'MB Bank' })), 'b', 'lọc theo ứng dụng');

assert.equal(ids(notiFiltered(ROWS, { app: `Techcombank${' · '}MB Bank` })), 'a,b,d',
  'ứng dụng: chọn nhiều chip thì lấy dòng khớp BẤT KÌ giá trị nào');
assert.equal(ids(notiFiltered(ROWS, { type: `thanh toán thẻ${' · '}${NO_TYPE}` })), 'a,b,d,c',
  'loại: gộp được cả nhãn thật lẫn (không loại)');
assert.equal(ids(notiFiltered(ROWS, { parse: `unparsed${' · '}parsed` })), 'a,b,d,c',
  'parse: chọn cả chưa parse lẫn đã parse thì không loại dòng nào');
assert.equal(ids(notiFiltered(ROWS, { card: `credit${' · '}debit` })), 'a,b', 'loại thẻ: chọn nhiều giá trị');
assert.equal(ids(notiFiltered(ROWS, { app: 'Techcombank', type: `thanh toán thẻ${' · '}${NO_TYPE}` })), 'a,d',
  'ô nhiều lựa chọn vẫn AND với điều kiện khác');

assert.equal(ids(notiFiltered(ROWS, { account: '2350' })), 'b', 'lọc tài khoản bỏ khoảng trắng');
assert.equal(ids(notiFiltered(ROWS, { account: '55060619' })), 'a,d', 'gõ vài số cuối vẫn khớp');

assert.equal(ids(notiFiltered(ROWS, { text: 'shopee' })), 'c', 'tìm trong mọi trường');
assert.equal(ids(notiFiltered(ROWS, { text: 'techcombank' })), 'a,d', 'tìm không phân biệt hoa thường');
assert.equal(ids(notiFiltered(ROWS, { text: '16/12/2026' })), 'a', 'tìm được cả ngày');

assert.equal(ids(notiFiltered(ROWS, { app: 'Techcombank', text: 'ăn' })), 'a', 'nhiều điều kiện cùng lúc');
assert.equal(notiFiltered(ROWS, { text: 'không có gì' }).length, 0, 'không khớp thì rỗng');
assert.equal(notiFiltered([], {}).length, 0, 'danh sách rỗng vẫn chạy');

const input = [...ROWS];
notiFiltered(input, {});
assert.deepEqual(input.map((r) => r.id), ROWS.map((r) => r.id), 'không sửa mảng gốc');

console.log('noti-filter selftest OK');
