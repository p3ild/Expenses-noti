import { fuzzyMatchAll } from '../../../scripts/core-engine/string-util.mjs';

export const SUGGEST_LIMIT = 5;

export const PICK_SEP = ' · ';

export const CHOICE_ALL = { value: '', label: 'Tất cả' };

export function pickValues(value) {
  return String(value ?? '').split(PICK_SEP).map((s) => s.trim()).filter(Boolean);
}

export function pickedOf(value, multi) {
  return multi ? new Set(pickValues(value)) : new Set([String(value ?? '')]);
}

export function ranked(values, text, expand = false) {
  const list = pickValues(text);
  return !expand && list.length === 1 ? fuzzyMatchAll(list[0], values) : [];
}
