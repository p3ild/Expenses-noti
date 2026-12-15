import { useState } from 'react';

const ROW_GUARD = 'button, a, input, select, label';

export function isRowPick(target) {
  return !(target && typeof target.closest === 'function' && target.closest(ROW_GUARD));
}

export function toggleOpen(open, id) {
  const next = new Set(open);
  if (next.has(id)) next.delete(id); else next.add(id);
  return next;
}

export function useRowToggle() {
  const [open, setOpen] = useState(() => new Set());
  const onRowClick = (event) => {
    if (!isRowPick(event.target)) return;
    const id = event.currentTarget.getAttribute('data-detail');
    if (!id) return;
    setOpen((cur) => toggleOpen(cur, id));
  };
  return { isOpen: (id) => open.has(id), onRowClick };
}
