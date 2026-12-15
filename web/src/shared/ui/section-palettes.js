export const PALETTES = [
  {
    key: 'la',
    label: 'Lá',
    note: 'mặc định · /cc/repaid',
    ink: '#05611b',
    soft: '#067d22',
    tint: '#edf9f1',
    line: '#cfe7d7',
  },
  {
    key: 'bien',
    label: 'Biển',
    note: '/cc/gd',
    ink: '#0a4a9c',
    soft: '#0969da',
    tint: '#eef5ff',
    line: '#cfdffb',
  },
  {
    key: 'hon',
    label: 'Hổ phách',
    note: '/cc/cashback',
    ink: '#744c00',
    soft: '#9a6700',
    tint: '#fdf7ea',
    line: '#efdfb6',
  },
  {
    key: 'tim',
    label: 'Tím',
    note: '/cc/cashflow',
    ink: '#5f33b3',
    soft: '#8250df',
    tint: '#f6f1ff',
    line: '#e2d5fa',
  },
  {
    key: 'muc',
    label: 'Mực',
    note: 'trung tính',
    ink: '#334155',
    soft: '#475569',
    tint: '#f4f6f9',
    line: '#dfe5ec',
  },
  {
    key: 'dao',
    label: 'Đào',
    note: 'khối cần chú ý',
    ink: '#9c0c22',
    soft: '#cf222e',
    tint: '#fff1f2',
    line: '#f9d2d6',
  },
];

const ALIAS = { gd: 'bien', repaid: 'la', cashback: 'hon', cashflow: 'tim', none: 'muc' };

const BY_KEY = Object.fromEntries(PALETTES.map((p) => [p.key, p]));

const AUTO = {
  '--sec-ink': 'color-mix(in srgb, var(--page-ink, var(--skin-accent-strong)) 80%, var(--skin-ink))',
  '--sec-soft': 'var(--page-ink, var(--skin-accent))',
  '--sec-tint': 'color-mix(in srgb, var(--page-ink, var(--skin-accent)) 7%, var(--skin-bg))',
  '--sec-line': 'color-mix(in srgb, var(--page-ink, var(--skin-accent)) 24%, var(--skin-bg))',
};

export const paletteOf = (tone) => BY_KEY[ALIAS[tone]] || BY_KEY[tone] || BY_KEY.la;

export const skinOf = (tone) => {
  if (tone === 'auto') return AUTO;
  const p = paletteOf(tone);
  return { '--sec-ink': p.ink, '--sec-soft': p.soft, '--sec-tint': p.tint, '--sec-line': p.line };
};
