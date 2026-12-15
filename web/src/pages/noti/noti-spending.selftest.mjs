import assert from 'node:assert/strict';

import { calendarData, paretoData, spendingRecords, spendingSummary, spendingView } from './noti-spending.js';

const ROWS = [
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: 'Cafe',
    transaction_type: '',
    signed_amount: '-50.000',
    description: 'Cafe A',
    received_at: '02/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: '',
    signed_amount: '-30.000',
    description: 'Mua do',
    received_at: '02/12/2026 11:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Hoàn tiền',
    signed_amount: '10.000',
    description: 'HOAN TIEN GD KY',
    received_at: '03/12/2026 11:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Thanh toán thẻ',
    signed_amount: '-100.000',
    description: 'tra tien the',
    received_at: '03/12/2026 12:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Chuyển nội bộ',
    signed_amount: '-5.000',
    description: 'LAM PHUONG DUY chuyen tien',
    received_at: '04/12/2026 10:00:00',
  },
  {
    app: 'MB Bank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Chuyển nội bộ',
    signed_amount: '5.000',
    description: 'LAM PHUONG DUY chuyen tien',
    received_at: '04/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: '',
    signed_amount: '-7.000',
    description: 'chuyen tien le',
    received_at: '04/12/2026 13:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Tiêu dùng',
    signed_amount: '-20.000',
    description: 'THANH TOAN QUA MOCA SO THE 1234',
    received_at: '05/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'thanh toán thẻ',
    signed_amount: '-15.000',
    description: 'THANH TOAN QUA MOCA SO THE 1234',
    received_at: '05/12/2026 11:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: 'Khác',
    transaction_type: '',
    signed_amount: '-1.000',
    description: 'Cafe B',
    received_at: '06/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'thanh toán thẻ',
    signed_amount: '-40.000',
    description: 'Thanh toan the lp',
    received_at: '05/12/2026 12:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: '',
    signed_amount: '100.000',
    description: 'Luong thang 12',
    received_at: '06/12/2026 12:00:00',
  },
  {
    app: 'MB Bank',
    card_type: 'credit',
    money_type: '',
    transaction_type: 'Tiêu hoàn',
    signed_amount: '-2.000',
    description: 'Giao dịch chi tiêu tại SIEU THI',
    received_at: '06/12/2026 13:00:00',
  },
];

const records = spendingRecords(ROWS);
const kinds = records.map((record) => `${record.kind}:${record.reason}`);
assert.deepEqual(
  kinds,
  [
    'expense:',
    'expense:',
    'refund:',
    'excluded:repayment',
    'excluded:transfer',
    'excluded:transfer',
    'expense:',
    'expense:',
    'excluded:repayment',
    'expense:',
    'excluded:repayment',
    'excluded:income',
    'excluded:cashback',
  ],
  'phân loại đúng khoản chi, hoàn tiền, chuyển nội bộ, trả nợ và thu nhập'
);
assert.equal(records[0].out, 50_000, 'khoản chi giữ số tiền ra');
assert.equal(records[0].spending, 50_000, 'khoản chi cộng vào chi tiêu');
assert.equal(records[2].spending, -10_000, 'hoàn tiền trừ vào chi tiêu');
assert.equal(records[4].spending, 0, 'type Chuyển nội bộ không tính chi');
assert.equal(records[6].spending, 7_000, 'khoản chi không có type vẫn được tính');
assert.equal(records[7].kind, 'expense', 'type Tiêu dùng là khoản chi');
assert.equal(records[8].kind, 'excluded', 'type thanh toán thẻ thắng nội dung giống mua hàng');
assert.equal(records[10].kind, 'excluded', 'trả nợ thẻ không tính chi');
assert.equal(records[11].kind, 'excluded', 'tiền vào không phải khoản chi');

assert.deepEqual(
  spendingSummary(records),
  { gross: 108_000, refund: 10_000, net: 98_000, count: 5 },
  'tổng chi gộp, hoàn tiền và chi ròng tách riêng'
);

const pareto = paretoData(records, 'amount');
assert.equal(pareto.total, 108_000, 'pareto cộng đúng tổng chi');
assert.equal(pareto.rows[0].label, '(chưa phân loại)', 'nhóm lớn nhất đứng đầu');
assert.equal(pareto.rows[0].value, 57_000, 'giá trị nhóm chưa phân loại gồm ba khoản chi');
assert.equal(pareto.rows[1].label, 'Cafe', 'nhóm Cafe đứng thứ hai');
assert.equal(pareto.vitalCount, 2, 'hai nhóm đầu đã vượt 80%');
assert.equal(pareto.rows[2].vital, false, 'nhóm sau ngưỡng 80% không được đánh dấu');
assert.ok(Math.abs(pareto.top3Percent - 100) < 1e-9, 'top 3 cộng đủ 100%');

const paretoCount = paretoData(records, 'count');
assert.equal(paretoCount.total, 5, 'đo bằng số GD đếm đúng');
assert.equal(paretoCount.rows[0].value, 3, 'nhóm chưa phân loại có ba GD');

const calendar = calendarData(records, 'amount', '2026-12-02', '2026-12-06');
assert.equal(calendar.months.length, 1, 'một tháng trong khoảng');
assert.equal(calendar.months[0].weeks.length, 5, 'tháng 12/2026 trải năm hàng tuần');
assert.equal(calendar.max, 80_000, 'thang màu lấy ngày chi lớn nhất');
assert.equal(calendar.summary.daysWith, 4, 'bốn ngày có chi');
assert.equal(calendar.summary.daysWithout, 1, 'một ngày không chi');
assert.equal(calendar.summary.total, 108_000, 'lịch cộng đúng tổng chi');
assert.equal(calendar.summary.highest.date, '2026-12-02', 'ngày cao nhất đúng');
assert.equal(calendar.summary.weekday, 87_000 / 3, 'trung bình ngày thường chỉ tính ngày trong khoảng');
assert.equal(calendar.summary.weekend, 21_000 / 2, 'trung bình cuối tuần chỉ tính ngày trong khoảng');

const crossMonth = calendarData(records, 'amount', '2026-11-28', '2026-12-06');
assert.deepEqual(
  crossMonth.months.map((month) => month.label),
  ['Tháng 11/2026', 'Tháng 12/2026'],
  'khoảng nhiều tháng trả về đủ tháng'
);

const byDay = spendingView(records, { selectedDate: '2026-12-02' });
assert.equal(byDay.heatmap.length, 2, 'chọn ngày lọc heatmap đúng ngày');
assert.equal(
  byDay.daily.reduce((sum, day) => sum + day.value, 0),
  108_000,
  'biểu đồ ngày không mất dữ liệu'
);
assert.equal(byDay.calendar.summary.total, 108_000, 'lịch không bị lọc theo ngày đang chọn');

const invalidDay = spendingView(records, { selectedDate: '2026-12-03' });
assert.equal(invalidDay.selectedDate, '', 'ngày không có khoản chi thì bỏ chọn');
assert.equal(invalidDay.heatmap.length, 5, 'bỏ chọn ngày thì heatmap trả lại đủ khoản chi');

const cafe = spendingView(records, { moneyType: 'Cafe' });
assert.equal(
  cafe.daily.reduce((sum, day) => sum + day.value, 0),
  50_000,
  'biểu đồ ngày lọc theo tiêu gì'
);
assert.equal(cafe.pareto.rows.length, 3, 'pareto giữ đủ cột khi đang lọc tiêu gì');
assert.equal(cafe.calendar.summary.daysWith, 1, 'lịch lọc theo tiêu gì');
assert.equal(cafe.heatmap.length, 1, 'heatmap lọc theo tiêu gì');

const byApp = spendingView(records, { app: 'Techcombank' });
assert.equal(byApp.app, 'Techcombank', 'app có khoản chi thì lọc được');
assert.equal(byApp.pareto.rows.length, 3, 'app Techcombank giữ đủ nhóm chi');
assert.equal(
  spendingView(records, { app: 'MB Bank' }).app,
  '',
  'app chỉ có chân chuyển nội bộ không được đưa vào bộ lọc chi'
);

console.log('noti-spending selftest OK');
