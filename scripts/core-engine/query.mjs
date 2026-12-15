export function fmt_vnd(n) {
  const neg = n < 0 ? '-' : '';
  let s = String(Math.abs(n));
  const parts = [];
  while (s.length > 3) {
    parts.push(s.slice(-3));
    s = s.slice(0, -3);
  }
  parts.push(s);
  return neg + parts.reverse().join('.');
}
