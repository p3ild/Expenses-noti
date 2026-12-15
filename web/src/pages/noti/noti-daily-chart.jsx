import { useMemo, useState } from 'react';

import { money } from '../../shared/format.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { InfoTip } from '../../shared/ui/InfoTip.jsx';

const CHART_COLOR = 'var(--skin-accent)';
const PAD = { top: 16, right: 12, bottom: 28, left: 54 };
const MIN_SLOT = 22;

const numberFormat = new Intl.NumberFormat('vi-VN');
const compactFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

function compactValue(value, measure) {
  if (measure === 'count') return numberFormat.format(value);

  const abs = Math.abs(value);

  if (abs >= 1_000_000_000) return `${compactFormat.format(value / 1_000_000_000)} tỷ`;
  if (abs >= 1_000_000) return `${compactFormat.format(value / 1_000_000)} tr`;
  if (abs >= 1_000) return `${compactFormat.format(value / 1_000)} k`;
  return numberFormat.format(value);
}

const fullValue = (value, measure) =>
  measure === 'count' ? `${numberFormat.format(value)} GD` : money(value);

const shortDate = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
const fullDate = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;

const CONTROL =
  'm-0 w-auto rounded-skin border-0 bg-transparent px-1.5 py-1 font-normal text-skin-muted hover:bg-skin-fill-hover hover:text-skin-ink';

export function NotiDailyChart({
  days = [],
  measure = 'amount',
  selectedDate = '',
  onDateSelect,
  onClearDate,
  height = 150,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [hoveredDate, setHoveredDate] = useState('');

  const summary = useMemo(() => {
    const total = days.reduce((sum, day) => sum + day.value, 0);
    const activeDays = days.filter((day) => day.count > 0).length;
    const average = days.length ? total / days.length : 0;
    const peak = days.reduce(
      (best, day) => (!best || Math.abs(day.value) > Math.abs(best.value) ? day : best),
      null
    );

    return { total, activeDays, average, peak };
  }, [days]);

  const width = Math.max(560, days.length * MIN_SLOT + PAD.left + PAD.right);
  const chartWidth = width - PAD.left - PAD.right;
  const chartHeight = Math.max(40, height - PAD.top - PAD.bottom);
  const maxValue = Math.max(1, ...days.map((day) => day.value));
  const slotWidth = chartWidth / Math.max(days.length, 1);
  const barWidth = Math.max(2, Math.min(slotWidth * 0.68, 30));
  const labelStep = Math.max(1, Math.ceil(days.length / 12));
  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue * index) / 4);

  const getY = (value) => PAD.top + ((maxValue - value) / maxValue) * chartHeight;
  const getX = (index) => PAD.left + index * slotWidth + slotWidth / 2;

  const zeroY = getY(0);
  const activeDate = hoveredDate || selectedDate;
  const activeItem = days.find((day) => day.date === activeDate);
  const activeIndex = days.findIndex((day) => day.date === activeDate);
  const tooltipLeft = activeIndex >= 0 ? Math.max(15, Math.min(85, (getX(activeIndex) / width) * 100)) : 50;
  const rangeLabel = days.length
    ? `${shortDate(days[0].date)} – ${shortDate(days[days.length - 1].date)}`
    : '';

  const pickDate = (date) => onDateSelect?.(selectedDate === date ? '' : date);

  return (
    <section className="min-w-0 rounded-skin border border-skin-line bg-skin-bg">
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-skin bg-skin-accent-bg text-skin-accent">
            <Icon name="chart-simple" />
          </span>
          <div className="flex min-w-0 items-center gap-1.5">
            <h4 className="m-0 truncate text-[12px] font-semibold text-skin-ink">Giao dịch theo ngày</h4>
            <InfoTip
              text={measure === 'amount' ? 'Tổng tiền theo ngày' : 'Số GD theo ngày'}
              label="Giải thích Giao dịch theo ngày"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] text-skin-muted">
          <span className="hidden sm:inline">{rangeLabel}</span>
          <button
            type="button"
            aria-label={collapsed ? 'Mở biểu đồ' : 'Thu gọn biểu đồ'}
            aria-expanded={!collapsed}
            className={CONTROL}
            onClick={() => setCollapsed((value) => !value)}
          >
            <Icon name={collapsed ? 'expand' : 'compress'} />
          </button>
        </div>
      </div>

      {!collapsed ? (
        <>
          <div className="grid grid-cols-3 gap-2 px-3 pb-2">
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Trung bình/ngày</p>
              <p
                title={fullValue(summary.average, measure)}
                className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-ink"
              >
                {compactValue(summary.average, measure)}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Ngày có GD</p>
              <p className="m-0 mt-0.5 text-[12.5px] font-semibold tabular-nums text-skin-ink">
                {summary.activeDays}/{days.length}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Cao nhất</p>
              <p className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-accent">
                {summary.peak ? compactValue(summary.peak.value, measure) : '—'}
              </p>
              {summary.peak && summary.peak.value ? (
                <p className="m-0 text-[10px] text-skin-faint">{shortDate(summary.peak.date)}</p>
              ) : null}
            </div>
          </div>

          {selectedDate ? (
            <div className="px-3 pb-2">
              <span className="inline-flex items-center gap-1 rounded-skin bg-skin-accent-bg px-2 py-1 text-[11px] text-skin-accent">
                <Icon name="calendar-day" />
                Đang lọc: {fullDate(selectedDate)}
                <button
                  type="button"
                  aria-label="Bỏ lọc ngày"
                  className="m-0 w-auto rounded-skin border-0 bg-transparent p-0.5 text-skin-accent hover:bg-skin-fill-hover"
                  onClick={() => onClearDate?.()}
                >
                  <Icon name="xmark" />
                </button>
              </span>
            </div>
          ) : null}

          {days.length ? (
            <div className="overflow-x-auto px-2">
              <div className="relative" style={{ minWidth: width }}>
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  width="100%"
                  height={height}
                  role="img"
                  aria-label="Giao dịch theo ngày"
                  className="block overflow-visible text-skin-muted"
                  onMouseLeave={() => setHoveredDate('')}
                >
                  {ticks.map((tick) => {
                    const y = getY(tick);

                    return (
                      <g key={tick}>
                        <line
                          x1={PAD.left}
                          x2={width - PAD.right}
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          strokeOpacity={0.08}
                          strokeDasharray="3 4"
                        />
                        <text
                          x={PAD.left - 8}
                          y={y + 3}
                          textAnchor="end"
                          fontSize={10}
                          fill="currentColor"
                          opacity={0.45}
                        >
                          {compactValue(tick, measure)}
                        </text>
                      </g>
                    );
                  })}

                  <line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={zeroY}
                    y2={zeroY}
                    stroke="currentColor"
                    strokeOpacity={0.15}
                  />

                  {days.map((day, index) => {
                    const x = getX(index);
                    const valueY = getY(day.value);
                    const barHeight = Math.abs(zeroY - valueY);
                    const barY = Math.min(zeroY, valueY);
                    const selected = selectedDate === day.date;
                    const hovered = hoveredDate === day.date;
                    const dimmed = selectedDate && !selected && !hovered;
                    const ratio = Math.abs(day.value) / maxValue;
                    const opacity = dimmed ? 0.18 : selected || hovered ? 1 : 0.35 + ratio * 0.65;

                    return (
                      <g
                        key={day.date}
                        role={onDateSelect ? 'button' : undefined}
                        tabIndex={onDateSelect ? 0 : undefined}
                        aria-pressed={onDateSelect ? selected : undefined}
                        aria-label={`${fullDate(day.date)}: ${fullValue(day.value, measure)}`}
                        onMouseEnter={() => setHoveredDate(day.date)}
                        onFocus={() => setHoveredDate(day.date)}
                        onBlur={() => setHoveredDate('')}
                        onClick={() => pickDate(day.date)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            pickDate(day.date);
                          }
                        }}
                        className={onDateSelect ? 'cursor-pointer outline-none' : undefined}
                      >
                        <rect
                          x={x - slotWidth / 2}
                          y={PAD.top}
                          width={slotWidth}
                          height={chartHeight}
                          fill="transparent"
                        />

                        {selected || hovered ? (
                          <rect
                            x={x - slotWidth / 2 + 1}
                            y={PAD.top}
                            width={Math.max(slotWidth - 2, 1)}
                            height={chartHeight}
                            rx={4}
                            fill={CHART_COLOR}
                            opacity={0.07}
                          />
                        ) : null}

                        <rect
                          x={x - barWidth / 2}
                          y={day.value === 0 ? zeroY - 1 : barY}
                          width={barWidth}
                          height={Math.max(barHeight, 1)}
                          rx={Math.min(3, barHeight / 2)}
                          fill={CHART_COLOR}
                          opacity={day.value === 0 ? 0.1 : opacity}
                        />

                        {index % labelStep === 0 || index === days.length - 1 || selected ? (
                          <text
                            x={x}
                            y={height - 9}
                            fontSize={10}
                            textAnchor="middle"
                            fill={selected ? CHART_COLOR : 'currentColor'}
                            opacity={selected ? 1 : 0.55}
                            fontWeight={selected ? 600 : 400}
                          >
                            {shortDate(day.date)}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </svg>

                {activeItem ? (
                  <div
                    role="status"
                    className="pointer-events-none absolute top-0 z-20 min-w-[150px] -translate-x-1/2 rounded-skin border border-skin-line bg-skin-bg p-2.5 text-[11px] text-skin-ink shadow-skin"
                    style={{ left: `${tooltipLeft}%` }}
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold">
                      <Icon name="calendar-day" />
                      {fullDate(activeItem.date)}
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-skin-muted">{measure === 'amount' ? 'Giá trị' : 'Số GD'}</span>
                      <span className="font-semibold tabular-nums">
                        {fullValue(activeItem.value, measure)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-4">
                      <span className="text-skin-muted">Số GD ngày</span>
                      <span className="font-semibold tabular-nums">
                        {numberFormat.format(activeItem.count)}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 py-6 text-skin-faint">
              <Icon name="chart-simple" />
              <span className="text-[11px]">Không có khoảng ngày hợp lệ</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[10px] text-skin-faint">
            <span>
              {days.length} ngày ·{' '}
              {measure === 'amount' ? 'k = nghìn · tr = triệu · tỷ = tỷ' : 'Đơn vị: giao dịch'}
            </span>
            {onDateSelect ? <span>Bấm cột để lọc bảng bên dưới</span> : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
