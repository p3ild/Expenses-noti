import { recordState } from '../../../../scripts/core-engine/group-rows.mjs';

export const REPAID_FIELD = 'statement_payment_date';

export function recordsOf(g) {
  return (g && ((g.records || []).length ? g.records : (g.sub || []).flatMap((s) => s.records || []))) || [];
}
export function cardCounts(groups = []) {
  const statesOf = groups.map((g) => recordsOf(g).map((r) => recordState(r, REPAID_FIELD)));
  return {
    mustPay: statesOf.filter((st) => st.includes('debt')).length,
    advanced: statesOf.filter((st) => !st.includes('debt') && st.includes('bu')).length,
  };
}
