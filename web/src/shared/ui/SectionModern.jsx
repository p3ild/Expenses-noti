import { useId, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { readSectionOpen, saveSectionOpen } from './section-storage.js';
import { skinOf } from './section-palettes.js';

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' };

const CARD = 'w-full overflow-hidden rounded-skin border border-skin-line bg-skin-bg';
const GAP = 'mt-4 sm:mt-5';
const HEAD = (collapsible) =>
  'flex items-center gap-1.5 pr-1.5 transition-colors' +
  ' motion-reduce:transition-none' +
  (collapsible ? ' group hover:bg-skin-fill' : '');

const TITLE_ROW = 'm-0 min-w-0 flex-1 text-[15px] font-semibold leading-snug tracking-[-0.01em]';

const TITLE_BTN =
  'm-0 flex w-full min-w-0 cursor-pointer select-none items-center gap-2.5' +
  ' border-0 bg-transparent px-3 py-1 text-left sm:px-3.5' +
  ' focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-skin-accent';

const TITLE_STATIC = 'm-0 flex w-full min-w-0 items-center gap-2.5 px-3 py-1 text-left sm:px-3.5';

const BADGE =
  'grid h-7 w-7 flex-none place-items-center rounded-[8px] text-[14px] leading-none' +
  ' bg-[var(--sec-soft)] text-white' +
  ' [&_svg]:mr-0 [&_svg]:block [&_svg]:text-inherit!';

const DOT = 'inline-flex h-7 w-7 flex-none items-center justify-center';
const DOT_MARK =
  'h-1.5 w-1.5 rounded-full bg-[var(--skin-faint)] transition-colors duration-150' +
  ' group-hover:bg-[var(--sec-soft)] motion-reduce:transition-none';

const TITLE_TEXT = (open) =>
  `min-w-0 line-clamp-2 ${open ? 'text-skin-ink' : 'text-skin-muted'} group-hover:text-[var(--sec-ink)]`;

const SIDE = 'flex flex-none items-center gap-0.5';

const CTRL =
  'm-0 inline-flex h-7 w-7 flex-none cursor-pointer items-center justify-center rounded-[8px]' +
  ' border-0 bg-transparent p-0 text-skin-muted' +
  ' transition-colors duration-150 hover:text-skin-ink' +
  ' focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-skin-accent' +
  ' [&_svg]:mr-0 [&_svg]:block [&_svg]:text-[13px]';

const CHEVRON =
  'm-0 inline-flex h-7 w-7 flex-none cursor-pointer items-center justify-center rounded-[8px]' +
  ' border-0 bg-transparent p-0' +
  ' transition-[transform,color] duration-200 motion-reduce:transition-none' +
  ' focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-skin-accent' +
  ' [&_svg]:mr-0 [&_svg]:block [&_svg]:text-[14px]';

const BODY = 'border-t px-4 pb-4 pt-3.5';

export function Section({
  id = undefined,
  icon = null,
  title,
  level = 2,
  tone = 'auto',

  collapsible = true,
  defaultExpanded = true,
  actions = null,
  hint = null,
  className = '',
  bodyClassName = '',

  first = false,
  hidden = false,
  open = undefined,
  children,
}) {
  const autoId = useId();
  const fromProp = open !== undefined;
  const remember = !fromProp && Boolean(id);
  const [expandedState, setExpandedState] = useState(() => {
    if (remember) {
      const saved = readSectionOpen(id);
      if (saved !== null) return saved;
    }
    return fromProp ? Boolean(open) : defaultExpanded;
  });
  const prevOpen = useRef(open);
  if (prevOpen.current !== open) {
    prevOpen.current = open;
    if (fromProp && Boolean(open) !== expandedState) setExpandedState(Boolean(open));
  }
  const expanded = expandedState;

  const base = id || 'section';
  const bodyId = `${base}-${autoId.replace(/[^\w-]/g, '')}-body`;
  const hintId = `${base}-${autoId.replace(/[^\w-]/g, '')}-hint`;
  const [hintOpen, setHintOpen] = useState(false);

  const toggle = () => {
    if (!collapsible) return;
    setExpandedState((v) => {
      const next = !v;
      if (remember) saveSectionOpen(id, next);
      return next;
    });
  };

  const skin = skinOf(tone);

  const Heading = HEADINGS[level] || 'h2';
  const hasHint = hint != null && String(hint).trim() !== '';
  const titleAttr = typeof title === 'string' || typeof title === 'number' ? { title } : {};

  const face = (
    <>
      {icon ? (
        <span className={BADGE}>
          <Icon name={icon} />
        </span>
      ) : (
        <span aria-hidden="true" className={DOT}>
          <span className={DOT_MARK} style={{ background: expanded ? 'var(--sec-soft)' : undefined }} />
        </span>
      )}
      <span className={TITLE_TEXT(expanded)} {...titleAttr}>
        {title}
      </span>
    </>
  );

  return (
    <div
      className={`${CARD} ${first ? '' : GAP} ${className}`.trim()}
      style={skin}
      hidden={hidden || undefined}
    >
      <div className={HEAD(collapsible)}>
        <Heading className={TITLE_ROW}>
          {collapsible ? (
            <button
              type="button"
              className={TITLE_BTN}
              aria-expanded={expanded}
              aria-controls={bodyId}
              onClick={toggle}
            >
              {face}
            </button>
          ) : (
            <div className={TITLE_STATIC}>{face}</div>
          )}
        </Heading>
        {actions ? <span className={SIDE}>{actions}</span> : null}
        {hasHint ? (
          <button
            type="button"
            className={CTRL}
            aria-label="Giải thích khối này"
            aria-expanded={hintOpen}
            aria-controls={hintId}
            title="Giải thích"
            onClick={() => setHintOpen((v) => !v)}
          >
            <Icon name="circle-question" />
          </button>
        ) : null}
        {collapsible ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={CHEVRON}
            style={{
              color: expanded ? 'var(--sec-soft)' : undefined,
              transform: expanded ? 'rotate(180deg)' : undefined,
            }}
            onClick={toggle}
          >
            <Icon name="chevron-down" />
          </button>
        ) : null}
      </div>
      {hasHint ? (
        <div
          id={hintId}
          className="mx-3 mb-2 rounded-[9px] px-3 py-2 text-[12.5px] leading-[1.5] text-skin-ink"
          style={{ background: 'var(--sec-tint)', border: '1px solid var(--sec-line)' }}
          hidden={!hintOpen}
        >
          {hint}
        </div>
      ) : null}
      <div
        id={bodyId}
        className={`${BODY} ${bodyClassName}`.trim()}
        style={{ borderColor: 'var(--sec-line)' }}
        hidden={!expanded}
      >
        {children}
      </div>
    </div>
  );
}

export function SectionList({ className = '', children }) {
  return <div className={className || undefined}>{children}</div>;
}
