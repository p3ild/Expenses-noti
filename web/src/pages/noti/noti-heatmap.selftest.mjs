import { createElement as h } from 'react';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { importJsx, unescapeReact } from '../../shared/ui/jsx-harness.mjs';
import {
  BLANK_APP,
  BLANK_CARD,
  BLANK_TYPE,
  buildHeatmapTree,
  dailySeries,
  expenseView,
  heatmapColumns,
  heatmapDateBounds,
  heatmapMoneyTypes,
  heatmapRecord,
  heatmapRecords,
  maxLeafValue,
  metricOf,
  nodeTotal,
  quickRanges,
  todayIso,
} from './noti-heatmap.js';

const ROWS = [
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: 'Cafe',
    transaction_type: 'thanh toán thẻ',
    signed_amount: '-50.000',
    received_at: '02/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: '',
    signed_amount: '1.000.000',
    received_at: '03/12/2026 10:00:00',
  },
  { app: '', card_type: '', money_type: '', transaction_type: '', signed_amount: '', received_at: '' },
  {
    app: 'MB Bank',
    card_type: 'credit',
    money_type: 'Ăn uống',
    transaction_type: 'Trả tiền nợ',
    signed_amount: '-10.000',
    received_at: '04/12/2026 10:00:00',
  },
];

const outRow = heatmapRecord(ROWS[0]);
assert.equal(outRow.out, 50_000, 'số tiền ra đọc được chuỗi có dấu chấm');
assert.equal(outRow.in, 0, 'dòng tiền ra không cộng vào tiền vào');
assert.equal(outRow.countOut, 1, 'đếm đúng chiều ra');
assert.equal(outRow.date, '2026-12-02', 'received_at dd/mm/yyyy đọc thành ngày ISO');

const inRow = heatmapRecord(ROWS[1]);
assert.equal(inRow.in, 1_000_000, 'số tiền vào đọc được chuỗi có dấu chấm');
assert.equal(inRow.countIn, 1, 'đếm đúng chiều vào');

const blankRow = heatmapRecord(ROWS[2]);
assert.equal(blankRow.app, BLANK_APP, 'app trống có nhãn riêng');
assert.equal(blankRow.cardType, BLANK_CARD, 'loại thẻ trống có nhãn riêng');
assert.equal(blankRow.moneyType, BLANK_TYPE, 'tiêu gì trống có nhãn riêng');
assert.equal(blankRow.transactionType, BLANK_TYPE, 'loại GD trống có nhãn riêng');
assert.equal(blankRow.countAll, 1, 'dòng chưa có tiền vẫn đếm vào tổng số GD');
assert.equal(blankRow.countIn + blankRow.countOut, 0, 'dòng chưa có tiền không thuộc chiều nào');
assert.equal(blankRow.date, '', 'thiếu received_at thì không có ngày');

const metric = { in: 30, out: 70, countIn: 3, countOut: 7, countAll: 10 };
assert.equal(metricOf(metric, 'out', 'amount'), 70, 'chiều ra lấy tiền ra');
assert.equal(metricOf(metric, 'in', 'amount'), 30, 'chiều vào lấy tiền vào');
assert.equal(metricOf(metric, 'all', 'amount'), 100, 'tất cả cộng hai chiều, không trừ');
assert.equal(metricOf(metric, 'out', 'count'), 7, 'đếm theo chiều ra');
assert.equal(metricOf(metric, 'in', 'count'), 3, 'đếm theo chiều vào');
assert.equal(metricOf(metric, 'all', 'count'), 10, 'đếm tất cả');
assert.equal(metricOf(undefined, 'out', 'amount'), 0, 'ô không có metric trả 0');

const records = heatmapRecords(ROWS);
const tree = buildHeatmapTree(records);
assert.equal(nodeTotal(tree, 'out', 'amount'), 60_000, 'tổng tiền ra toàn cây');
assert.equal(nodeTotal(tree, 'in', 'amount'), 1_000_000, 'tổng tiền vào toàn cây');
assert.equal(nodeTotal(tree, 'all', 'amount'), 1_060_000, 'tổng giá trị giao dịch, không bị bù trừ');
assert.equal(nodeTotal(tree, 'all', 'count'), 4, 'tổng số GD gồm cả dòng chưa có tiền');
assert.equal(maxLeafValue(tree, 'out', 'amount'), 50_000, 'thang màu chỉ tính ô lá, không lấy dòng cha');
assert.equal(maxLeafValue(tree, 'in', 'amount'), 1_000_000, 'thang màu đổi theo chiều tiền');

const outColumns = heatmapColumns(records, 'out');
assert.ok(outColumns.includes('thanh toán thẻ'), 'cột chiều ra có loại tiền ra');
assert.ok(outColumns.includes('Trả tiền nợ'), 'cột chiều ra có loại tiền ra thứ hai');
assert.ok(!outColumns.includes(BLANK_TYPE), 'cột chiều ra bỏ loại chỉ có tiền vào / chưa có tiền');

const inColumns = heatmapColumns(records, 'in');
assert.ok(inColumns.includes(BLANK_TYPE), 'cột chiều vào có loại tiền vào');
assert.ok(!inColumns.includes('thanh toán thẻ'), 'cột chiều vào bỏ loại chỉ có tiền ra');

const allColumns = heatmapColumns(records, 'all');
assert.ok(allColumns.includes(BLANK_TYPE), 'cột tất cả giữ loại chưa phân loại');
assert.ok(
  allColumns.includes('thanh toán thẻ') && allColumns.includes('Trả tiền nợ'),
  'cột tất cả giữ đủ loại'
);

const moneyTypes = heatmapMoneyTypes(records);
assert.ok(
  moneyTypes.includes('Cafe') && moneyTypes.includes('Ăn uống') && moneyTypes.includes(BLANK_TYPE),
  'bộ lọc tiêu gì gom đủ giá trị'
);

const bounds = heatmapDateBounds(records);
assert.deepEqual(bounds, { min: '2026-12-02', max: '2026-12-04' }, 'khoảng ngày lấy từ dữ liệu');

const daily = dailySeries(records, 'out', 'amount', bounds.min, bounds.max);
assert.equal(daily.length, 3, 'biểu đồ giữ đủ ngày trong khoảng, kể cả ngày trống');
assert.deepEqual(
  daily.map((day) => day.value),
  [50_000, 0, 10_000],
  'giá trị từng ngày theo chiều tiền ra'
);
assert.deepEqual(
  daily.map((day) => day.count),
  [1, 1, 1],
  'đếm giao dịch của ngày kể cả ngày không có tiền ra'
);

const view = expenseView(records, { startDate: bounds.min, endDate: bounds.max });
assert.deepEqual(
  view.daily.map((day) => day.value),
  [50_000, 0, 10_000],
  'view mặc định dựng biểu đồ theo tiền ra'
);
assert.equal(view.heatmap.length, 4, 'chưa chọn ngày thì heatmap nhận cả khoảng và dòng không ngày');

const picked = expenseView(records, {
  startDate: bounds.min,
  endDate: bounds.max,
  selectedDate: '2026-12-03',
});
assert.equal(picked.heatmap.length, 1, 'chọn ngày thì heatmap chỉ nhận ngày đó');
assert.deepEqual(
  picked.daily.map((day) => day.value),
  [50_000, 0, 10_000],
  'biểu đồ ngày không bị lọc theo ngày đã chọn'
);

const cafe = expenseView(records, { moneyType: 'Cafe', startDate: bounds.min, endDate: bounds.max });
assert.equal(
  cafe.daily.reduce((sum, day) => sum + day.value, 0),
  50_000,
  'biểu đồ nhận dữ liệu đã lọc theo tiêu gì'
);
assert.equal(cafe.heatmap.length, 1, 'heatmap dùng chung bộ lọc tiêu gì');
assert.ok(cafe.moneyTypes.includes('Cafe'), 'view trả danh sách tiêu gì');
assert.equal(expenseView(records, { moneyType: 'Không có' }).moneyType, '', 'tiêu gì không còn thì bỏ lọc');

const clamped = expenseView(records, { startDate: '2026-01-01', endDate: '2026-12-31' });
assert.equal(clamped.start, '2026-12-02', 'ngày bắt đầu kẹp vào dữ liệu');
assert.equal(clamped.end, '2026-12-04', 'ngày kết thúc kẹp vào dữ liệu');

assert.equal(todayIso(new Date(2026, 11, 14, 12, 0, 0)), '2026-12-14', 'todayIso ra ngày local YYYY-MM-DD');
const ranges = quickRanges(new Date(2026, 11, 14, 12, 0, 0));
assert.deepEqual(
  ranges.map((range) => [range.key, range.start, range.end]),
  [
    ['today', '2026-12-14', '2026-12-14'],
    ['week', '2026-12-08', '2026-12-14'],
    ['month', '2026-12-01', '2026-12-14'],
    ['last-month', '2026-11-01', '2026-11-30'],
    ['quarter', '2026-09-16', '2026-12-14'],
  ],
  'preset ngày tính đúng'
);
assert.deepEqual(
  ranges.map((range) => range.label),
  ['Hôm nay', '7 ngày', 'Tháng này', 'Tháng trước', '90 ngày'],
  'preset ngày có đủ nhãn'
);

const january = quickRanges(new Date(2026, 0, 15));
assert.deepEqual(
  january.find((range) => range.key === 'last-month'),
  { key: 'last-month', label: 'Tháng trước', start: '2025-12-01', end: '2025-12-31' },
  'tháng trước lùi qua năm'
);

const PANEL_ROWS = [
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
    received_at: '03/12/2026 10:00:00',
  },
  {
    app: 'MB Bank',
    card_type: 'credit',
    money_type: 'Ăn uống',
    transaction_type: '',
    signed_amount: '-20.000',
    description: 'An trua',
    received_at: '04/12/2026 10:00:00',
  },
  {
    app: 'Techcombank',
    card_type: 'debit',
    money_type: '',
    transaction_type: 'Hoàn tiền',
    signed_amount: '5.000',
    description: 'HOAN TIEN',
    received_at: '04/12/2026 11:00:00',
  },
];

const mod = await importJsx(new URL('./noti-expense.jsx', import.meta.url));
const html = unescapeReact(mod.renderToStaticMarkup(h(mod.NotiExpensePanel, { rows: PANEL_ROWS })));

assert.ok(html.includes('Pareto chi tiêu'), 'panel có biểu đồ Pareto');
assert.ok(html.includes('Lịch chi tiêu'), 'panel có lịch chi tiêu');
assert.ok(html.includes('Giao dịch theo ngày'), 'panel có biểu đồ ngày');
assert.ok(html.includes('<svg'), 'các biểu đồ vẽ bằng SVG');
assert.ok(html.includes('02/12') && html.includes('04/12'), 'biểu đồ bày đủ nhãn ngày');
assert.ok(
  html.indexOf('Pareto chi tiêu') < html.indexOf('Lịch chi tiêu') &&
    html.indexOf('Lịch chi tiêu') < html.indexOf('Giao dịch theo ngày') &&
    html.indexOf('Giao dịch theo ngày') < html.indexOf('Ứng dụng / Loại thẻ / Tiêu gì'),
  'thứ tự Pareto → lịch → biểu đồ ngày → heatmap'
);
assert.ok(html.includes('Tổng chi') && html.includes('Nhóm đến 80%'), 'Pareto có KPI tổng chi và ngưỡng 80%');
assert.ok(html.includes('Trung bình/ngày') && html.includes('Ngày không chi'), 'lịch có KPI ngày');
assert.ok(html.includes('Đo') && html.includes('Số GD'), 'thanh điều khiển có đơn vị đo');
assert.ok(
  ['Ứng dụng', 'Loại thẻ', 'Loại GD', 'Tiêu gì'].every((label) => html.includes(label)),
  'có đủ bộ lọc dùng chung'
);
assert.ok(html.includes('Từ ngày') && html.includes('Đến ngày'), 'bộ lọc ngày nằm trên đầu');
assert.ok(
  ['Hôm nay', '7 ngày', 'Tháng này', 'Tháng trước', '90 ngày'].every((label) => html.includes(label)),
  'có đủ preset ngày chọn nhanh'
);
assert.ok(
  html.includes('aria-label="Giải thích cách tính khoản chi"'),
  'nói rõ quy tắc chỉ tính khoản chi qua icon hover'
);
assert.ok(html.includes('Ứng dụng / Loại thẻ / Tiêu gì'), 'bảng nói rõ ba tầng dòng');
assert.ok(html.includes('Tổng cộng'), 'bảng có dòng tổng');
assert.ok(html.includes('Cafe') && html.includes('Techcombank'), 'bảng bày dữ liệu thật đã truyền vào');
assert.ok(html.includes('Hoàn tiền'), 'panel ghi nhận khoản hoàn tiền');
assert.ok(!html.includes('BIDV'), 'không còn dữ liệu mock');

const now = new Date();
const pad2 = (value) => String(value).padStart(2, '0');
const todayStamp = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} 09:30:00`;
const todayHtml = unescapeReact(
  mod.renderToStaticMarkup(h(mod.NotiExpensePanel, { rows: [{ ...PANEL_ROWS[0], received_at: todayStamp }] }))
);
assert.ok(todayHtml.includes('Hôm nay · '), 'lịch chi tiêu đánh dấu ô hôm nay');
assert.ok(todayHtml.includes('title="Hôm nay"'), 'lịch chi tiêu có nhãn hôm nay');
assert.ok(todayHtml.includes('data-icon="calendar-check"'), 'lịch chi tiêu gắn icon hôm nay');

for (const file of [
  './noti-expense.jsx',
  './noti-daily-chart.jsx',
  './noti-heatmap.jsx',
  './noti-heatmap.js',
  './noti-spending.js',
  './noti-pareto-chart.jsx',
  './noti-calendar-heatmap.jsx',
  './noti-chart-shared.jsx',
]) {
  const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
  assert.doesNotMatch(source, /MOCK_|console\.log/, `${file} không còn mock hay log`);
}

console.log('noti-heatmap selftest OK');
