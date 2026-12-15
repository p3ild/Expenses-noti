import { parseVNStamp } from '../../../../scripts/core-engine/string-util.mjs';
import { signedVnd } from './noti-totals.js';

export const BLANK_APP = '(chưa rõ ứng dụng)';
export const BLANK_CARD = '(không rõ thẻ)';
export const BLANK_TYPE = '(chưa phân loại)';

export const DIRECTIONS = [
  { value: 'out', label: 'Tiền ra' },
  { value: 'in', label: 'Tiền vào' },
  { value: 'all', label: 'Tất cả' },
];

export const MEASURES = [
  { value: 'amount', label: 'Số tiền' },
  { value: 'count', label: 'Số GD' },
];

const textOf = (value, fallback) => String(value ?? '').trim() || fallback;

const DAY_MS = 86400000;

export function heatmapDayKey(row) {
  const ts = parseVNStamp(row?.received_at);

  if (ts === null) return '';

  const d = new Date(ts);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function heatmapDateBounds(records = []) {
  let min = '';
  let max = '';

  for (const record of records) {
    if (!record.date) continue;
    if (!min || record.date < min) min = record.date;
    if (!max || record.date > max) max = record.date;
  }

  return { min, max };
}

const emptyMetric = () => ({
  in: 0,
  out: 0,
  countIn: 0,
  countOut: 0,
  countAll: 0,
});

export function heatmapRecord(row) {
  const raw = String(row?.signed_amount ?? '').trim();
  const signed = signedVnd(row);

  return {
    app: textOf(row?.app, BLANK_APP),
    cardType: textOf(row?.card_type, BLANK_CARD),
    moneyType: textOf(row?.money_type, BLANK_TYPE),
    transactionType: textOf(row?.transaction_type, BLANK_TYPE),
    date: heatmapDayKey(row),
    in: signed > 0 ? signed : 0,
    out: signed < 0 ? -signed : 0,
    countIn: signed > 0 ? 1 : 0,
    countOut: signed < 0 ? 1 : 0,
    countAll: 1,
    missing: raw === '',
  };
}

export function heatmapRecords(rows = []) {
  return rows.map(heatmapRecord);
}

export function metricOf(metric, direction, measure) {
  const m = metric || emptyMetric();

  if (measure === 'count') {
    if (direction === 'out') return m.countOut;
    if (direction === 'in') return m.countIn;
    return m.countAll;
  }

  if (direction === 'out') return m.out;
  if (direction === 'in') return m.in;
  return m.in + m.out;
}

function createNode(name, level, path) {
  return {
    id: JSON.stringify(path),
    name,
    level,
    path,
    children: new Map(),
    metrics: new Map(),
  };
}

function childOf(parent, name, level, path) {
  let node = parent.children.get(name);

  if (!node) {
    node = createNode(name, level, path);
    parent.children.set(name, node);
  }

  return node;
}

function addMetric(node, transactionType, record) {
  let metric = node.metrics.get(transactionType);

  if (!metric) {
    metric = emptyMetric();
    node.metrics.set(transactionType, metric);
  }

  metric.in += record.in;
  metric.out += record.out;
  metric.countIn += record.countIn;
  metric.countOut += record.countOut;
  metric.countAll += record.countAll;
}

export function buildHeatmapTree(records = []) {
  const root = createNode('Tổng cộng', -1, []);

  for (const record of records) {
    const appNode = childOf(root, record.app, 0, [record.app]);
    const cardNode = childOf(appNode, record.cardType, 1, [record.app, record.cardType]);
    const moneyNode = childOf(cardNode, record.moneyType, 2, [record.app, record.cardType, record.moneyType]);

    for (const node of [root, appNode, cardNode, moneyNode]) {
      addMetric(node, record.transactionType, record);
    }
  }

  return root;
}

export function expandableIds(node) {
  const out = [];

  for (const child of node.children.values()) {
    if (child.children.size) {
      out.push(child.id, ...expandableIds(child));
    }
  }

  return out;
}

export function flattenTree(node, collapsed) {
  const rows = [];

  for (const child of node.children.values()) {
    rows.push(child);

    if (!collapsed.has(child.id)) {
      rows.push(...flattenTree(child, collapsed));
    }
  }

  return rows;
}

export function nodeTotal(node, direction, measure) {
  let sum = 0;

  for (const metric of node.metrics.values()) {
    sum += metricOf(metric, direction, measure);
  }

  return sum;
}

export function maxLeafValue(node, direction, measure) {
  if (node.level === 2) {
    let max = 0;

    for (const metric of node.metrics.values()) {
      max = Math.max(max, metricOf(metric, direction, measure));
    }

    return max;
  }

  let max = 0;

  for (const child of node.children.values()) {
    max = Math.max(max, maxLeafValue(child, direction, measure));
  }

  return max;
}

export function heatmapColumns(records = [], direction = 'all') {
  const values = new Set();

  for (const record of records) {
    if (direction === 'out' && !record.countOut) continue;
    if (direction === 'in' && !record.countIn) continue;
    values.add(record.transactionType);
  }

  return [...values].sort((a, b) => a.localeCompare(b, 'vi'));
}

export function heatmapMoneyTypes(records = []) {
  return [...new Set(records.map((record) => record.moneyType))].sort((a, b) => a.localeCompare(b, 'vi'));
}

export function dailySeries(
  records = [],
  direction = 'out',
  measure = 'amount',
  startDate = '',
  endDate = ''
) {
  if (startDate && endDate && startDate > endDate) return [];

  const byDate = new Map();

  for (const record of records) {
    if (!record.date) continue;
    if (startDate && record.date < startDate) continue;
    if (endDate && record.date > endDate) continue;

    let item = byDate.get(record.date);

    if (!item) {
      item = { date: record.date, value: 0, count: 0 };
      byDate.set(record.date, item);
    }

    item.value += metricOf(record, direction, measure);
    item.count += 1;
  }

  if (!startDate || !endDate) {
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }

  const days = [];
  const to = Date.parse(`${endDate}T00:00:00Z`);

  for (let time = Date.parse(`${startDate}T00:00:00Z`); time <= to; time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push(byDate.get(date) || { date, value: 0, count: 0 });
  }

  return days;
}

const clampDate = (value, min, max) => {
  if (!value) return '';
  if (min && value < min) return min;
  if (max && value > max) return max;
  return value;
};

export function expenseView(records = [], options = {}) {
  const {
    direction = 'out',
    measure = 'amount',
    moneyType = '',
    startDate = '',
    endDate = '',
    selectedDate = '',
  } = options;

  const moneyTypes = heatmapMoneyTypes(records);
  const bounds = heatmapDateBounds(records);
  const activeMoneyType = moneyTypes.includes(moneyType) ? moneyType : '';
  const dimension = activeMoneyType
    ? records.filter((record) => record.moneyType === activeMoneyType)
    : records;
  const from = clampDate(startDate || bounds.min, bounds.min, bounds.max) || bounds.min;
  const to = clampDate(endDate || bounds.max, bounds.min, bounds.max) || bounds.max;
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const inRange = dimension.filter(
    (record) => !record.date || ((!start || record.date >= start) && (!end || record.date <= end))
  );
  const activeDate =
    selectedDate && inRange.some((record) => record.date === selectedDate) ? selectedDate : '';
  const heatmap = activeDate ? inRange.filter((record) => record.date === activeDate) : inRange;

  return {
    bounds,
    moneyTypes,
    moneyType: activeMoneyType,
    start,
    end,
    selectedDate: activeDate,
    dimension,
    inRange,
    heatmap,
    daily: dailySeries(dimension, direction, measure, start, end),
  };
}

const pad2 = (value) => String(value).padStart(2, '0');
const isoDate = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

export function todayIso(now = new Date()) {
  return isoDate(now);
}

export function quickRanges(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const today = todayIso(now);
  const daysAgo = (count) => isoDate(new Date(year, month, day - count));

  return [
    { key: 'today', label: 'Hôm nay', start: today, end: today },
    { key: 'week', label: '7 ngày', start: daysAgo(6), end: today },
    { key: 'month', label: 'Tháng này', start: isoDate(new Date(year, month, 1)), end: today },
    {
      key: 'last-month',
      label: 'Tháng trước',
      start: isoDate(new Date(year, month - 1, 1)),
      end: isoDate(new Date(year, month, 0)),
    },
    { key: 'quarter', label: '90 ngày', start: daysAgo(89), end: today },
  ];
}
