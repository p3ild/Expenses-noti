import assert from 'node:assert/strict';

import {
  TYPE_CASHBACK,
  TYPE_INTERNAL,
  TYPE_SPEND,
  TYPE_STATEMENT,
  classifyNotifications,
} from './classify.mjs';

const row = (patch) => ({
  id: '',
  app_key: 'x',
  account: 'A',
  transaction_type: '',
  signed_amount: '-10.000',
  description: '',
  notificationBody: '',
  received_at: '02/12/2026 10:00:00',
  card_type: 'debit',
  ...patch,
});

const cases = [
  row({ transaction_type: 'Hoàn tiền', signed_amount: '10.000', description: 'ghi chu' }),
  row({ description: 'hoan tien giao dich', signed_amount: '10.000' }),
  row({ description: 'thanh toan qua moca', card_type: 'debit' }),
  row({ signed_amount: '-20.000', card_type: 'credit', description: 'chi tieu the' }),
  row({
    signed_amount: '-30.000',
    card_type: 'credit',
    transaction_type: TYPE_SPEND,
    description: 'chi tieu the',
  }),
  row({ signed_amount: '40.000', card_type: 'credit', description: 'ghi chu' }),
  row({
    signed_amount: '-50.000',
    card_type: 'credit',
    transaction_type: TYPE_STATEMENT,
    description: 'chi tieu the',
  }),
  row({ transaction_type: 'Đối tượng trả nợ thẻ tín dụng', signed_amount: '60.000' }),
];

const casesTypes = classifyNotifications(cases);
assert.deepEqual(
  casesTypes,
  [
    'Hoàn tiền',
    'Hoàn tiền',
    TYPE_SPEND,
    TYPE_CASHBACK,
    TYPE_CASHBACK,
    '',
    TYPE_STATEMENT,
    'Đối tượng trả nợ thẻ tín dụng',
  ],
  'luật nội dung, credit override và type điền tay'
);

const sameDay = classifyNotifications([
  row({ id: '1', account: 'A', signed_amount: '-70.000', description: 'chuyen tien' }),
  row({ id: '2', account: 'B', signed_amount: '70.000', description: 'nhan tien' }),
]);
assert.deepEqual(sameDay, [TYPE_INTERNAL, TYPE_INTERNAL], 'ghép cặp cùng ngày khác tài khoản');

const crossDay = classifyNotifications([
  row({ id: '1', account: 'A', signed_amount: '-80.000', received_at: '02/12/2026 10:00:00' }),
  row({ id: '2', account: 'B', signed_amount: '80.000', received_at: '09/12/2026 10:00:00' }),
]);
assert.deepEqual(crossDay, [TYPE_INTERNAL, TYPE_INTERNAL], 'ghép cặp trong 8 ngày');

const sameAccount = classifyNotifications([
  row({ id: '1', account: 'A', signed_amount: '-90.000' }),
  row({ id: '2', account: 'A', signed_amount: '90.000' }),
]);
assert.deepEqual(sameAccount, ['', ''], 'cùng tài khoản không ghép');

const tooFar = classifyNotifications([
  row({ id: '1', account: 'A', signed_amount: '-95.000', received_at: '01/12/2026 10:00:00' }),
  row({ id: '2', account: 'B', signed_amount: '95.000', received_at: '20/12/2026 10:00:00' }),
]);
assert.deepEqual(tooFar, ['', ''], 'quá 8 ngày không ghép');

const statement = classifyNotifications([
  row({ signed_amount: '-100.000', description: 'tra tien the visa' }),
  row({ signed_amount: '-110.000', description: 'cafe' }),
]);
assert.deepEqual(
  statement,
  [TYPE_STATEMENT, ''],
  'tra tien còn trống thành thanh toán thẻ, khoản chi thường để trống'
);

const noPairOnCredit = classifyNotifications([
  row({ id: '1', account: 'A', card_type: 'credit', signed_amount: '-120.000' }),
  row({ id: '2', account: 'B', card_type: 'credit', signed_amount: '120.000' }),
]);
assert.deepEqual(noPairOnCredit, [TYPE_CASHBACK, ''], 'thẻ credit không ghép cặp chuyển nội bộ');

console.log('classify selftest OK');
