import { useEffect, useMemo, useState } from 'react';

import { Icon } from '../../shared/ui/Icon.jsx';
import {
  SharedChartChip,
  SharedChartEmptyState,
  SharedChartHeader,
  SharedChartTooltip,
  SharedChartTooltipRow,
} from './noti-chart-shared.jsx';
import { compactValue, fullDate, fullValue, monthRange, shortDate } from './noti-chart-utils.js';
import { todayIso } from './noti-heatmap.js';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const HEAT_STEPS = [0.12, 0.28, 0.46, 0.64, 0.82];
const CONTROL =
  'm-0 w-auto rounded-skin border-0 bg-transparent px-1.5 py-1 font-normal text-skin-muted hover:bg-skin-fill-hover hover:text-skin-ink disabled:cursor-not-allowed disabled:opacity-40';

const heatColor = (ratio) => `rgba(var(--skin-cal-heat-rgb), ${0.12 + ratio * 0.74})`;

export function NotiCalendarSpendingHeatmap({
  data,
  measure = 'amount',
  selectedDate = '',
  today = todayIso(),
  onSelectDate,
  onClearDate,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [monthIndex, setMonthIndex] = useState(Number.MAX_SAFE_INTEGER);
  const [hoveredDate, setHoveredDate] = useState('');

  const months = useMemo(() => data?.months ?? [], [data]);
  const summary = data?.summary;
  const max = data?.max ?? 0;
  const activeIndex = months.length ? Math.min(monthIndex, months.length - 1) : 0;
  const month = months[activeIndex];
  const range = monthRange(data?.start, data?.end);
  const goTo = (index) => setMonthIndex(Math.max(0, Math.min(months.length - 1, index)));
  const pickDate = (date) => onSelectDate?.(selectedDate === date ? '' : date);
  const hoveredCell = month?.weeks.flat().find((cell) => cell?.date === hoveredDate);

  useEffect(() => {
    if (!selectedDate) return;
    const index = months.findIndex((item) => item.key === selectedDate.slice(0, 7));
    if (index >= 0) setMonthIndex(index);
  }, [selectedDate, months]);

  return (
    <section className="min-w-0 rounded-skin border border-skin-line bg-skin-bg">
      <SharedChartHeader
        icon="calendar-days"
        title="Lịch chi tiêu"
        sub={`Từng ngày · thứ 2 → chủ nhật · ${measure === 'amount' ? 'số tiền' : 'số GD'}`}
        meta={range}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      >
        {months.length ? (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Tháng trước"
              disabled={activeIndex === 0}
              className={CONTROL}
              onClick={() => goTo(activeIndex - 1)}
            >
              <Icon name="arrow-left" />
            </button>
            <select
              aria-label="Chọn tháng"
              value={month?.key ?? ''}
              className="m-0 w-auto rounded-skin border border-skin-line bg-skin-bg px-1.5 py-1 text-[10.5px] text-skin-ink"
              onChange={(event) => goTo(months.findIndex((item) => item.key === event.target.value))}
            >
              {months.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Tháng sau"
              disabled={activeIndex === months.length - 1}
              className={CONTROL}
              onClick={() => goTo(activeIndex + 1)}
            >
              <Icon name="arrow-right" />
            </button>
          </div>
        ) : null}
      </SharedChartHeader>

      {!collapsed ? (
        <>
          <div className="grid grid-cols-2 gap-2 px-3 pb-2 lg:grid-cols-5">
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Trung bình/ngày</p>
              <p
                title={fullValue(summary?.average ?? 0, measure)}
                className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-ink"
              >
                {compactValue(summary?.average ?? 0, measure)}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Cao nhất</p>
              <p
                title={summary?.highest ? fullValue(summary.highest.value, measure) : undefined}
                className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-accent"
              >
                {summary?.highest ? compactValue(summary.highest.value, measure) : '—'}
              </p>
              {summary?.highest ? (
                <p className="m-0 text-[10px] text-skin-faint">{shortDate(summary.highest.date)}</p>
              ) : null}
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Ngày có chi</p>
              <p className="m-0 mt-0.5 text-[12.5px] font-semibold tabular-nums text-skin-ink">
                {summary?.daysWith ?? 0}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Ngày không chi</p>
              <p className="m-0 mt-0.5 text-[12.5px] font-semibold tabular-nums text-skin-ink">
                {summary?.daysWithout ?? 0}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">T2–T6 / T7–CN</p>
              <p className="m-0 mt-0.5 truncate text-[12px] font-semibold tabular-nums text-skin-ink">
                {compactValue(summary?.weekday ?? 0, measure)} /{' '}
                {compactValue(summary?.weekend ?? 0, measure)}
              </p>
            </div>
          </div>

          {selectedDate ? (
            <div className="px-3 pb-2">
              <SharedChartChip
                icon="calendar-day"
                label={`Đang lọc: ${fullDate(selectedDate)}`}
                clearLabel="Bỏ lọc ngày"
                onClear={onClearDate}
              />
            </div>
          ) : null}

          {month ? (
            <div className="px-3 pb-1">
              <div className="mb-1 grid grid-cols-7 gap-1">
                {WEEKDAYS.map((label) => (
                  <span
                    key={label}
                    className="py-0.5 text-center text-[9.5px] font-semibold uppercase text-skin-faint"
                  >
                    {label}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {month.weeks.flat().map((cell) => {
                  if (cell.empty) {
                    return <span key={cell.key} className="min-h-[52px]" />;
                  }

                  const ratio = max ? cell.value / max : 0;
                  const selected = selectedDate === cell.date;
                  const isToday = today === cell.date;
                  const hovered = hoveredDate === cell.date;
                  const active = cell.inRange && cell.value > 0;

                  return (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={!cell.inRange}
                      aria-pressed={selected}
                      aria-label={`${isToday ? 'Hôm nay · ' : ''}${fullDate(cell.date)}: ${fullValue(cell.value, measure)}`}
                      className={`relative m-0 flex min-h-[52px] w-auto flex-col items-stretch rounded-skin border p-1 text-left font-normal transition ${
                        selected
                          ? 'border-skin-accent ring-2 ring-skin-accent'
                          : cell.inRange
                            ? 'border-skin-line hover:border-skin-accent'
                            : 'border-transparent opacity-25'
                      } ${active ? '' : 'bg-skin-fill'}`}
                      style={
                        active
                          ? { background: heatColor(ratio), color: ratio > 0.55 ? '#ffffff' : undefined }
                          : undefined
                      }
                      onMouseEnter={() => setHoveredDate(cell.date)}
                      onMouseLeave={() => setHoveredDate('')}
                      onFocus={() => setHoveredDate(cell.date)}
                      onBlur={() => setHoveredDate('')}
                      onClick={() => pickDate(cell.date)}
                    >
                      <span className="text-[10px] font-semibold">{cell.day}</span>
                      <span className="mt-auto truncate text-[9.5px] tabular-nums">
                        {cell.value ? compactValue(cell.value, measure) : '—'}
                      </span>
                      <span className="text-[9px] opacity-70">{cell.count ? `${cell.count} GD` : ''}</span>

                      {isToday ? (
                        <span
                          title="Hôm nay"
                          className="absolute right-0.5 top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-skin-bg text-[9px] leading-none text-skin-date shadow-skin"
                        >
                          <Icon name="calendar-check" />
                        </span>
                      ) : null}

                      {hovered ? (
                        <SharedChartTooltip left="50%" bottom="100%" className="mb-1 w-[200px]">
                          <div className="mb-1.5 flex items-center gap-1.5 font-semibold">
                            <Icon name="calendar-day" />
                            {fullDate(cell.date)}
                          </div>
                          <SharedChartTooltipRow
                            label={measure === 'count' ? 'Số GD' : 'Chi tiêu'}
                            value={fullValue(cell.value, measure)}
                          />
                          <SharedChartTooltipRow label="Số GD" value={String(cell.count)} />
                          {cell.categories.map((category) => (
                            <SharedChartTooltipRow
                              key={category.label}
                              label={category.label}
                              value={compactValue(category.value, measure)}
                            />
                          ))}
                        </SharedChartTooltip>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <SharedChartEmptyState text="Không có ngày chi tiêu trong khoảng đã lọc" icon="calendar-days" />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[10px] text-skin-faint">
            <span className="inline-flex items-center gap-1.5">
              Ít
              {HEAT_STEPS.map((step) => (
                <span
                  key={step}
                  className="h-2.5 w-4 rounded-[2px]"
                  style={{ background: `rgba(var(--skin-cal-heat-rgb), ${step})` }}
                />
              ))}
              Nhiều
              <span className="ml-2 inline-flex items-center gap-1 text-skin-date" title="Hôm nay">
                <Icon name="calendar-check" />
                Hôm nay
              </span>
            </span>
            <span>
              {months.length > 1 ? `${months.length} tháng · cùng thang màu` : 'Bấm ngày để lọc heatmap'}
            </span>
            {hoveredCell ? (
              <span className="sr-only" role="status">
                {fullDate(hoveredCell.date)}: {fullValue(hoveredCell.value, measure)}
              </span>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
