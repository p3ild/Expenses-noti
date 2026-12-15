import assert from 'node:assert/strict';
import { CARD_BLANK, UNDATED, compareNet, hasPeriodData, notiByCard, notiByDay, notiCardKey, notiDayKey, notiMonths, notiRecentDays, notiTotals, notiWeekSeries, notiWeeks, signedVnd } from './noti-totals.js';

const ROWS = [
  { signed_amount: '65.000' },
  { signed_amount: '-25.000' },
  { signed_amount: '−2.000' },
  { signed_amount: '1.380.378' },
  { signed_amount: '' },
  { signed_amount: '0' },
];

const t = notiTotals(ROWS);
assert.equal(t.inSum, 1_445_378, `tổng vào cộng mọi số dương (got ${t.inSum})`);
assert.equal(t.outSum, 27_000, `tổng ra cộng trị tuyệt đối số âm (got ${t.outSum})`);
assert.equal(t.inCount, 2, `đếm dòng tiền vào (got ${t.inCount})`);
assert.equal(t.outCount, 2, `đếm dòng tiền ra (got ${t.outCount})`);
assert.equal(t.missing, 1, `đếm dòng chưa có số tiền (got ${t.missing})`);
assert.equal(t.net, 1_418_378, `chênh lệch = vào − ra (got ${t.net})`);

assert.equal(signedVnd({ signed_amount: '−2.000' }), -2000, 'dấu trừ Unicode − vẫn đọc ra số âm');
assert.equal(signedVnd({ signed_amount: '65.000' }), 65000, 'số dương đọc đúng');
assert.equal(signedVnd({}), 0, 'thiếu ô → 0');

const empty = notiTotals([]);
assert.deepEqual(empty, { inSum: 0, outSum: 0, inCount: 0, outCount: 0, missing: 0, net: 0 },
  'không có dòng nào (bộ lọc rỗng) → mọi tổng bằng 0');

const filtered = notiTotals(ROWS.slice(0, 2));
assert.equal(filtered.inSum, 65_000, 'tổng chỉ tính các dòng được truyền vào (đã lọc)');
assert.equal(filtered.outSum, 25_000, 'tổng ra chỉ tính các dòng được truyền vào (đã lọc)');
assert.equal(filtered.inCount + filtered.outCount, 2, 'chỉ đếm dòng đang lọc');

const DAY_ROWS = [
  { received_at: '16/12/2026 10:00:00', signed_amount: '100.000' },
  { received_at: '16/12/2026 18:00:00', signed_amount: '-40.000' },
  { received_at: '15/12/2026 09:00:00', signed_amount: '-25.000' },
  { received_at: '15/12/2026 09:05:00', signed_amount: '10.000' },
  { received_at: '', signed_amount: '999.000' },
];
const byDay = notiByDay(DAY_ROWS);
assert.equal(byDay.days.length, 2, `gộp đúng 2 ngày (got ${byDay.days.length})`);
assert.deepEqual(byDay.days.map((d) => d.day), ['16/12/2026', '15/12/2026'], 'ngày mới nhất lên đầu');
assert.deepEqual(byDay.days.map((d) => d.key), ['2026-12-16', '2026-12-15'], 'mỗi ngày có khoá gộp riêng');
assert.equal(byDay.days[0].inSum, 100_000, 'ngày 16 vào');
assert.equal(byDay.days[0].outSum, 40_000, 'ngày 16 ra');
assert.equal(byDay.days[0].inCount + byDay.days[0].outCount, 2, 'ngày 16 có 2 GD');
assert.equal(byDay.days[1].inSum, 10_000, 'ngày 15 vào');
assert.equal(byDay.days[1].outSum, 25_000, 'ngày 15 ra');
assert.equal(byDay.undated, 1, 'dòng không có ngày không rơi vào ngày nào');

assert.equal(notiDayKey(DAY_ROWS[0]), '2026-12-16', 'notiDayKey trả khoá gộp của ngày');
assert.equal(notiDayKey(DAY_ROWS[1]), notiDayKey(DAY_ROWS[0]), 'hai dòng cùng ngày chung một khoá');
assert.equal(notiDayKey({ received_at: '' }), UNDATED, 'dòng không đọc được ngày rơi vào khoá "không ngày"');
assert.equal(notiTotals(DAY_ROWS.filter((r) => notiDayKey(r) === UNDATED)).inSum, 999_000,
  'nhóm "không ngày" vẫn cộng được tổng riêng');

assert.equal(byDay.days[0].rows.length, 2, 'mỗi ngày mang theo danh sách dòng của ngày đó');
assert.equal(byDay.days[0].rows[0], DAY_ROWS[0], 'danh sách dòng của ngày giữ nguyên thứ tự');
assert.equal(byDay.days[1].rows.length, 2, 'ngày thứ hai cũng mang danh sách dòng riêng');

const CARD_ROWS = [
  { app: 'MB', account: '0123', signed_amount: '100.000' },
  { app: 'MB', account: '0123', signed_amount: '-40.000' },
  { app: 'TCB', account: '', signed_amount: '-25.000' },
  { app: '', account: '', signed_amount: '7.000' },
  { app: 'MB', account: '0123', signed_amount: '' },
];
assert.equal(notiCardKey(CARD_ROWS[0]), 'MB · 0123', 'khoá thẻ = ứng dụng · tài khoản');
assert.equal(notiCardKey(CARD_ROWS[2]), 'TCB', 'thẻ thiếu tài khoản vẫn có khoá');
assert.equal(notiCardKey(CARD_ROWS[3]), '', 'dòng không rõ thẻ có khoá rỗng');
const cards = notiByCard(CARD_ROWS);
assert.deepEqual(cards.map((c) => c.key), ['MB · 0123', 'TCB', CARD_BLANK], 'thẻ nhiều tiền lên đầu');
assert.equal(cards[0].inSum, 100_000, 'thẻ MB: vào');
assert.equal(cards[0].outSum, 40_000, 'thẻ MB: ra');
assert.equal(cards[0].missing, 1, 'thẻ MB: đếm dòng thiếu tiền');
assert.equal(cards[0].rows.length, 3, 'thẻ MB: mang theo danh sách dòng của thẻ');
assert.equal(cards[1].outSum, 25_000, 'thẻ TCB: ra');
assert.equal(cards[2].inSum, 7_000, 'dòng không rõ thẻ gom vào nhóm riêng');
assert.deepEqual(notiByCard([]), [], 'không có dòng nào → không có thẻ');

const NOW = new Date(2026, 11, 16, 12, 0, 0);
const WEEK_ROWS = [
  { received_at: '16/12/2026 10:00:00', signed_amount: '200.000' },
  { received_at: '14/12/2026 08:00:00', signed_amount: '-50.000' },
  { received_at: '13/12/2026 23:00:00', signed_amount: '80.000' },
  { received_at: '10/12/2026 10:00:00', signed_amount: '-30.000' },
  { received_at: '03/12/2026 10:00:00', signed_amount: '500.000' },
];
const weeks = notiWeeks(WEEK_ROWS, NOW);
assert.equal(weeks.thisWeek.inSum, 200_000, 'tuần này: vào từ thứ Hai 14/12');
assert.equal(weeks.thisWeek.outSum, 50_000, 'tuần này: ra từ thứ Hai 14/12');
assert.equal(weeks.lastWeek.inSum, 80_000, 'tuần trước: vào 07–13/12');
assert.equal(weeks.lastWeek.outSum, 30_000, 'tuần trước: ra 07–13/12');
assert.equal(weeks.thisWeek.inSum + weeks.lastWeek.inSum, 280_000, 'dòng cũ hơn tuần trước bị bỏ qua');

const noDate = notiWeeks([{ received_at: '', signed_amount: '1.000' }], NOW);
assert.equal(noDate.thisWeek.inSum + noDate.lastWeek.inSum, 0, 'dòng không có ngày không vào tuần nào');

const series = notiWeekSeries(WEEK_ROWS, NOW);
assert.equal(series.length, 52, `luôn trả đủ 52 tuần (got ${series.length})`);
assert.equal(series[0].current, true, 'phần tử đầu là tuần này');
assert.equal(series[0].inSum, 200_000, 'tuần này: vào');
assert.equal(series[0].outSum, 50_000, 'tuần này: ra');
assert.equal(series[1].current, false, 'tuần trước không đánh dấu "tuần này"');
assert.equal(series[1].inSum, 80_000, 'tuần trước kề sau tuần này');
assert.equal(series[1].outSum, 30_000, 'tuần trước: ra');
assert.equal(series[2].inSum, 500_000, 'tuần 03/12 vẫn nằm trong 52 tuần');
assert.equal(series[3].inSum + series[3].outSum, 0, 'tuần không có GD vẫn có mặt, tổng 0');
assert.equal(series[51].inSum + series[51].outSum, 0, 'tuần xa nhất vẫn có mặt');
assert.equal(series[0].from, '14/12/2026', 'nhãn tuần bắt đầu thứ Hai');
assert.equal(series[0].to, '20/12/2026', 'nhãn tuần kết thúc Chủ nhật');
assert.equal(series[51].end - series[51].start, 6 * 24 * 60 * 60 * 1000, 'mỗi tuần đúng 7 ngày');
assert.equal(series[0].prev.inSum, 80_000, 'tuần này mang sẵn tuần trước để so chênh lệch');
assert.equal(series[1].prev.inSum, 500_000, 'mỗi tuần so với tuần kề sau nó');
assert.equal(series[51].prev, null, 'tuần xa nhất không có kì trước');
assert.deepEqual(compareNet(series[0].net, series[0].prev.net), { delta: 100_000, pct: 200 },
  'chênh lệch tuần này so tuần trước tính được từ dữ liệu sẵn có');

const tooOld = notiWeekSeries([{ received_at: '03/12/2025 10:00:00', signed_amount: '500.000' }], NOW);
assert.equal(tooOld.reduce((s, w) => s + w.inSum, 0), 0, 'dòng cũ hơn 52 tuần bị bỏ khỏi chuỗi');

assert.equal(series[3].inCount + series[3].outCount + series[3].missing, 0, 'tuần trống không có dòng nào');
assert.equal(hasPeriodData(series[3]), false, 'tuần không có dòng nào bị coi là không có dữ liệu');
assert.equal(hasPeriodData(series[0]), true, 'tuần có GD là có dữ liệu');
assert.equal(hasPeriodData({ inSum: 0, outSum: 0, inCount: 0, outCount: 0, missing: 1, net: 0 }), true,
  'kì chỉ có dòng thiếu số tiền vẫn là có dữ liệu');
assert.equal(hasPeriodData({ inSum: 0, outSum: 0, inCount: 0, outCount: 0, missing: 0, net: 0 }), false,
  'kì rỗng hoàn toàn bị ẩn khỏi bảng tổng kết');

const recent = notiRecentDays(DAY_ROWS);
assert.equal(recent.length, 2, 'bảng ngày chỉ lấy các ngày có dữ liệu');
assert.equal(recent[0].day, '16/12/2026', 'ngày gần nhất lên đầu');
assert.equal(recent[0].current, true, 'ngày gần nhất được đánh dấu');
assert.equal(recent[0].prev.day, '15/12/2026', 'ngày kề trước dùng để so');
assert.equal(recent[1].current, false, 'ngày cũ hơn không đánh dấu "gần nhất"');
assert.equal(recent[1].prev, null, 'ngày cuối không còn kì trước để so');
assert.equal(notiRecentDays(DAY_ROWS, 1).length, 1, 'tham số count giới hạn số ngày');
assert.equal(notiRecentDays([]).length, 0, 'không có dòng nào → bảng ngày rỗng');

const FOUR_DAYS = ['13', '12', '11', '10'].map((d) => ({ received_at: `${d}/12/2026 10:00:00`, signed_amount: '1.000' }));
assert.equal(notiRecentDays(FOUR_DAYS).length, 3, 'mặc định chỉ lấy 3 ngày gần nhất');
assert.equal(notiRecentDays(FOUR_DAYS, Infinity).length, 4, 'Infinity lấy MỌI ngày có dữ liệu, mới nhất trước');
assert.equal(notiRecentDays(FOUR_DAYS, Infinity)[3].day, '10/12/2026', 'ngày xa nhất đứng cuối danh sách');
assert.equal(notiRecentDays(FOUR_DAYS, Infinity)[3].prev, null, 'ngày cuối vẫn không có kì trước');

const MONTH_ROWS = [
  { received_at: '16/12/2026 10:00:00', signed_amount: '100.000' },
  { received_at: '01/12/2026 10:00:00', signed_amount: '-30.000' },
  { received_at: '20/11/2026 10:00:00', signed_amount: '50.000' },
  { received_at: '05/01/2025 10:00:00', signed_amount: '999.000' },
  { received_at: '', signed_amount: '999.000' },
];
const months = notiMonths(MONTH_ROWS);
assert.equal(months.length, 3, `gộp đúng 3 tháng có dữ liệu (got ${months.length})`);
assert.deepEqual(months.map((m) => m.label), ['12/2026', '11/2026', '01/2025'],
  'tháng mới nhất lên đầu, nhãn MM/YYYY');
assert.equal(months[0].inSum, 100_000, 'tháng 12/2026: vào');
assert.equal(months[0].outSum, 30_000, 'tháng 12/2026: ra');
assert.equal(months[0].current, true, 'tháng gần nhất được đánh dấu');
assert.equal(months[0].prev.label, '11/2026', 'tháng kề trước dùng để so');
assert.equal(months[2].prev, null, 'tháng xa nhất không còn kì trước để so');
assert.equal(months.reduce((s, m) => s + m.inSum, 0), 1_149_000, 'dòng không có ngày không vào tháng nào');

const many = [];
for (let i = 0; i < 14; i += 1) {
  const d = new Date(2026, 11 - i, 10, 10, 0, 0);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  many.push({ received_at: `${dd}/${mm}/${d.getFullYear()} 10:00:00`, signed_amount: '1.000' });
}
assert.equal(notiMonths(many).length, 12, 'bảng tháng chỉ lấy 12 tháng gần nhất');
assert.equal(notiMonths(many, 2).length, 2, 'tham số count giới hạn số tháng');

assert.deepEqual(compareNet(150, 100), { delta: 50, pct: 50 }, 'tăng so kì trước ra số dương và %');
assert.deepEqual(compareNet(50, 100), { delta: -50, pct: -50 }, 'giảm so kì trước ra số âm và %');
assert.equal(compareNet(1, null), null, 'không có kì trước → không so');
assert.equal(compareNet(1, undefined), null, 'kì trước chưa có → không so');
assert.deepEqual(compareNet(1, 0), { delta: 1, pct: null }, 'kì trước bằng 0 → chỉ còn chênh lệch tuyệt đối');

console.log('noti-totals selftest OK');
