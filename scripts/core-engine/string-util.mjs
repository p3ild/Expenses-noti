export function stripAccents(s) {

  return String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd');
}

export function normText(s) {

  return stripAccents(String(s)).toLowerCase().trim();
}

export function foldCase(s) {

  return String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function foldedVocab(values) {
  const order = [];
  const byKey = new Map();
  for (const raw of values || []) {
    const v = String(raw ?? '').trim();
    if (!v) continue;
    const key = foldCase(v);
    if (!byKey.has(key)) { byKey.set(key, new Map()); order.push(key); }
    const spell = byKey.get(key);
    spell.set(v, (spell.get(v) || 0) + 1);
  }
  return order.map((key) => {
    let value = '', best = 0, total = 0;
    for (const [spelling, n] of byKey.get(key)) {
      total += n;
      if (n > best) { value = spelling; best = n; }
    }
    return { key, value, count: total };
  });
}

export function canonicalOf(value, known) {
  const v = String(value ?? '').trim();
  const key = foldCase(v);
  if (!key) return v;
  for (const k of known || []) if (foldCase(k) === key) return String(k).trim();
  return v;
}

export function normalizeDate(s) {

  s = String(s).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    return `${String(Number(m[3])).padStart(2, '0')}/${String(Number(m[2])).padStart(2, '0')}/${m[1]}`;
  }
  s = s.replace(/[-.]/g, '/');
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    return `${String(Number(m[1])).padStart(2, '0')}/${String(Number(m[2])).padStart(2, '0')}/${m[3]}`;
  }
  return s;
}

export function seqRatio(a, b) {

  const la = a.length, lb = b.length;
  if (la === 0 && lb === 0) return 1.0;
  if (la === 0 || lb === 0) return 0.0;
  let matchLen = 0;
  const bIndex = new Map();
  for (let j = 0; j < lb; j++) {
    const ch = b[j];
    if (!bIndex.has(ch)) bIndex.set(ch, []);
    bIndex.get(ch).push(j);
  }
  for (let i = 0; i < la; i++) {
    const ch = a[i];
    if (!bIndex.has(ch)) continue;
    const js = bIndex.get(ch);
    for (const j of js) {
      let l = 0;
      while (i + l < la && j + l < lb && a[i + l] === b[j + l]) l++;
      if (l > matchLen) matchLen = l;
    }
  }
  return (2 * matchLen) / (la + lb);
}

export function fuzzyMatch(userInput, candidates) {

  if (!userInput || !candidates || !candidates.length) return null;
  const u = normText(userInput);
  const uWords = new Set(u.split(' '));

  for (const c of candidates) {
    if (normText(c) === u) return c;
  }

  if (u.length >= 3) {
    for (const c of candidates) {
      if (u.includes(normText(c))) return c;
    }
  }
  for (const c of candidates) {
    if (c.length >= 3 && normText(c).includes(u)) return c;
  }

  let bestSim = 0, best = null;
  for (const c of candidates) {
    const sim = seqRatio(u, normText(c));
    if (sim > bestSim) { bestSim = sim; best = c; }
  }
  if (bestSim >= 0.6) return best;

  let bestScore = 0;

  const toWords = (s) => normText(s).replace(/_/g, ' ').split(' ').filter(Boolean);
  for (const c of candidates) {
    const common = new Set([...uWords].filter((w) => toWords(c).includes(w)));
    if (common.size > bestScore) { bestScore = common.size; best = c; }
  }
  return bestScore > 0 ? best : null;
}

export function fuzzyMatchAll(userInput, candidates) {

  if (!userInput || !candidates || !candidates.length) return [];
  const u = normText(userInput);
  const uWords = new Set(u.split(' '));

  const exact = candidates.filter((c) => normText(c) === u);
  if (exact.length) return exact;

  if (u.length >= 3) {
    const subs = candidates.filter((c) => u.includes(normText(c)));
    if (subs.length) return subs;
  }
  const revSubs = candidates.filter((c) => c.length >= 3 && normText(c).includes(u));
  if (revSubs.length) return revSubs;

  const simMatches = candidates
    .filter((c) => seqRatio(u, normText(c)) >= 0.6)
    .sort((x, y) => seqRatio(u, normText(y)) - seqRatio(u, normText(x)));
  if (simMatches.length) return simMatches;

  const toWords = (s) => normText(s).replace(/_/g, ' ').split(' ').filter(Boolean);
  const wordMatches = candidates
    .map((c) => ({ c, s: new Set([...uWords].filter((w) => toWords(c).includes(w))).size }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s);
  if (wordMatches.length) return wordMatches.map((x) => x.c);

  return [];
}

export function parseVnd(text) {

  if (!text) return 0;
  const cleaned = String(text).replace(/[.\sđĐVNDvnd]/g, '').replace(/,/g, '');
  const n = parseInt(cleaned, 10);
  return Number.isNaN(n) ? 0 : n;
}

export function stripQuotes(s) {

  s = String(s).trim();
  while (s.length >= 2 && s[0] === s[s.length - 1] && (s[0] === "'" || s[0] === '"')) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export function parseMoney(v) {

  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v) : 0;
  const s = String(v ?? '').trim().toLowerCase().replace(/\s+/g, '');
  const m = s.match(/^([\d.,]+)(m|tr|k)?$/);
  if (!m) return 0;
  const mult = m[2] === 'm' || m[2] === 'tr' ? 1_000_000 : m[2] === 'k' ? 1_000 : 1;
  return Math.round(parseVnd(m[1]) * mult);
}

export function parseVNDate(s) {

  const m = String(s ?? '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}

export function formatVNDate(dt) {

  const p = (n) => String(n).padStart(2, '0');
  return `${p(dt.getDate())}/${p(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

export function parseVNStamp(s) {
  const m = String(s ?? '').trim().match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [h, mi, se] = [Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)];
  if (h > 23 || mi > 59 || se > 59) return null;
  const dt = new Date(y, mo - 1, d, h, mi, se);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt.getTime();
}

export function monthKey(s) {

  const m = normalizeDate(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `01/${m[2]}/${m[3]}` : '';
}

export function selftest() {

  if (stripAccents('Tú') !== 'Tu') throw new Error('stripAccents');
  if (normText('TÚ') !== 'tu') throw new Error('normText');
  if (normText(' Tú ') !== 'tu') throw new Error('normText trim');
  if (normText('Đối tượng tiêu') !== 'doi tuong tieu') throw new Error('normText đ');

  if (foldCase('  Siêu   thị ') !== 'siêu thị') throw new Error('foldCase hoa/thường + khoảng trắng');
  if (foldCase('Siêu thị') !== foldCase('siêu thị')) throw new Error('foldCase: hoa/thường là một');
  if (foldCase('Sieu thi') === foldCase('Siêu thị')) throw new Error('foldCase: thiếu dấu KHÔNG gộp');

  {
    const v = foldedVocab(['Siêu thị', 'siêu thị', 'siêu thị', 'Đi lại', 'ĐI LẠI']);
    if (v.length !== 2) throw new Error(`foldedVocab gộp chữ (got ${JSON.stringify(v)})`);

    if (v[0].value !== 'siêu thị' || v[0].count !== 3) throw new Error(`foldedVocab bản trội (got ${JSON.stringify(v[0])})`);

    if (v[1].value !== 'Đi lại' || v[1].count !== 2) throw new Error(`foldedVocab hoà giữ bản trước (got ${JSON.stringify(v[1])})`);
    if (foldedVocab(['', '  ', 'x']).length !== 1) throw new Error('foldedVocab bỏ rỗng');
    if (foldedVocab([]).length !== 0 || foldedVocab(null).length !== 0) throw new Error('foldedVocab rỗng → []');
  }

  {
    const known = ['Siêu thị', 'Đi lại'];
    if (canonicalOf('siêu thị', known) !== 'Siêu thị') throw new Error('canonicalOf gộp hoa/thường');
    if (canonicalOf('SIEU THI', known) !== 'SIEU THI') throw new Error('canonicalOf: thiếu dấu ≠ chữ có dấu → giữ nguyên');
    if (canonicalOf('Momo', known) !== 'Momo') throw new Error('canonicalOf chữ mới → giữ nguyên');
    if (canonicalOf('  siêu   thị ', known) !== 'Siêu thị') throw new Error('canonicalOf bỏ khoảng trắng thừa');
    if (canonicalOf('', known) !== '') throw new Error('canonicalOf rỗng');
  }
  if (normalizeDate('2026-8-5') !== '05/08/2026') throw new Error('normalizeDate iso');
  if (normalizeDate('8/5/2026') !== '08/05/2026') throw new Error('normalizeDate dm');
  if (normalizeDate('08-05-2026') !== '08/05/2026') throw new Error('normalizeDate dash');

  if (monthKey('12/09/2026') !== '01/09/2026') throw new Error('monthKey dd/mm');
  if (monthKey('5/9/2026') !== '01/09/2026') throw new Error('monthKey chưa pad');
  if (monthKey('2026-09-30') !== '01/09/2026') throw new Error('monthKey iso');
  if (monthKey('01/09/2026') !== '01/09/2026') throw new Error('monthKey đã là mùng 1');
  if (monthKey('') !== '' || monthKey('31/02/2026') !== '') throw new Error('monthKey không phải ngày → rỗng');
  if (parseVNDate(monthKey('31/12/2026')).getMonth() !== 11) throw new Error('monthKey parseVNDate đọc được');

  const candidates = ['Tú', 'Thịnh', 'Tú Anh', 'SacomBank'];
  if (fuzzyMatchAll('tu', candidates).length === 0) throw new Error('fuzzyMatchAll exact');
  if (fuzzyMatchAll('sacom', candidates)[0] !== 'SacomBank') throw new Error('fuzzyMatchAll substring');
  if (fuzzyMatchAll('SACOM', candidates)[0] !== 'SacomBank') throw new Error('fuzzyMatchAll case');

  if (fuzzyMatch('exim', ['Eximbank', 'MB Visa']) !== 'Eximbank') throw new Error('fuzzyMatch substring');
  if (fuzzyMatch('amex', ['Amex', 'MB Visa']) !== 'Amex') throw new Error('fuzzyMatch amex');
  if (fuzzyMatch('mb', ['MB Visa', 'MB JCB']) !== 'MB Visa') throw new Error('fuzzyMatch substring hit');
  if (fuzzyMatch('xz', ['MB Visa', 'MB JCB']) !== null) throw new Error('fuzzyMatch no-match');

  if (fuzzyMatch('MB VISA', ['MB_VISA', 'MB_JCB']) !== 'MB_VISA') throw new Error('fuzzyMatch underscore space');
  if (fuzzyMatch('MB JCB', ['MB_VISA', 'MB_JCB']) !== 'MB_JCB') throw new Error('fuzzyMatch underscore JCB');

  if (!normText('SACOMBANK').includes(normText('sacom'))) throw new Error('contains');
  if (!normText('Đối tượng tiêu').includes(normText('doi tuong'))) throw new Error('contains accent');

  if (parseVnd('20.000.000') !== 20000000) throw new Error('parseVnd dots');
  if (parseVnd('1,456,789') !== 1456789) throw new Error('parseVnd commas');
  if (parseVnd('5.968.000đ') !== 5968000) throw new Error('parseVnd đ');

  if (stripQuotes('"tú"') !== 'tú') throw new Error('stripQuotes dq');
  if (stripQuotes("'tú'") !== 'tú') throw new Error('stripQuotes sq');
  if (stripQuotes('"\'tú\'"') !== 'tú') throw new Error('stripQuotes nested');

  if (parseMoney('20.000.000') !== 20000000) throw new Error('parseMoney dots');
  if (parseMoney(20000000) !== 20000000) throw new Error('parseMoney number');
  if (parseMoney('80m') !== 80000000) throw new Error('parseMoney m');
  if (parseMoney('80tr') !== 80000000) throw new Error('parseMoney tr');
  if (parseMoney('350k') !== 350000) throw new Error('parseMoney k');
  if (parseMoney('9.650.000') !== 9650000) throw new Error('parseMoney sheet string');
  if (parseMoney('') !== 0 || parseMoney(null) !== 0 || parseMoney('abc') !== 0) throw new Error('parseMoney junk → 0');
  if (!Number.isInteger(parseMoney('1.999'))) throw new Error('parseMoney integer');

  if (formatVNDate(parseVNDate('07/10/2026')) !== '07/10/2026') throw new Error('VNDate round-trip (07/10 ≠ 10/07)');
  if (formatVNDate(parseVNDate('1/9/2026')) !== '01/09/2026') throw new Error('VNDate 0-pad');
  if (parseVNDate('31/02/2026') !== null) throw new Error('VNDate nonexistent day → null');
  if (parseVNDate('') !== null || parseVNDate('2026-10-07') !== null) throw new Error('VNDate junk → null');

  if (parseVNStamp('01/12/2026 22:00') <= parseVNStamp('01/12/2026 08:00')) throw new Error('VNStamp hour order');
  if (parseVNStamp('9/12/2026') >= parseVNStamp('10/12/2026')) throw new Error('VNStamp day order');
  if (parseVNStamp('02/12/2026 13:27:34') !== parseVNDate('02/12/2026').getTime() + (13 * 3600 + 27 * 60 + 34) * 1000) {
    throw new Error('VNStamp full stamp');
  }
  if (parseVNStamp('02/12/2026') !== parseVNDate('02/12/2026').getTime()) throw new Error('VNStamp date only');
  if (parseVNStamp('31/02/2026') !== null || parseVNStamp('02/12/2026 25:00') !== null) throw new Error('VNStamp invalid → null');
  console.log('string-util selftest OK');
}
