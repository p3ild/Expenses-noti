import { useEffect, useState } from 'react';

const PREFIX = 'credit-cols:';
const GROUP_PREFIX = 'credit-shut:';

const keyOf = (storageKey) => `${PREFIX}${storageKey}`;
const groupKeyOf = (storageKey) => `${GROUP_PREFIX}${storageKey}`;

export function readColsOff(storageKey) {
  if (!storageKey) return new Set();
  try {
    const raw = localStorage.getItem(keyOf(storageKey));
    if (!raw) return new Set();
    const list = JSON.parse(raw);
    return new Set(Array.isArray(list) ? list.filter((k) => typeof k === 'string') : []);
  } catch {
    return new Set();
  }
}

export function saveColsOff(storageKey, off) {
  if (!storageKey) return;
  try {
    const list = [...off];
    if (!list.length) localStorage.removeItem(keyOf(storageKey));
    else localStorage.setItem(keyOf(storageKey), JSON.stringify(list));
  } catch {  }
}

export function clearColsOff(storageKey) {
  if (!storageKey) return;
  try { localStorage.removeItem(keyOf(storageKey)); } catch {  }
}

export function readGroupShut(storageKey) {
  if (!storageKey) return null;
  try {
    const raw = localStorage.getItem(groupKeyOf(storageKey));
    if (!raw) return null;
    const list = JSON.parse(raw);
    return new Set(Array.isArray(list) ? list.filter((k) => typeof k === 'string') : []);
  } catch {
    return null;
  }
}

export function saveGroupShut(storageKey, shut) {
  if (!storageKey) return;
  try {
    localStorage.setItem(groupKeyOf(storageKey), JSON.stringify([...shut]));
  } catch {  }
}

export function useColsOff(storageKey) {
  const [off, setOff] = useState(() => readColsOff(storageKey));
  useEffect(() => { saveColsOff(storageKey, off); }, [off, storageKey]);
  return [off, setOff];
}
