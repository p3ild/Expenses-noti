import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Popup, PopupResult } from './ui/Popup.jsx';
import { POP, POP_LOCK, POP_WIDE } from './ui/classes.js';

const SHELL = new WeakMap();

export function setPopupHero(dialog, spec = {}) {
  const shell = SHELL.get(dialog);
  if (!shell) return;
  Object.assign(shell.view, {
    eyebrowIcon: spec.eyebrowIcon ?? '',
    eyebrow: spec.eyebrow ?? '',
    hero: spec.hero ?? '',
  });
  shell.paint();
}

const RESULT_MS = 1500;

export function openPopup({ eyebrowIcon, eyebrow, hero, body, actions = [], onMount, run, wide = false, lock = false }) {
  const dialog = document.createElement('dialog');

  dialog.className = [wide ? POP_WIDE : POP, lock ? POP_LOCK : ''].filter(Boolean).join(' ');

  const view = { eyebrowIcon, eyebrow, hero, body, actions, busy: null };
  const root = createRoot(dialog);

  const paint = () => flushSync(() => root.render(createElement(Popup, view)));
  paint();
  SHELL.set(dialog, { view, paint });

  const api = {
    setHero: (spec) => setPopupHero(dialog, spec),
    setBody: (v) => { view.body = v; paint(); },
    setActions: (lines) => { view.actions = lines; paint(); },
    setBusy: (v) => { view.busy = v; paint(); },
  };

  return new Promise((resolve) => {
    let value = null;
    let settled = false;

    async function settle(chosen) {
      settled = true;

      view.busy = { value: chosen };
      paint();

      let result = null;
      try {
        result = await run(chosen, dialog);
      } catch (error) {
        result = { ok: false, message: error.message };
      }
      if (result && result.replace) {
        if (dialog.open) dialog.close();
        openPopup(result.replace);
        return;
      }
      if (!dialog.open) return;
      if (!result) { dialog.close(); return; }

      const done = result.ok !== false;
      if (done) value = chosen;

      Object.assign(view, {
        hero: createElement(PopupResult, { message: result.message, ok: done }),

        body: null,
        actions: done ? [] : [{ label: 'Đóng', value: 'cancel' }],
        busy: null,
      });
      paint();
      if (done) setTimeout(() => { if (dialog.open) dialog.close(); }, RESULT_MS);
    }

    dialog.addEventListener('click', (event) => {

      if (event.target.closest('.pop-foot a[href]')) return;
      const btn = event.target.closest('.pop-foot [data-value]');
      if (btn) {

        if (btn.hasAttribute('data-keep-open')) return;
        if (run && !settled) { settle(btn.dataset.value); return; }
        value = btn.dataset.value;
        dialog.close();
        return;
      }

      if (event.target.closest('[data-close]') || event.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', () => {
      SHELL.delete(dialog);
      root.unmount();
      dialog.remove();
      resolve(value);
    });

    if (onMount) onMount(dialog, api);
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}
