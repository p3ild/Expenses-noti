import { useLayoutEffect } from 'react';
import { CFG, PAGES } from '../../lib/config.js';
import { currentPage, homePathOf, toneOf } from '../nav.js';

export function PageNav({ className = '' }) {

  const here = window.location.pathname + window.location.search;
  const homePath = homePathOf(CFG.basePath);
  const home = PAGES.find((p) => p.path === homePath);
  const others = PAGES.filter((p) => p !== home);
  const kidsOf = (p) => others.filter((k) => k.parent === p.path);

  const items = others.filter((p) => !kidsOf(p).length);
  const current = currentPage(others, here);
  const kids = current ? kidsOf(current) : [];
  const now = kids.length ? kids[0] : current;

  useLayoutEffect(() => {
    const tone = toneOf(PAGES, here);
    if (tone) document.body.classList.add(`tone-${tone}`);
    return () => { if (tone) document.body.classList.remove(`tone-${tone}`); };
  }, []);

  if (items.length < 2) return null;

  return (
    <nav className={['page-nav', className].filter(Boolean).join(' ')}>
      {}
      <span className="page-pick-group">
        <label className="page-pick" title="Sang page khác">
          {}
          <select
            id="page-nav-select"
            aria-label="Chọn page"
            defaultValue={now ? now.path : ''}
            onChange={(event) => { window.location.href = event.target.value; }}
          >
            {}
            {now ? null : <option value="" disabled>Trang khác…</option>}
            {items.map((p) => (
              <option key={p.path} value={p.path}>{p.label}</option>
            ))}
          </select>
        </label>
      </span>
    </nav>
  );
}
