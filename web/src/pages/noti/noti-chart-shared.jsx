import { Icon } from '../../shared/ui/Icon.jsx';
import { InfoTip } from '../../shared/ui/InfoTip.jsx';

const CONTROL =
  'm-0 w-auto rounded-skin border-0 bg-transparent px-1.5 py-1 font-normal text-skin-muted hover:bg-skin-fill-hover hover:text-skin-ink disabled:cursor-not-allowed disabled:opacity-40';

export function SharedChartHeader({ icon, title, sub, meta, collapsed, onToggle, children }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-skin bg-skin-accent-bg text-skin-accent">
          <Icon name={icon} />
        </span>
        <div className="flex min-w-0 items-center gap-1.5">
          <h4 className="m-0 truncate text-[12px] font-semibold text-skin-ink">{title}</h4>
          <InfoTip text={sub} label={`Giải thích ${title}`} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] text-skin-muted">
        {meta ? <span className="hidden sm:inline">{meta}</span> : null}
        {children}
        {onToggle ? (
          <button
            type="button"
            aria-label={collapsed ? 'Mở biểu đồ' : 'Thu gọn biểu đồ'}
            aria-expanded={!collapsed}
            className={CONTROL}
            onClick={onToggle}
          >
            <Icon name={collapsed ? 'expand' : 'compress'} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function SharedChartTooltip({ left = '50%', top = 0, bottom, className = '', children }) {
  return (
    <div
      role="status"
      className={`pointer-events-none absolute z-20 min-w-[150px] -translate-x-1/2 rounded-skin border border-skin-line bg-skin-bg p-2.5 text-[11px] text-skin-ink shadow-skin ${className}`}
      style={{ left, top: bottom === undefined ? top : undefined, bottom }}
    >
      {children}
    </div>
  );
}

export function SharedChartTooltipRow({ label, value, accent }) {
  return (
    <div className="mt-0.5 flex items-center justify-between gap-4">
      <span className="text-skin-muted">{label}</span>
      <span className={`font-semibold tabular-nums ${accent ? 'text-skin-accent' : ''}`}>{value}</span>
    </div>
  );
}

function Swatch({ shape, color }) {
  if (shape === 'line') {
    return (
      <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
        <line x1="1" x2="13" y1="4" y2="4" stroke={color} strokeWidth="2" />
      </svg>
    );
  }

  if (shape === 'dashed') {
    return (
      <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
        <line x1="1" x2="13" y1="4" y2="4" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
    );
  }

  return <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} />;
}

export function SharedChartLegend({ items = [] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-skin-muted">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <Swatch shape={item.shape} color={item.color} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function SharedChartEmptyState({ text, icon = 'chart-simple' }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-8 text-skin-faint">
      <Icon name={icon} />
      <span className="text-[11px]">{text}</span>
    </div>
  );
}

export function SharedChartChip({ icon, label, onClear, clearLabel }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-skin bg-skin-accent-bg px-2 py-1 text-[11px] text-skin-accent">
      <Icon name={icon} />
      {label}
      <button
        type="button"
        aria-label={clearLabel}
        className="m-0 w-auto rounded-skin border-0 bg-transparent p-0.5 text-skin-accent hover:bg-skin-fill-hover"
        onClick={() => onClear?.()}
      >
        <Icon name="xmark" />
      </button>
    </span>
  );
}
