import { formatVNDate, parseMoney, parseVnd, parseVNDate } from '../../../scripts/core-engine/string-util.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function isLoading(text) {
  return /^Đang\b/.test(String(text ?? ''));
}

export function messageClass(text, type = '') {
  const parts = ['message', type, isLoading(text) ? 'loading' : ''];
  return parts.filter(Boolean).join(' ');
}

export const legendLines = (inner) => String(inner ?? '').replaceAll(' · ', '<br>');

export function daysLeft(s) {
  const d = parseVNDate(String(s || '').trim());
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

export function dueLabel(s) {
  const n = daysLeft(s);
  if (n === null) return '';
  if (n === 0) return 'hôm nay';
  return n > 0 ? `còn ${n} ngày` : `quá hạn ${-n} ngày`;
}

export function agoLabel(s) {
  const n = daysLeft(s);
  if (n === null || n > 0) return '';
  return n === 0 ? 'hôm nay' : `${-n} ngày trước`;
}

export function dueRank(s) {
  const n = daysLeft(s);
  if (n === null) return [2, 0];
  return n >= 0 ? [0, n] : [1, -n];
}

export const money = (v) => {
  if (!String(v ?? '').trim()) return '';
  const n = parseMoney(v) || parseVnd(v);
  return `${n.toLocaleString('vi-VN')}₫`;
};

export const pct = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  return `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
};

export const pctOf = (v) => (pct(v) ? ` (${pct(v)})` : '');

export const signed = (n) => `${n < 0 ? '−' : '+'}${money(Math.abs(n))}`;

export const signedMoney = (v) => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (s.startsWith('-')) return `−${s.slice(1)}`;
  if (s.startsWith('−') || s.startsWith('+')) return s;
  return `+${s}`;
};

export function moneyInput(v) {
  const s = String(v ?? '').trim();
  if (s === '') return '';
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return s;
  if (!/^\d+([.,]\d+)?$/.test(s)) return s;
  return String(Math.round(Number(s.replace(',', '.')) * 1e6));
}

export function selftest() {
  if (esc('<a href="x">&\'</a>') !== '&lt;a href=&quot;x&quot;&gt;&amp;\'&lt;/a&gt;') throw new Error('esc');
  if (money(5027000) !== '5.027.000₫') throw new Error('money number');
  if (money('5.027.000') !== '5.027.000₫') throw new Error('money sheet string');
  if (money('5.027.000đ') !== '5.027.000₫') throw new Error('money có ký hiệu');
  if (money('80k') !== '80.000₫') throw new Error('money shorthand');
  if (money('') !== '' || money(null) !== '') throw new Error('money rỗng');
  if (money(0) !== '0₫') throw new Error('money 0');

  if (pct(1.2) !== '1,2%') throw new Error('pct thập phân VN');
  if (pct(2) !== '2%') throw new Error('pct số nguyên');
  if (pct(0) !== '0%') throw new Error('pct 0 là số THẬT (khác null) — vẫn in');
  if (pct(null) !== '' || pct(undefined) !== '' || pct('') !== '' || pct('abc') !== '') throw new Error('pct không tính được → rỗng');
  if (pctOf(1.2) !== ' (1,2%)') throw new Error('pctOf có dấu cách đầu vế (đứng sau số tiền)');
  if (pctOf(null) !== '') throw new Error('pctOf rỗng khi thiếu số — không để lại " ()"');
  if (signed(-80000000) !== '−80.000.000₫') throw new Error('signed âm');
  if (signed(1380378) !== '+1.380.378₫') throw new Error('signed dương');
  if (signedMoney('-65.000') !== '−65.000') throw new Error('signedMoney âm');
  if (signedMoney('−65.000') !== '−65.000') throw new Error('signedMoney âm dấu Unicode giữ nguyên');
  if (signedMoney('1.380.378') !== '+1.380.378') throw new Error('signedMoney dương có dấu +');
  if (signedMoney('+1.380.378') !== '+1.380.378') throw new Error('signedMoney đã có + thì giữ');
  if (signedMoney('') !== '' || signedMoney(null) !== '') throw new Error('signedMoney rỗng');
  if (moneyInput('7') !== '7000000') throw new Error('moneyInput triệu');
  if (moneyInput('0.8') !== '800000') throw new Error('moneyInput thập phân chấm');
  if (moneyInput('0,8') !== '800000') throw new Error('moneyInput dấu phẩy VN');
  if (moneyInput('80') !== String(80000000)) throw new Error('moneyInput 80 → 80tr');
  if (moneyInput('7.000.000') !== '7.000.000') throw new Error('moneyInput đã đủ nghìn');
  if (moneyInput('80m') !== '80m') throw new Error('moneyInput shorthand');
  if (moneyInput(' 20 ') !== '20000000') throw new Error('moneyInput khoảng trắng');
  if (moneyInput('') !== '' || moneyInput(undefined) !== '') throw new Error('moneyInput rỗng');

  const shift = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return formatVNDate(d); };
  if (dueLabel(shift(0)) !== 'hôm nay') throw new Error('dueLabel hôm nay');
  if (dueLabel(shift(2)) !== 'còn 2 ngày') throw new Error('dueLabel còn ngày');
  if (dueLabel(shift(-3)) !== 'quá hạn 3 ngày') throw new Error('dueLabel quá hạn');
  if (dueLabel('') !== '' || dueLabel('(chưa có)') !== '') throw new Error('dueLabel ngày rỗng');

  if (agoLabel(shift(0)) !== 'hôm nay') throw new Error('agoLabel hôm nay');
  if (agoLabel(shift(-1)) !== '1 ngày trước') throw new Error('agoLabel 1 ngày');
  if (agoLabel(shift(-23)) !== '23 ngày trước') throw new Error('agoLabel nhiều ngày');
  if (agoLabel(shift(2)) !== '') throw new Error('agoLabel ngày tương lai');
  if (agoLabel('') !== '' || agoLabel(null) !== '') throw new Error('agoLabel ngày rỗng');

  const rank = (a, b) => (a[0] - b[0]) || (a[1] - b[1]);
  const order = [shift(30), shift(-9), shift(0), shift(-1), shift(2), '']
    .sort((x, y) => rank(dueRank(x), dueRank(y)));
  if (order.join('|') !== [shift(0), shift(2), shift(30), shift(-1), shift(-9), ''].join('|')) {
    throw new Error(`dueRank thứ tự: ${order.join('|')}`);
  }
  if (dueRank(shift(2))[0] !== 0 || dueRank(shift(-2))[0] !== 1) throw new Error('dueRank nhóm còn/quá hạn');
  if (dueRank(shift(-2))[1] !== 2 || dueRank(shift(-1))[1] - dueRank(shift(-2))[1] >= 0) throw new Error('dueRank quá hạn x ngày tăng dần');
  if (dueRank('(chưa có)')[0] !== 2) throw new Error('dueRank hạn không đọc được → cuối');

  if (messageClass('Đang lấy dữ liệu…') !== 'message loading') throw new Error('messageClass đang tải');
  if (messageClass('Đang ghi…', 'success') !== 'message success loading') throw new Error('messageClass giữ type');
  if (messageClass('Đã ghi xong', 'success') !== 'message success') throw new Error('messageClass không gắn cờ bừa');
  if (messageClass('') !== 'message') throw new Error('messageClass rỗng');

  if (!isLoading('Đang đọc sổ…') || !isLoading('Đang tải…')) throw new Error('isLoading nhận lời đang tải');
  if (isLoading('Đã ghi xong') || isLoading('Đangx') !== false) throw new Error('isLoading không bắt bừa');
  if (isLoading('') || isLoading(null)) throw new Error('isLoading rỗng');

  if (legendLines('a · b · c') !== 'a<br>b<br>c') throw new Error('legendLines ngắt mỗi vế một dòng');
  if (legendLines('Lọc: (không có điều kiện)') !== 'Lọc: (không có điều kiện)') throw new Error('legendLines một vế thì để nguyên');
  if (legendLines('<b>a</b> · b') !== '<b>a</b><br>b') throw new Error('legendLines giữ nguyên thẻ con');
  if (legendLines('') !== '' || legendLines(null) !== '') throw new Error('legendLines rỗng');
  console.log('shared/format selftest OK');
}
