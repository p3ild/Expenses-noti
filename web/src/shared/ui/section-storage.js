const PREFIX = 'credit-section:';

const routeOf = () => {
  try {
    return globalThis.location?.pathname || '';
  } catch {
    return '';
  }
};

const keyOf = (id) => `${PREFIX}${routeOf()}:${id}`;

export function readSectionOpen(id) {
  if (!id) return null;
  try {
    const raw = localStorage.getItem(keyOf(id));
    if (raw === '1') return true;
    if (raw === '0') return false;
    return null;
  } catch {
    return null;
  }
}

export function saveSectionOpen(id, open) {
  if (!id) return;
  try {
    localStorage.setItem(keyOf(id), open ? '1' : '0');
  } catch {  }
}
