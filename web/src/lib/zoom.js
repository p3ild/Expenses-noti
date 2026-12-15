const KEY = 'credit-ui-zoom';

export const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5];
export const ZOOM_MIN = ZOOM_STEPS[0];
export const ZOOM_MAX = ZOOM_STEPS[ZOOM_STEPS.length - 1];

function snap(value) {
  if (value == null || value === '') return 1;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return ZOOM_STEPS.reduce((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best), 1);
}

export function readZoom() {
  try {
    return snap(localStorage.getItem(KEY));
  } catch {
    return 1;
  }
}

export function applyZoom(scale = readZoom()) {
  const s = snap(scale);
  const root = document.documentElement;
  root.style.zoom = s === 1 ? '' : String(s);
  root.style.setProperty('--ui-z', String(s));

  root.style.setProperty('--ui-inv', String(1 / s));
  return s;
}

export function saveZoom(scale) {
  const s = applyZoom(scale);
  try {
    if (s === 1) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(s));
  } catch {  }
  return s;
}

export function stepZoom(current, dir) {
  const i = ZOOM_STEPS.indexOf(snap(current)) + (dir < 0 ? -1 : 1);
  return ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, i))];
}
