import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const HERE = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: new URL('../../.env.development', import.meta.url), quiet: true });

export const V2_DIR = process.env.V2_TSV_DIR || path.resolve(HERE, '../../data/v2');

export const META_TABLES = ['dm_the', 'dm_cardholder', 'dm_the_category'];

export function dataSource() {
  const v = String(process.env.DATA_SOURCE ?? '').trim().toLowerCase();
  return v === 'sheet' || v === 'tsv' ? v : 'auto';
}

export function devOnly() {
  return dataSource() === 'tsv';
}

export function noSheet(op, what) {
  return new Error(
    `${op} Google Sheet bị chặn (${what}): DATA_SOURCE=tsv là chế độ dev, chỉ đọc/ghi data/v2/*.tsv. ` +
    `Đổi DATA_SOURCE=sheet trong .env.development để làm việc với workbook, hoặc dùng \`yarn sync\` để đối chiếu/đẩy dữ liệu.`,
  );
}
export function isMetaTable(name) {

  const t = String(name ?? '').trim().toLowerCase();
  const src = dataSource();
  if (src === 'sheet') return false;
  if (META_TABLES.includes(t)) return true;

  return src === 'tsv' && t.startsWith('gd');
}

export function metaRows(name, dir = V2_DIR) {
  const table = String(name ?? '').trim().toLowerCase();
  if (!isMetaTable(table)) return null;
  const sheet = readTsvSheet(table, dir);
  if (!sheet) throw new Error(`Bảng '${table}' đang đọc từ file (DATA_SOURCE=${dataSource()}) nhưng không có file: ${path.join(dir, `${table}.tsv`)}`);
  return sheet.rows;
}

export function v2Available(dir = V2_DIR) {
  try {
    return fs.statSync(path.join(dir, 'dm_the.tsv')).isFile();
  } catch {
    return false;
  }
}

export function v2Catalog(dir = V2_DIR) {
  return isMetaTable('dm_the_category') && v2Available(dir);
}

export function v2TabNames(dir = V2_DIR) {
  let files;
  try {
    files = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const names = files.filter((f) => f.endsWith('.tsv')).map((f) => f.slice(0, -4).toLowerCase());
  const rest = names.filter((n) => !META_TABLES.includes(n)).sort();
  return [...META_TABLES.filter((n) => names.includes(n)), ...rest];
}

export function readTsvSheet(name, dir = V2_DIR) {
  const file = path.join(dir, `${name}.tsv`);
  if (!fs.existsSync(file)) return null;
  const rows = fs.readFileSync(file, 'utf8').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));

  const codes = (rows[0] ?? []).map((c) => String(c ?? '').trim());
  let last = -1;
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0] ?? '').trim()) last = i;
  const records = [];
  for (let i = last + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row.some((c) => String(c ?? '').trim())) continue;
    const rec = { row_number: i + 1 };
    codes.forEach((code, ci) => {
      if (!code || code === 'row_code') return;
      rec[code] = String(row[ci] ?? '').trim();
    });
    records.push(rec);
  }
  return { codes, records, rows };
}

export function v2Products(dir = V2_DIR) {
  const sheet = readTsvSheet('dm_the', dir);
  if (!sheet) return [];
  return sheet.records.map((r) => ({
    id: String(r.id ?? '').trim(),
    statement_day: String(r.statement_day ?? '').trim(),
    statement_due_day: String(r.statement_due_day ?? '').trim(),
    cashback_period_type: String(r.cashback_period_type ?? '').trim(),

    cashback_amount_cap: String(r.cashback_cap ?? '').replace(/[^0-9]/g, ''),
    cashback_percent: String(r.cashback_percent ?? '').trim(),
  }));
}

export function v2Cards(dir = V2_DIR) {
  return readTsvSheet('dm_cardholder', dir)?.records ?? [];
}

export function v2Ledger(name, dir = V2_DIR) {
  return readTsvSheet(name.toLowerCase(), dir)?.records ?? [];
}

const cell = (v) => String(v ?? '').replace(/[\t\n]/g, ' ');

function metaHead(rows, name) {
  const head = (rows[0] ?? []).map((c) => String(c ?? '').trim());
  const idCol = head.indexOf('id');
  if (idCol < 0) throw new Error(`Bảng metadata '${name}' không có cột id`);
  return { head, idCol, from: (() => { let last = -1; for (let i = 0; i < rows.length; i++) if (String(rows[i][0] ?? '').trim()) last = i; return last + 1; })() };
}
function metaFile(name, dir = V2_DIR) {
  const table = String(name ?? '').trim().toLowerCase();
  if (META_TABLES.includes(table)) return table;

  if (devOnly() && fs.existsSync(path.join(dir, `${table}.tsv`))) return table;
  if (devOnly()) {
    throw new Error(`Bảng '${table}': DATA_SOURCE=tsv là chế độ dev, chỉ ghi được bảng có file trong data/v2/ — '${table}' không có file nào.`);
  }
  throw new Error(`Bảng '${table}' không ghi ra file được — chỉ dm_* ghi được (sổ GD ghi thẳng lên Sheet; xem DATA_SOURCE trong .env.development)`);
}

export function metaIds(name, dir = V2_DIR) {
  const rows = metaRows(name, dir);
  const { idCol, from } = metaHead(rows, name);
  return new Set(rows.slice(from).map((r) => String(r[idCol] ?? '').trim()).filter(Boolean));
}
export function writeMetaRows(name, rows, dir = V2_DIR) {
  const file = path.join(dir, `${metaFile(name, dir)}.tsv`);
  const body = `${rows.map((r) => r.map(cell).join('\t')).join('\n')}\n`;

  fs.writeFileSync(`${file}.tmp`, body);
  fs.renameSync(`${file}.tmp`, file);
  return file;
}

function tsvLines(name, dir = V2_DIR) {
  const table = String(name ?? '').trim().toLowerCase();
  const sheet = readTsvSheet(table, dir);
  if (!sheet) throw new Error(`Không có file cho bảng '${name}': ${path.join(dir, `${table}.tsv`)}`);
  return sheet.rows;
}
export function tsvReadRow(name, rowNumber, dir = V2_DIR) {
  return tsvLines(name, dir)[rowNumber - 1] ?? [];
}
export function tsvWriteRow(name, rowNumber, values, dir = V2_DIR) {
  const rows = tsvLines(name, dir);
  rows[rowNumber - 1] = values.map(cell);
  return writeMetaRows(name, rows, dir);
}
export function tsvInsertRow(name, rowNumber, values, dir = V2_DIR) {
  const rows = tsvLines(name, dir);
  rows.splice(rowNumber - 1, 0, values.map(cell));
  return writeMetaRows(name, rows, dir);
}
export function tsvDeleteRow(name, rowNumber, dir = V2_DIR) {
  const rows = tsvLines(name, dir);
  const [gone] = rows.splice(rowNumber - 1, 1);
  writeMetaRows(name, rows, dir);
  return gone ?? [];
}

export function tsvWriteRanges(spreadsheetId, ranges, dir = V2_DIR) {
  let written = 0;
  for (const { range, values } of ranges ?? []) {
    const m = /^(.+)![A-Za-z]+(\d+):/.exec(String(range ?? ''));
    if (!m) continue;
    tsvWriteRow(m[1], Number(m[2]), values?.[0] ?? [], dir);
    written += 1;
  }
  return written;
}
export function updateMetaRow(name, id, patch, dir = V2_DIR) {
  const rows = metaRows(name, dir);
  const { head, idCol, from } = metaHead(rows, name);
  const at = rows.findIndex((r, i) => i >= from && String(r[idCol] ?? '').trim() === String(id).trim());
  if (at < 0) return null;
  for (const [k, v] of Object.entries(patch)) {
    const ci = head.indexOf(k);
    if (ci < 0) throw new Error(`Bảng '${name}' không có cột '${k}'`);
    rows[at][ci] = v;
  }
  writeMetaRows(name, rows, dir);
  return { row_number: at + 1 };
}
export function appendMetaRow(name, record, dir = V2_DIR) {
  const rows = metaRows(name, dir);
  const { head, idCol, from } = metaHead(rows, name);
  const id = String(record.id ?? '').trim();
  if (!id) throw new Error(`Bảng '${name}': thiếu id`);

  for (const k of Object.keys(record)) if (!head.includes(k)) throw new Error(`Bảng '${name}' không có cột '${k}'`);
  if (rows.some((r, i) => i >= from && String(r[idCol] ?? '').trim() === id)) throw new Error(`id '${id}' đã có trong '${name}'`);

  const row = head.map((c, ci) => (ci === 0 ? '' : (c in record ? record[c] : '')));
  let at = rows.length;
  while (at > from && !rows[at - 1].some((c) => String(c ?? '').trim())) at -= 1;
  rows.splice(at, 0, row);
  writeMetaRows(name, rows, dir);
  return { row_number: at + 1 };
}
export function deleteMetaRow(name, id, dir = V2_DIR) {
  const rows = metaRows(name, dir);
  const { idCol, from } = metaHead(rows, name);
  const at = rows.findIndex((r, i) => i >= from && String(r[idCol] ?? '').trim() === String(id).trim());
  if (at < 0) return null;
  const [gone] = rows.splice(at, 1);
  writeMetaRows(name, rows, dir);
  return { row_number: at + 1, row: gone };
}
