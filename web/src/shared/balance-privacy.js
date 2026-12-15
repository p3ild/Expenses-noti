const KEY = 'credit-balance-hidden';

const DEFAULT_HIDDEN = true;

function store() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readBalanceHidden() {
  const s = store();
  if (!s) return DEFAULT_HIDDEN;
  try {
    const raw = s.getItem(KEY);

    if (raw === null) return DEFAULT_HIDDEN;
    return raw !== '0';
  } catch {
    return DEFAULT_HIDDEN;
  }
}

export function saveBalanceHidden(hidden) {
  const s = store();
  if (!s) return;
  try { s.setItem(KEY, hidden ? '1' : '0'); } catch {  }
}

export function maskMoney(text) {
  const s = String(text ?? '').trim();
  if (!s) return s;
  return '*'.repeat(Math.min(Math.max(s.length, 3), 12));
}
