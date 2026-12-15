import { normText, parseVnd } from './string-util.mjs';

import { refundAmountOf } from './cashback-periods.mjs';

export function dateKey(s) {

  const m = String(s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return Infinity;
  return Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]);
}

export const isCollected = (r) => !!(String(r.payment_date ?? '').trim() && String(r.payment_amount ?? '').trim());
export const isRepaid = (r, field = 'statement_payment_date') => !!String(r[field] ?? '').trim();
export function recordState(r, repaidField = 'statement_payment_date') {
  if (!isRepaid(r, repaidField)) return 'debt';
  return isCollected(r) ? 'done' : 'bu';
}

export function isSelfSpend(r) {

  const subject = normText(r?.subject ?? '');
  const card = normText(r?.card_holder ?? '');
  if (!subject || !card) return false;
  const m = card.match(/^the cua\s+(.+)$/);
  const owner = (m ? m[1] : card).trim();
  if (!owner) return false;
  const words = (s) => s.split(/\W+/).filter(Boolean);
  const ownerWords = words(owner);
  return words(subject).some((w) => ownerWords.includes(w));
}

export function isRepaidToCredit(r) {
  return normText(r?.repaid_to_credit ?? '') === 'x';
}

export function group_total(arr, noAmountIsCredit = false) {
  return arr.reduce((s, r) => {
    const a = parseVnd(r.amount);
    if (a) return s + a;

    return noAmountIsCredit && r.payment_amount ? s - parseVnd(r.payment_amount) : s;
  }, 0);
}

export function group_paid(arr, field = 'payment_amount', paidOnly = false, noAmountIsCredit = false) {

  return arr.reduce((s, r) => {
    if (paidOnly && !isCollected(r)) return s;
    const own = parseVnd(r[field]);
    const v = !own && noAmountIsCredit ? parseVnd(r.payment_amount) : own;
    return v ? s + v : s;
  }, 0);
}

export function group_fee(arr) {

  return arr.reduce((s, r) => (r.fee_amount ? s + parseVnd(r.fee_amount) : s), 0);
}
export function group_fee_pct(arr) {

  let fee = 0, amount = 0;
  for (const r of arr) {
    if (!r.fee_amount) continue;
    fee += parseVnd(r.fee_amount);
    amount += parseVnd(r.amount);
  }
  return amount ? (fee / amount) * 100 : null;
}

export function groupRows(records, {
  field, field2 = null, subField = null, sortBy = 'total',
  showPaid = false, paidField = 'payment_amount', paidOnly = false, showFee = false,
  noAmountIsCredit = false, repaidField = null,
} = {}) {

  const debt = (arr) => (repaidField ? arr.filter((r) => recordState(r, repaidField) === 'debt') : arr);
  const bu = (arr) => (repaidField ? arr.filter((r) => recordState(r, repaidField) === 'bu') : []);

  const notSelf = (arr) => (repaidField ? arr.filter((r) => !isSelfSpend(r)) : arr);
  const total = (arr) => group_total(debt(arr), noAmountIsCredit);
  const unpaid = (arr) => (repaidField ? group_total(notSelf(bu(arr)), noAmountIsCredit) : 0);
  const paid = (arr) => group_paid(notSelf(arr), paidField, paidOnly, noAmountIsCredit);
  const groupKey = (r) => [r[field], field2 ? r[field2] : null].filter(Boolean).join(' · ') || '(không rõ)';
  const groups = new Map();
  for (const r of records) {
    const s = groupKey(r);
    const arr = groups.get(s) || [];
    arr.push(r);
    groups.set(s, arr);
  }

  const groupDue = (arr) => (subField ? Math.min(...arr.map((r) => dateKey(r[subField]))) : Infinity);
  const order = [...groups.entries()].sort((a, b) => {
    if (sortBy === 'due') {
      const da = groupDue(a[1]), db = groupDue(b[1]);
      if (da !== db) return da - db;
      return a[0].localeCompare(b[0], 'vi');
    }
    if (sortBy === 'key') return a[0].localeCompare(b[0], 'vi');
    return total(b[1]) - total(a[1]);
  });

  const groupsOut = order.map(([s, arr]) => {
    const g = { key: s, gd: arr.length, total: total(arr), records: arr };
    if (showPaid) { g.paid = paid(arr); g.unpaid = unpaid(arr); }
    if (showFee) { g.fee = group_fee(arr); g.fee_pct = group_fee_pct(arr); }
    if (subField) {
      const sub = new Map();
      for (const r of arr) {
        const k = r[subField] || '(chưa có)';
        const sa = sub.get(k) || [];
        sa.push(r);
        sub.set(k, sa);
      }
      g.sub = [...sub.entries()].map(([k, sa]) => {
        const x = { key: k, gd: sa.length, total: total(sa), records: sa };
        if (showPaid) { x.paid = paid(sa); x.unpaid = unpaid(sa); }
        if (showFee) { x.fee = group_fee(sa); x.fee_pct = group_fee_pct(sa); }
        return x;
      }).sort((x, y) => dateKey(x.key) - dateKey(y.key));
    }
    return g;
  });

  const viewAmount = total(records);
  const viewPaid = showPaid ? paid(records) : 0;
  const viewUnpaid = showPaid ? unpaid(records) : 0;

  const selfTotal = repaidField ? group_total(records.filter((r) => isSelfSpend(r)), false) : 0;

  const creditTotal = repaidField
    ? records.filter((r) => isRepaidToCredit(r)).reduce((s, r) => s + refundAmountOf(r), 0)
    : 0;

  const heldOf = (arr) => (repaidField && !arr.some((r) => recordState(r, repaidField) === 'debt')
    ? -unpaid(arr)
    : paid(arr) - unpaid(arr));
  const viewHeld = groupsOut.reduce((s, g) => s + heldOf(g.records), 0);
  return {
    total_gd: records.length,
    total_amount: viewAmount,
    ...(showPaid ? { total_paid: viewPaid, total_unpaid: viewUnpaid, total_held: viewHeld, total_self: selfTotal, total_repaid_to_credit: creditTotal } : {}),

    ...(showFee ? { total_fee: group_fee(records), total_fee_pct: group_fee_pct(records) } : {}),
    groups: groupsOut,
  };
}

export function selftest() {
  const rec = (o) => ({ amount: '1.000.000', ...o });
  const sum = groupRows([
    rec({ card_product: 'B', card_holder: 'Duy', statement_due_date: '10/10/2026', payment_date: '1/10/2026', payment_amount: '500.000', fee_amount: '20.000' }),
    rec({ card_product: 'B', card_holder: 'Duy', statement_due_date: '05/10/2026' }),
    rec({ card_product: 'A', card_holder: 'Tú', statement_due_date: '05/10/2026', amount: '3.000.000' }),
  ], { field: 'card_product', field2: 'card_holder', subField: 'statement_due_date', sortBy: 'due', showPaid: true, paidField: 'amount', paidOnly: true, showFee: true });

  if (sum.total_gd !== 3) throw new Error(`total_gd ${sum.total_gd}`);
  if (sum.total_amount !== 5_000_000) throw new Error(`total_amount ${sum.total_amount}`);

  if (sum.total_paid !== 1_000_000) throw new Error(`total_paid ${sum.total_paid}`);

  if (sum.total_unpaid !== 0) throw new Error(`total_unpaid ${sum.total_unpaid}`);

  if (sum.total_held !== 1_000_000) throw new Error(`total_held ${sum.total_held}`);
  if (sum.total_fee !== 20_000) throw new Error(`total_fee ${sum.total_fee}`);

  if (Math.abs(sum.total_fee_pct - 2) > 1e-9) throw new Error(`total_fee_pct ${sum.total_fee_pct}`);
  if (groupRows([rec({ k: 'x' })], { field: 'k' }).total_fee_pct !== undefined) throw new Error('không bật showFee thì không có total_fee_pct');

  if (groupRows([rec({ k: 'x' })], { field: 'k', showFee: true }).total_fee_pct !== null) throw new Error('không có phí → % phí null');
  if (groupRows([rec({ k: 'x' })], { field: 'k' }).total_paid !== undefined) throw new Error('không bật showPaid thì không có total_paid');
  if (groupRows([rec({ k: 'x' })], { field: 'k' }).total_unpaid !== undefined) throw new Error('không bật showPaid thì không có total_unpaid');
  if (groupRows([rec({ k: 'x' })], { field: 'k' }).total_held !== undefined) throw new Error('không bật showPaid thì không có total_held');
  if (groupRows([rec({ k: 'x' })], { field: 'k' }).total_fee !== undefined) throw new Error('không bật showFee thì không có total_fee');
  const b = sum.groups.find((g) => g.key === 'B · Duy');
  if (!b || b.gd !== 2 || b.total !== 2_000_000) throw new Error('nhóm B · Duy sai');
  if (b.paid !== 1_000_000) throw new Error(`paid (chỉ GD đã trả) ${b.paid}`);
  if (b.unpaid !== 0) throw new Error(`không khai repaidField thì ứng trước 0 (got ${b.unpaid})`);
  if (b.fee !== 20_000) throw new Error(`fee ${b.fee}`);

  if (Math.abs(b.fee_pct - 2) > 1e-9) throw new Error(`fee_pct nhóm ${b.fee_pct}`);
  const bSubFee = b.sub.find((s) => s.key === '10/10/2026');
  if (Math.abs(bSubFee.fee_pct - 2) > 1e-9) throw new Error(`fee_pct kì ${bSubFee.fee_pct}`);
  if (b.sub[0].fee_pct !== null) throw new Error(`kì không có phí → % phí null (got ${b.sub[0].fee_pct})`);
  if (b.sub.map((s) => s.key).join('|') !== '05/10/2026|10/10/2026') throw new Error('kì phải xếp theo ngày');
  if (b.sub[1].paid !== 1_000_000) throw new Error('kì có GD đã trả phải giữ paid');

  if (b.sub[0].paid !== 0 || b.sub[0].unpaid !== 0) throw new Error(`kì 05/10 ứng trước 0 (got paid ${b.sub[0].paid} / unpaid ${b.sub[0].unpaid})`);
  if (b.sub[1].unpaid !== 0) throw new Error(`kì 10/10 ứng trước 0 (got ${b.sub[1].unpaid})`);

  if (sum.groups.map((g) => g.key).join('|') !== 'A · Tú|B · Duy') throw new Error(`thứ tự nhóm theo hạn: ${sum.groups.map((g) => g.key)}`);

  const byTotal = groupRows([rec({ k: 'x', amount: '1.000.000' }), rec({ k: 'y', amount: '9.000.000' })], { field: 'k' });
  if (byTotal.groups[0].key !== 'y') throw new Error('mặc định xếp theo tiền desc');

  const blank = groupRows([rec({})], { field: 'subject', subField: 'statement_due_date' });
  if (blank.groups[0].key !== '(không rõ)' || blank.groups[0].sub[0].key !== '(chưa có)') throw new Error('khoá trống');

  const none = groupRows([], { field: 'subject' });
  if (none.total_gd !== 0 || none.total_amount !== 0 || none.groups.length !== 0) throw new Error('rỗng');

  const creditRows = [rec({ k: 'x', amount: '', payment_amount: '2.000.000' })];
  const credit = groupRows(creditRows, { field: 'k', noAmountIsCredit: true });
  if (credit.total_amount !== -2_000_000 || credit.groups[0].total !== -2_000_000) throw new Error(`tiền được phép tiêu phải âm (got ${credit.total_amount})`);
  if (group_total(creditRows) !== 0) throw new Error('không khai noAmountIsCredit thì vẫn để 0');

  const both = groupRows([rec({ k: 'x', payment_amount: '500.000' })], { field: 'k', noAmountIsCredit: true });
  if (both.total_amount !== 1_000_000) throw new Error(`GD có đủ hai số thì Σ amount (got ${both.total_amount})`);

  const mixed = groupRows([
    rec({ k: 'x', amount: '10.000.000' }),
    rec({ k: 'x', amount: '', payment_amount: '4.000.000' }),
  ], { field: 'k', noAmountIsCredit: true });
  if (mixed.groups[0].total !== 6_000_000) throw new Error(`kì trộn phải net (got ${mixed.groups[0].total})`);

  const paidOpts = { field: 'k', showPaid: true, paidField: 'amount', paidOnly: true, noAmountIsCredit: true };
  const creditPaid = groupRows([rec({ k: 'x', amount: '', payment_amount: '2.000.000', payment_date: '1/10/2026' })], paidOpts);
  if (creditPaid.total_paid !== 2_000_000 || creditPaid.groups[0].paid !== 2_000_000) throw new Error(`đã trả gốc phải dương (got ${creditPaid.total_paid})`);
  const noDate = groupRows([rec({ k: 'x', amount: '', payment_amount: '2.000.000' })], paidOpts);
  if (noDate.total_paid !== 0) throw new Error(`chưa có ngày trả thì không tính vào đã trả gốc (got ${noDate.total_paid})`);

  const bothPaid = groupRows([rec({ k: 'x', payment_amount: '500.000', payment_date: '1/10/2026' })], paidOpts);
  if (bothPaid.total_paid !== 1_000_000) throw new Error(`GD có đủ hai số: gốc = amount (got ${bothPaid.total_paid})`);

  const mixedPaid = groupRows([
    rec({ k: 'x', amount: '10.000.000', payment_amount: '10.000.000', payment_date: '1/10/2026' }),
    rec({ k: 'x', amount: '', payment_amount: '4.000.000', payment_date: '2/10/2026' }),
  ], paidOpts);
  if (mixedPaid.groups[0].paid !== 14_000_000 || mixedPaid.groups[0].total !== 6_000_000) {
    throw new Error(`kì trộn: đã trả ${mixedPaid.groups[0].paid} / phải trả ${mixedPaid.groups[0].total}`);
  }

  const mixOpts = { ...paidOpts, subField: 'statement_due_date', repaidField: 'statement_payment_date' };
  const MIXED = [
    rec({ k: 'x', amount: '3.000.000', statement_due_date: '10/10/2026' }),
    rec({ k: 'x', amount: '4.000.000', statement_due_date: '05/10/2026', statement_payment_date: '04/10/2026' }),
    rec({ k: 'x', amount: '5.000.000', statement_due_date: '05/10/2026', statement_payment_date: '04/10/2026', payment_date: '03/10/2026', payment_amount: '5.000.000' }),
  ];
  const mixedState = groupRows(MIXED, mixOpts);
  if (mixedState.total_amount !== 3_000_000) throw new Error(`phải trả chỉ tính dòng CHƯA trả thẻ (got ${mixedState.total_amount})`);
  if (mixedState.total_unpaid !== 4_000_000) throw new Error(`ứng trước chỉ tính dòng đã trả thẻ mà chưa thu (got ${mixedState.total_unpaid})`);
  if (mixedState.total_paid !== 5_000_000) throw new Error(`đã thu vẫn là Σ dòng đã thu (got ${mixedState.total_paid})`);

  if (mixedState.total_held !== 1_000_000) throw new Error(`đang giữ = đã thu − ứng trước (got ${mixedState.total_held})`);

  const buOnly = groupRows([MIXED[1]], mixOpts);
  if (buOnly.total_held !== -4_000_000) {
    throw new Error(`thẻ đã trả thẻ vẫn góp −ứng trước vào đang giữ (got ${buOnly.total_held})`);
  }

  const twoCards = groupRows([{ ...MIXED[0], card: 'A' }, { ...MIXED[2], card: 'A' }, { ...MIXED[1], card: 'B' }],
    { ...mixOpts, field: 'card' });
  if (twoCards.total_held !== 1_000_000) {
    throw new Error(`đang giữ = thẻ còn nợ (đã thu − ứng trước) + thẻ đã tất toán (−ứng trước) (got ${twoCards.total_held})`);
  }
  if (mixedState.total_gd !== 3) throw new Error(`total_gd đếm mọi dòng đang bày (got ${mixedState.total_gd})`);
  const k05 = mixedState.groups[0].sub.find((s) => s.key === '05/10/2026');
  const k10 = mixedState.groups[0].sub.find((s) => s.key === '10/10/2026');
  if (k05.total !== 0 || k05.unpaid !== 4_000_000 || k05.paid !== 5_000_000) {
    throw new Error(`kì đã trả thẻ: phải trả 0 · ứng trước 4tr · đã thu 5tr (got ${k05.total}/${k05.unpaid}/${k05.paid})`);
  }
  if (k10.total !== 3_000_000 || k10.unpaid !== 0) throw new Error(`kì chưa trả thẻ: phải trả 3tr · ứng trước 0 (got ${k10.total}/${k10.unpaid})`);

  const noRepaid = groupRows(MIXED, paidOpts);
  if (noRepaid.total_amount !== 12_000_000 || noRepaid.total_unpaid !== 0) {
    throw new Error(`không khai repaidField thì cộng cả 3 dòng (got ${noRepaid.total_amount}/${noRepaid.total_unpaid})`);
  }

  if (recordState(MIXED[0]) !== 'debt' || recordState(MIXED[1]) !== 'bu' || recordState(MIXED[2]) !== 'done') {
    throw new Error('recordState phải là debt / bu / done');
  }
  if (!isCollected(MIXED[2]) || isCollected(MIXED[1])) throw new Error('isCollected: cần CẢ ngày lẫn tiền trả về');

  const self = (o) => rec({ card_holder: 'Thẻ của Duy', ...o });
  if (!isSelfSpend(self({ subject: 'Duy' }))) throw new Error('subject là chủ thẻ → tự tiêu');
  if (!isSelfSpend(self({ subject: 'duy - Amex' }))) throw new Error('tự tiêu so theo từ, không phải cả chuỗi');
  if (isSelfSpend(self({ subject: 'Duyệt' }))) throw new Error('"Duy" không được khớp "Duyệt" (so từ, không substring)');
  if (isSelfSpend(self({ subject: 'Tú' }))) throw new Error('subject người khác → không phải tự tiêu');
  if (isSelfSpend(rec({ subject: 'Duy', card_holder: '' }))) throw new Error('thiếu chủ thẻ → không kết luận');

  if (isSelfSpend(rec({}))) throw new Error('dòng thiếu subject + chủ thẻ → KHÔNG phải tự tiêu');
  if (groupRows([rec({ k: 'x' }), rec({ k: 'x' })], mixOpts).total_self !== 0) {
    throw new Error('hai dòng đều thiếu subject/chủ thẻ không được tính là tự tiêu của nhau');
  }
  if (!isSelfSpend(rec({ subject: 'Duy', card_holder: 'Thẻ của Duy - Amex' }))) {
    throw new Error('chủ thẻ có hậu tố ("- Amex") vẫn khớp');
  }

  const SELFROWS = [

    self({ k: 'S', subject: 'Duy', amount: '2.000.000', statement_payment_date: '04/10/2026', payment_date: '03/10/2026', payment_amount: '2.000.000' }),

    self({ k: 'S', subject: 'Tú', amount: '3.000.000', statement_payment_date: '04/10/2026', payment_date: '03/10/2026', payment_amount: '3.000.000' }),

    self({ k: 'S', subject: 'Duy', amount: '1.000.000' }),
  ];
  const selfState = groupRows(SELFROWS, mixOpts);
  if (selfState.total_amount !== 1_000_000) throw new Error(`phải trả VẪN tính dòng tự tiêu chưa trả thẻ (got ${selfState.total_amount})`);
  if (selfState.total_paid !== 3_000_000) throw new Error(`đã thu KHÔNG cộng dòng tự tiêu (got ${selfState.total_paid})`);
  if (selfState.total_unpaid !== 0) throw new Error(`ứng trước không cộng dòng tự tiêu (got ${selfState.total_unpaid})`);
  if (selfState.total_held !== 3_000_000) throw new Error(`đang giữ KHÔNG cộng dòng tự tiêu (got ${selfState.total_held})`);
  if (selfState.total_self !== 3_000_000) throw new Error(`tự tiêu = Σ mọi dòng subject là chủ thẻ (got ${selfState.total_self})`);
  if (selfState.total_gd !== 3) throw new Error(`total_gd vẫn đếm dòng tự tiêu (got ${selfState.total_gd})`);

  const noRepaidSelf = groupRows(SELFROWS, paidOpts);
  if (noRepaidSelf.total_self !== 0) throw new Error(`không khai repaidField thì tự tiêu = 0 (got ${noRepaidSelf.total_self})`);
  if (noRepaidSelf.total_paid !== 5_000_000) throw new Error(`không khai repaidField → đã thu cộng cả dòng tự tiêu đã tất toán (got ${noRepaidSelf.total_paid})`);

  if (groupRows(SELFROWS, { field: 'k', repaidField: 'statement_payment_date' }).total_self !== undefined) {
    throw new Error('không bật showPaid thì không có total_self');
  }

  const CREDITROWS = [
    rec({ k: 'C', subject: 'Tú', amount: '10.000.000', expected_refund: '800.000', actual_refund: '1.000.000', repaid_to_credit: 'x', statement_payment_date: '04/10/2026', payment_date: '03/10/2026', payment_amount: '10.000.000' }),
    rec({ k: 'C', subject: 'Tú', amount: '5.000.000', expected_refund: '400.000', repaid_to_credit: 'X' }),

    rec({ k: 'C', subject: 'Tú', amount: '3.000.000', expected_refund: '900.000' }),
  ];
  const creditState = groupRows(CREDITROWS, mixOpts);
  if (creditState.total_repaid_to_credit !== 1_400_000) {
    throw new Error(`hoàn trực tiếp về thẻ = Σ số hoàn của dòng gắn x (got ${creditState.total_repaid_to_credit})`);
  }

  if (creditState.total_paid !== 10_000_000) throw new Error(`hoàn về thẻ KHÔNG đổi "đã thu" (got ${creditState.total_paid})`);
  if (creditState.total_amount !== 8_000_000) throw new Error(`hoàn về thẻ KHÔNG đổi "phải trả" (got ${creditState.total_amount})`);
  if (creditState.total_held !== 10_000_000) throw new Error(`hoàn về thẻ KHÔNG đổi "đang giữ" (got ${creditState.total_held})`);
  if (!isRepaidToCredit(CREDITROWS[0]) || !isRepaidToCredit(CREDITROWS[1]) || isRepaidToCredit(CREDITROWS[2])) {
    throw new Error('repaid_to_credit: x (hoa/thường) là có, trống là không');
  }
  if (isRepaidToCredit(rec({}))) throw new Error('dòng thiếu ô repaid_to_credit KHÔNG phải hoàn về thẻ');

  if (groupRows(CREDITROWS, paidOpts).total_repaid_to_credit !== 0) {
    throw new Error('không khai repaidField thì hoàn về thẻ = 0');
  }
  if (groupRows(CREDITROWS, { field: 'k', repaidField: 'statement_payment_date' }).total_repaid_to_credit !== undefined) {
    throw new Error('không bật showPaid thì không có total_repaid_to_credit');
  }
}
