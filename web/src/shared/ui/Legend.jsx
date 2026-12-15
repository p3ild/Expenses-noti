import { Fragment, useId, useState } from 'react';
import { Icon } from './Icon.jsx';

const TOGGLE = 'cf-ov-legend-toggle flex items-center gap-1.5 w-auto m-0 p-0'
  + ' bg-transparent border-0 cursor-pointer text-skin-faint hover:text-skin-accent'
  + ' text-xs font-medium text-left select-none';
const CHEV = 'text-[11px] leading-none transition-transform duration-150 motion-reduce:transition-none';

export function Legend({ parts = [], loading = false, collapsible = false }) {
  const autoId = useId().replace(/[^\w-]/g, '');
  const bodyId = `legend-${autoId}`;
  const [open, setOpen] = useState(false);

  const body = parts.map((part, i) => (

    <Fragment key={i}>
      {i > 0 && <br />}
      {part}
    </Fragment>
  ));

  if (!collapsible || loading) {
    return <p className={loading ? 'cf-ov-legend loading' : 'cf-ov-legend'}>{body}</p>;
  }

  if (!parts.length) return null;

  return (
    <>
      <button
        type="button"
        className={TOGGLE}
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="circle-question" />
        {open ? 'Ẩn chú thích' : 'Chú thích'}
        <span className={`${CHEV} ${open ? 'rotate-180' : ''}`.trim()}>
          <Icon name="chevron-down" />
        </span>
      </button>
      <p id={bodyId} className="cf-ov-legend" hidden={!open}>{body}</p>
    </>
  );
}
