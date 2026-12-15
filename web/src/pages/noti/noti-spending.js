import { dailySeries, heatmapDateBounds, heatmapRecord } from './noti-heatmap.js';
import { signedVnd } from './noti-totals.js';

const REFUND_TYPE = 'hoan tien';

const EXCLUDED_TYPES = new Map([
  ['tieu hoan', 'cashback'],
  ['doi tuong tra no the tin dung', 'counterparty'],
  ['thanh toan the', 'repayment'],
  ['chuyen noi bo', 'transfer'],
]);

const plainText = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const uniqueSorted = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'vi'));

export function spendingRecords(rows = []) {
  return rows.map((row) => {
    const record = heatmapRecord(row);
    const signed = signedVnd(row);
    const amount = Math.abs(signed);
    const type = plainText(record.transactionType);
    let kind = 'excluded';
    let reason = 'income';

    if (!amount) {
      reason = 'empty';
    } else if (type === REFUND_TYPE) {
      kind = 'refund';
      reason = '';
    } else if (EXCLUDED_TYPES.has(type)) {
      reason = EXCLUDED_TYPES.get(type);
    } else if (signed < 0) {
      kind = 'expense';
      reason = '';
    }

    return {
      ...record,
      signed,
      kind,
      reason,
      spending: kind === 'expense' ? amount : kind === 'refund' ? -amount : 0,
      spendingCount: kind === 'expense' ? 1 : 0,
    };
  });
}

export function spendingSummary(records = []) {
  let gross = 0;
  let refund = 0;
  let count = 0;

  for (const record of records) {
    if (record.kind === 'expense') {
      gross += record.out;
      count += 1;
    } else if (record.kind === 'refund') {
      refund += Math.abs(record.spending);
    }
  }

  return { gross, refund, net: gross - refund, count };
}

export function paretoData(records = [], measure = 'amount') {
  const groups = new Map();
  let total = 0;

  for (const record of records) {
    if (record.kind !== 'expense') continue;

    const value = measure === 'count' ? 1 : record.out;
    let group = groups.get(record.moneyType);

    if (!group) {
      group = { key: record.moneyType, label: record.moneyType, value: 0, count: 0 };
      groups.set(record.moneyType, group);
    }

    group.value += value;
    group.count += 1;
    total += value;
  }

  const rows = [...groups.values()].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'vi'));
  let before = 0;
  let top3 = 0;

  for (const [index, row] of rows.entries()) {
    row.percent = total ? (row.value / total) * 100 : 0;
    row.vital = before < 80;
    row.cumulative = before + row.percent;
    if (index < 3) top3 += row.percent;
    before += row.percent;
  }

  return {
    rows,
    total,
    refund: records.reduce(
      (sum, record) => sum + (record.kind === 'refund' ? Math.abs(record.spending) : 0),
      0
    ),
    largest: rows[0] || null,
    vitalCount: rows.filter((row) => row.vital).length,
    top3Percent: top3,
  };
}

const DAY_MS = 86400000;
const pad2 = (value) => String(value).padStart(2, '0');
const isoOf = (time) => new Date(time).toISOString().slice(0, 10);

export function calendarData(records = [], measure = 'amount', startDate = '', endDate = '') {
  const byDate = new Map();

  for (const record of records) {
    if (record.kind !== 'expense' || !record.date) continue;

    let day = byDate.get(record.date);

    if (!day) {
      day = { value: 0, count: 0, categories: new Map() };
      byDate.set(record.date, day);
    }

    const value = measure === 'count' ? 1 : record.out;
    day.value += value;
    day.count += 1;

    let category = day.categories.get(record.moneyType);

    if (!category) {
      category = { label: record.moneyType, value: 0 };
      day.categories.set(record.moneyType, category);
    }

    category.value += value;
  }

  const bounds = heatmapDateBounds(records.filter((record) => record.kind === 'expense'));
  const start = startDate || bounds.min;
  const end = endDate || bounds.max;

  if (!start || !end) {
    return {
      months: [],
      max: 0,
      start: '',
      end: '',
      summary: { total: 0, average: 0, highest: null, daysWith: 0, daysWithout: 0, weekday: 0, weekend: 0 },
    };
  }

  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  const months = [];
  let max = 0;
  let total = 0;
  let daysWith = 0;
  let daysWithout = 0;
  let weekdayTotal = 0;
  let weekdayDays = 0;
  let weekendTotal = 0;
  let weekendDays = 0;
  let highest = null;
  let dayCount = 0;

  const cursor = new Date(Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1, 1));
  const last = new Date(Date.UTC(Number(end.slice(0, 4)), Number(end.slice(5, 7)) - 1, 1));

  while (cursor.getTime() <= last.getTime()) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const monthStart = Date.UTC(year, month, 1);
    const monthEnd = Date.UTC(year, month + 1, 0);
    const cells = [];
    const lead = (new Date(monthStart).getUTCDay() + 6) % 7;

    for (let index = 0; index < lead; index += 1) {
      cells.push({ empty: true, key: `${year}-${pad2(month + 1)}-lead-${index}` });
    }

    for (let time = monthStart; time <= monthEnd; time += DAY_MS) {
      const date = isoOf(time);
      const inRange = time >= from && time <= to;
      const day = inRange ? byDate.get(date) : null;
      const value = day?.value || 0;
      const count = day?.count || 0;
      const categories = day
        ? [...day.categories.values()].sort((a, b) => b.value - a.value).slice(0, 2)
        : [];

      cells.push({
        date,
        day: Number(date.slice(8, 10)),
        value,
        count,
        categories,
        inRange,
      });

      if (!inRange) continue;

      dayCount += 1;
      total += value;

      if (value > 0) daysWith += 1;
      else daysWithout += 1;
      if (value > max) max = value;
      if (!highest || value > highest.value) highest = { date, value, count };

      const weekday = new Date(time).getUTCDay();

      if (weekday === 0 || weekday === 6) {
        weekendTotal += value;
        weekendDays += 1;
      } else {
        weekdayTotal += value;
        weekdayDays += 1;
      }
    }

    while (cells.length % 7) {
      cells.push({ empty: true, key: `${year}-${pad2(month + 1)}-tail-${cells.length}` });
    }

    const weeks = [];

    for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

    months.push({
      key: `${year}-${pad2(month + 1)}`,
      label: `Tháng ${month + 1}/${year}`,
      weeks,
    });

    cursor.setUTCMonth(month + 1);
  }

  return {
    months,
    max,
    start,
    end,
    summary: {
      total,
      average: dayCount ? total / dayCount : 0,
      highest: daysWith ? highest : null,
      daysWith,
      daysWithout,
      weekday: weekdayDays ? weekdayTotal / weekdayDays : 0,
      weekend: weekendDays ? weekendTotal / weekendDays : 0,
    },
  };
}

const inDateRange = (record, start, end) =>
  !record.date || ((!start || record.date >= start) && (!end || record.date <= end));

const matches = (record, filters) =>
  (!filters.app || record.app === filters.app) &&
  (!filters.cardType || record.cardType === filters.cardType) &&
  (!filters.transactionType || record.transactionType === filters.transactionType);

export function spendingView(records = [], options = {}) {
  const { measure = 'amount', startDate = '', endDate = '', selectedDate = '' } = options;
  const usable = records.filter((record) => record.kind !== 'excluded');
  const bounds = heatmapDateBounds(usable);
  const apps = uniqueSorted(usable.map((record) => record.app));
  const cardTypes = uniqueSorted(usable.map((record) => record.cardType));
  const transactionTypes = uniqueSorted(usable.map((record) => record.transactionType));
  const app = apps.includes(options.app) ? options.app : '';
  const cardType = cardTypes.includes(options.cardType) ? options.cardType : '';
  const transactionType = transactionTypes.includes(options.transactionType) ? options.transactionType : '';
  const typed = usable.filter((record) => matches(record, { app, cardType, transactionType }));
  const clamp = (value) => {
    if (!value) return '';
    if (bounds.min && value < bounds.min) return bounds.min;
    if (bounds.max && value > bounds.max) return bounds.max;
    return value;
  };
  const from = clamp(startDate || bounds.min) || bounds.min;
  const to = clamp(endDate || bounds.max) || bounds.max;
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const filtered = typed.filter((record) => inDateRange(record, start, end));
  const moneyTypes = uniqueSorted(filtered.map((record) => record.moneyType));
  const moneyType = moneyTypes.includes(options.moneyType) ? options.moneyType : '';
  const dimension = moneyType ? filtered.filter((record) => record.moneyType === moneyType) : filtered;
  const hasExpenseOn = (date) =>
    dimension.some((record) => record.kind === 'expense' && record.date === date);
  const activeDate = selectedDate && hasExpenseOn(selectedDate) ? selectedDate : '';
  const expenseRows = dimension.filter((record) => record.kind === 'expense');
  const heatmap = activeDate ? expenseRows.filter((record) => record.date === activeDate) : expenseRows;

  return {
    bounds,
    apps,
    cardTypes,
    transactionTypes,
    moneyTypes,
    app,
    cardType,
    transactionType,
    moneyType,
    start,
    end,
    selectedDate: activeDate,
    filtered,
    dimension,
    expenseRows,
    heatmap,
    daily: dailySeries(expenseRows, 'out', measure, start, end),
    pareto: paretoData(filtered, measure),
    calendar: calendarData(dimension, measure, start, end),
    summary: spendingSummary(dimension),
  };
}
