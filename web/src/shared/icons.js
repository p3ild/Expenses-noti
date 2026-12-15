export const COLORS = {
  ok: '#1a7f37',
  warn: '#9a6700',
  bad: '#cf222e',
  money: '#1a7f37',
  date: '#0969da',
  card: '#8250df',
  who: '#bc4c00',
  auto: '#9a6700',
  neutral: '#6e7781',
};

export const COLOR_OF_ICON = {

  'circle-check': COLORS.ok,
  'champagne-glasses': COLORS.ok,
  'arrow-turn-down': COLORS.ok,
  'triangle-exclamation': COLORS.warn,
  ban: COLORS.bad,
  'circle-exclamation': COLORS.bad,

  'money-bill-wave': COLORS.money,
  'money-bill-1': COLORS.money,
  'money-bill-transfer': COLORS.money,
  coins: COLORS.money,
  receipt: COLORS.money,
  percent: COLORS.money,
  'hand-holding-dollar': COLORS.money,
  calculator: COLORS.money,
  bullseye: COLORS.money,
  briefcase: COLORS.money,

  'calendar-day': COLORS.date,
  'calendar-days': COLORS.date,
  'calendar-check': COLORS.date,

  'check-double': COLORS.date,
  clock: COLORS.date,
  'clock-rotate-left': COLORS.date,
  'hourglass-half': COLORS.date,

  'credit-card': COLORS.card,
  tags: COLORS.card,
  shapes: COLORS.card,
  'file-invoice': COLORS.card,
  'file-pen': COLORS.card,
  'clipboard-check': COLORS.card,
  'scale-balanced': COLORS.card,

  book: COLORS.card,
  'chart-simple': COLORS.card,

  'layer-group': COLORS.card,

  user: COLORS.who,
  'bag-shopping': COLORS.who,
  signature: COLORS.who,

  gear: COLORS.auto,
  sparkles: COLORS.auto,
  'rotate-left': COLORS.auto,
  'arrows-rotate': COLORS.auto,
  repeat: COLORS.auto,
  hashtag: COLORS.neutral,

  'pen-to-square': COLORS.neutral,

  'note-sticky': COLORS.neutral,

  bolt: COLORS.warn,
};

export const FA_OF_EMOJI = {
  '📅': 'calendar-day',
  '🗓': 'calendar-days',
  '🕒': 'clock',
  '💰': 'money-bill-wave',
  '💵': 'money-bill-1',
  '💴': 'coins',
  '💸': 'hand-holding-dollar',
  '💳': 'credit-card',
  '🧾': 'file-invoice',
  '✅': 'circle-check',
  '☑': 'square-check',
  '⚠': 'triangle-exclamation',
  '⛔': 'ban',
  '✕': 'xmark',
  '✚': 'plus',
  '🔄': 'arrows-rotate',
  '🔁': 'repeat',
  '📝': 'pen-to-square',
  '✏': 'pen',
  '✍': 'signature',
  '👁': 'eye',
  '🔍': 'magnifying-glass',
  '🔎': 'magnifying-glass',
  '⚙': 'gear',
  '⚡': 'bolt',
  '🧮': 'calculator',
  '🎉': 'champagne-glasses',
  '🎯': 'bullseye',
  '💼': 'briefcase',
  '🔢': 'hashtag',
  '↳': 'arrow-turn-down',
  '📊': 'chart-simple',
  '🧭': 'compass',
  '🗑': 'trash',
  '🏷': 'tags',
  '💡': 'lightbulb',
  '↓': 'arrow-down',
  '↑': 'arrow-up',
  '↔': 'arrows-left-right',
  '🔀': 'shuffle',
  '📄': 'file-lines',
  '📌': 'thumbtack',
  '👤': 'user',
  '📒': 'book',
  '🗂': 'folder-open',
  '🔔': 'bell',
  '🏠': 'house',
  '🔑': 'key',
  '➕': 'plus',
  '🆕': 'sparkles',
  'ℹ': 'circle-info',
  '⌨': 'keyboard',
};

const LEAD_EMOJI = new RegExp(`^(?:${Object.keys(FA_OF_EMOJI).join('|')})\\uFE0F?`, 'u');
const nameOf = (m) => FA_OF_EMOJI[m] || FA_OF_EMOJI[m.replace(/️/g, '')];

export function labelParts(text) {
  const s = String(text ?? '');
  const lead = LEAD_EMOJI.exec(s);
  const name = lead && nameOf(lead[0]);
  if (!name) return { text: s };
  return { icon: name, text: s.replace(LEAD_EMOJI, '').trim() };
}
