import crypto from 'node:crypto';

export function generate_id() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const rnd = crypto.randomBytes(11);
  let s = '';
  for (let i = 0; i < 11; i++) s += alphabet[rnd[i] % alphabet.length];
  return s;
}
