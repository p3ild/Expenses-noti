export const APPS = {
  techcombank: { label: 'Techcombank', aliases: ['techcombank', 'tcb', 'techcom bank'] },
  mb: { label: 'MB Bank', aliases: ['mb', 'mb bank', 'mbbank', 'mb-bank'] },
  bidv: { label: 'BIDV', aliases: ['bidv', 'bidv smart banking', 'smartbanking'] },

  sacombank: {
    label: 'Sacombank',
    aliases: ['sacombank', 'sacom bank', 'sacom', 'sol', 'sol vn', 'solvn',
      'sacombank pay', 'sacombankpay', 'sacom pay'],
  },

  lpbank: { label: 'LPBank Plus', aliases: ['lpbank', 'lpbank plus', 'lp bank', 'lpbankplus'] },
  vib: { label: 'VIB', aliases: ['vib', 'vib max', 'myvib', 'max'] },
  eximbank: { label: 'Eximbank', aliases: ['eximbank', 'eximbank edigi', 'edigi'] },
  uob: { label: 'UOB', aliases: ['uob', 'uob tmrw', 'uob tmrw vn'] },
};

export function appKeyOf(app) {
  const raw = String(app ?? '').trim().toLowerCase();
  if (!raw) return '';
  for (const [key, spec] of Object.entries(APPS)) {
    if (key === raw || spec.aliases.includes(raw)) return key;
  }
  return '';
}

export function supportedApps() {
  return Object.entries(APPS).map(([key, spec]) => ({ key, label: spec.label, aliases: [...spec.aliases] }));
}

