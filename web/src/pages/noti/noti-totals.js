import { formatVNDate, parseVNStamp, parseVnd } from '../../../../scripts/core-engine/string-util.mjs';

export const signedVnd = (row) => parseVnd(String(row?.signed_amount ?? '').trim().replace(/−/g, '-'));

export function notiTotals(rows = []) {
  let inSum = 0;
  let outSum = 0;
  let inCount = 0;
  let outCount = 0;
  let missing = 0;
  for (const r of rows) {
    const raw = String(r?.signed_amount ?? '').trim();
    if (!raw) {
      missing += 1;
      continue;
    }
    const n = signedVnd(r);
    if (n > 0) {
      inSum += n;
      inCount += 1;
    } else if (n < 0) {
      outSum += -n;
      outCount += 1;
    }
  }
  return { inSum, outSum, inCount, outCount, missing, net: inSum - outSum };
}

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfWeek = (now) => {
  const d = new Date(now.getTime());
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

export const UNDATED = '__undated__';

const dayKeyOf = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export function notiDayKey(row) {
  const ts = parseVNStamp(row?.received_at);
  return ts === null ? UNDATED : dayKeyOf(ts);
}

export function notiByDay(rows = []) {
  const map = new Map();
  let undated = 0;
  for (const r of rows) {
    const ts = parseVNStamp(r?.received_at);
    if (ts === null) {
      undated += 1;
      continue;
    }
    const key = dayKeyOf(ts);
    const d = new Date(ts);
    if (!map.has(key)) {
      map.set(key, { key, day: formatVNDate(d), ts: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), rows: [] });
    }
    map.get(key).rows.push(r);
  }
  const days = [...map.values()]
    .sort((a, b) => b.ts - a.ts)
    .map(({ key, day, ts, rows: list }) => ({ key, day, ts, rows: list, ...notiTotals(list) }));
  return { days, undated };
}

export const CARD_BLANK = '(không rõ thẻ)';

export function notiCardKey(row) {
  const app = String(row?.app ?? '').trim();
  const account = String(row?.account ?? '').trim();
  return [app, account].filter(Boolean).join(' · ');
}

export function notiByCard(rows = []) {
  const map = new Map();
  for (const r of rows) {
    const key = notiCardKey(r) || CARD_BLANK;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  return [...map.entries()]
    .map(([key, list]) => ({ key, rows: list, ...notiTotals(list) }))
    .sort((a, b) => (b.inSum + b.outSum) - (a.inSum + a.outSum) || a.key.localeCompare(b.key, 'vi'));
}

export function notiRecentDays(rows = [], count = 3) {
  const { days } = notiByDay(rows);
  return days.slice(0, count).map((d, i) => ({ ...d, current: i === 0, prev: days[i + 1] || null }));
}

export function notiMonths(rows = [], count = 12) {
  const map = new Map();
  for (const r of rows) {
    const ts = parseVNStamp(r?.received_at);
    if (ts === null) continue;
    const d = new Date(ts);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        start: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
        label: `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`,
        rows: [],
      });
    }
    map.get(key).rows.push(r);
  }
  const all = [...map.values()]
    .sort((a, b) => b.start - a.start)
    .map(({ key, start, label, rows: list }) => ({ key, start, label, ...notiTotals(list) }));
  return all.slice(0, count).map((m, i) => ({ ...m, current: i === 0, prev: all[i + 1] || null }));
}

export function compareNet(cur, prev) {
  if (prev === null || prev === undefined) return null;
  const delta = cur - prev;
  return { delta, pct: prev === 0 ? null : (delta / Math.abs(prev)) * 100 };
}

export const hasPeriodData = (p) => (p.inCount || 0) + (p.outCount || 0) + (p.missing || 0) > 0;

export function notiWeekSeries(rows = [], now = new Date(), count = 52) {
  const thisStart = startOfWeek(now);
  const buckets = Array.from({ length: count }, (_, i) => ({ start: thisStart - i * 7 * DAY_MS, rows: [] }));
  const oldest = thisStart - (count - 1) * 7 * DAY_MS;
  for (const r of rows) {
    const ts = parseVNStamp(r?.received_at);
    if (ts === null || ts < oldest) continue;
    const idx = Math.round((thisStart - startOfWeek(new Date(ts))) / (7 * DAY_MS));
    if (idx >= 0 && idx < count) buckets[idx].rows.push(r);
  }
  const all = buckets.map(({ start, rows: list }, i) => ({
    start,
    end: start + 6 * DAY_MS,
    from: formatVNDate(new Date(start)),
    to: formatVNDate(new Date(start + 6 * DAY_MS)),
    current: i === 0,
    ...notiTotals(list),
  }));
  return all.map((w, i) => ({ ...w, prev: all[i + 1] || null }));
}

export function notiWeeks(rows = [], now = new Date()) {
  const [thisWeek, lastWeek] = notiWeekSeries(rows, now, 2);
  return { thisWeek, lastWeek, startsAt: startOfWeek(now) };
}
