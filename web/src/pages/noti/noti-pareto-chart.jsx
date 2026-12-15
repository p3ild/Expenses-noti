import { useState } from 'react';

import { money } from '../../shared/format.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import {
  SharedChartChip,
  SharedChartEmptyState,
  SharedChartHeader,
  SharedChartLegend,
  SharedChartTooltip,
  SharedChartTooltipRow,
} from './noti-chart-shared.jsx';
import { CHART_COLORS, compactValue, fullValue, percentText } from './noti-chart-utils.js';

const PAD = { top: 18, right: 46, bottom: 58, left: 58 };
const HEIGHT = 280;

const shortLabel = (label) => (label.length > 14 ? `${label.slice(0, 13)}…` : label);

export function NotiSpendingParetoChart({
  data,
  measure = 'amount',
  selectedMoneyType = '',
  onSelectMoneyType,
  onClearMoneyType,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [hovered, setHovered] = useState('');

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const refund = data?.refund ?? 0;
  const largest = data?.largest;
  const width = Math.max(560, rows.length * 64 + PAD.left + PAD.right);
  const chartWidth = width - PAD.left - PAD.right;
  const chartHeight = HEIGHT - PAD.top - PAD.bottom;
  const slot = chartWidth / Math.max(rows.length, 1);
  const barWidth = Math.max(8, Math.min(slot * 0.58, 40));
  const axisMax = Math.max(1, ...rows.map((row) => row.value));
  const ticks = Array.from({ length: 5 }, (_, index) => (axisMax * index) / 4);
  const getX = (index) => PAD.left + index * slot + slot / 2;
  const getY = (value) => PAD.top + (1 - value / axisMax) * chartHeight;
  const getPercentY = (percent) => PAD.top + (1 - percent / 100) * chartHeight;
  const baseline = PAD.top + chartHeight;
  const activeKey = hovered || selectedMoneyType;
  const activeRow = rows.find((row) => row.key === activeKey);
  const activeIndex = rows.findIndex((row) => row.key === activeKey);
  const tooltipLeft = activeIndex >= 0 ? Math.max(14, Math.min(86, (getX(activeIndex) / width) * 100)) : 50;
  const linePoints = [
    `${PAD.left},${getPercentY(0)}`,
    ...rows.map((row, index) => `${getX(index)},${getPercentY(row.cumulative)}`),
  ].join(' ');
  const net = total - refund;

  const pickMoneyType = (key) => onSelectMoneyType?.(selectedMoneyType === key ? '' : key);

  return (
    <section className="min-w-0 rounded-skin border border-skin-line bg-skin-bg">
      <SharedChartHeader
        icon="chart-simple"
        title="Pareto chi tiêu"
        sub={`Theo “tiêu gì” · ${rows.length} nhóm · ngưỡng 80%`}
        meta={measure === 'amount' ? 'Đơn vị: VND' : 'Đơn vị: giao dịch'}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />

      {!collapsed ? (
        <>
          <div className="grid grid-cols-2 gap-2 px-3 pb-2 lg:grid-cols-4">
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">
                {measure === 'count' ? 'Tổng GD' : 'Tổng chi'}
              </p>
              <p
                title={fullValue(total, measure)}
                className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-ink"
              >
                {compactValue(total, measure)}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Nhóm lớn nhất</p>
              <p
                title={largest ? `${largest.label} · ${fullValue(largest.value, measure)}` : undefined}
                className="m-0 mt-0.5 truncate text-[12.5px] font-semibold text-skin-ink"
              >
                {largest ? shortLabel(largest.label) : '—'}
              </p>
              {largest ? (
                <p className="m-0 text-[10px] text-skin-faint">{percentText(largest.percent)}</p>
              ) : null}
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Nhóm đến 80%</p>
              <p className="m-0 mt-0.5 text-[12.5px] font-semibold tabular-nums text-skin-ink">
                {data?.vitalCount ?? 0}/{rows.length}
              </p>
            </div>
            <div className="min-w-0 rounded-skin bg-skin-fill px-2.5 py-1.5">
              <p className="m-0 text-[10px] text-skin-muted">Top 3 chiếm</p>
              <p className="m-0 mt-0.5 truncate text-[12.5px] font-semibold tabular-nums text-skin-accent">
                {percentText(data?.top3Percent)}
              </p>
            </div>
          </div>

          {selectedMoneyType ? (
            <div className="px-3 pb-2">
              <SharedChartChip
                icon="tag"
                label={`Đang lọc: ${selectedMoneyType}`}
                clearLabel="Bỏ lọc tiêu gì"
                onClear={onClearMoneyType}
              />
            </div>
          ) : null}

          {rows.length ? (
            <div className="overflow-x-auto px-2">
              <div className="relative" style={{ minWidth: width }}>
                <svg
                  viewBox={`0 0 ${width} ${HEIGHT}`}
                  width="100%"
                  height={HEIGHT}
                  role="group"
                  aria-label="Pareto chi tiêu theo nhóm và phần trăm lũy kế"
                  className="block overflow-visible text-skin-muted"
                  onMouseLeave={() => setHovered('')}
                >
                  {ticks.map((tick) => {
                    const y = getY(tick);

                    return (
                      <g key={`left-${tick}`}>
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

                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = getPercentY(tick);

                    return (
                      <text
                        key={`right-${tick}`}
                        x={width - PAD.right + 6}
                        y={y + 3}
                        fontSize={10}
                        fill="currentColor"
                        opacity={0.45}
                      >
                        {tick}%
                      </text>
                    );
                  })}

                  <line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={getPercentY(80)}
                    y2={getPercentY(80)}
                    stroke={CHART_COLORS.line}
                    strokeOpacity={0.7}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                  <text
                    x={width - PAD.right - 2}
                    y={getPercentY(80) - 5}
                    textAnchor="end"
                    fontSize={10}
                    fontWeight={600}
                    fill={CHART_COLORS.line}
                  >
                    80%
                  </text>

                  <line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={baseline}
                    y2={baseline}
                    stroke="currentColor"
                    strokeOpacity={0.15}
                  />

                  {rows.map((row, index) => {
                    const x = getX(index);
                    const y = getY(row.value);
                    const height = Math.max(baseline - y, 1);
                    const selected = selectedMoneyType === row.key;
                    const hoveredRow = hovered === row.key;
                    const dimmed = selectedMoneyType && !selected && !hoveredRow;
                    const opacity = dimmed ? 0.18 : selected || hoveredRow ? 1 : row.vital ? 0.95 : 0.42;

                    return (
                      <g
                        key={row.key}
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected}
                        aria-label={`${row.label}: ${fullValue(row.value, measure)}, ${percentText(row.percent)}`}
                        onMouseEnter={() => setHovered(row.key)}
                        onFocus={() => setHovered(row.key)}
                        onBlur={() => setHovered('')}
                        onClick={() => pickMoneyType(row.key)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            pickMoneyType(row.key);
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        <title>{row.label}</title>
                        <rect
                          x={x - slot / 2}
                          y={PAD.top}
                          width={slot}
                          height={chartHeight}
                          fill="transparent"
                        />

                        {selected || hoveredRow ? (
                          <rect
                            x={x - slot / 2 + 1}
                            y={PAD.top}
                            width={Math.max(slot - 2, 1)}
                            height={chartHeight}
                            rx={4}
                            fill={CHART_COLORS.bar}
                            opacity={0.07}
                          />
                        ) : null}

                        <rect
                          x={x - barWidth / 2}
                          y={y}
                          width={barWidth}
                          height={height}
                          rx={Math.min(3, height / 2)}
                          fill={row.vital ? CHART_COLORS.bar : CHART_COLORS.barSoft}
                          opacity={opacity}
                          stroke={selected ? CHART_COLORS.accent : 'transparent'}
                          strokeWidth={selected ? 2 : 0}
                        />

                        <text
                          x={x}
                          y={PAD.top + chartHeight + 16}
                          fontSize={10}
                          textAnchor="end"
                          fill={selected ? CHART_COLORS.accent : 'currentColor'}
                          opacity={selected ? 1 : 0.6}
                          fontWeight={selected ? 600 : 400}
                          transform={`rotate(-18 ${x} ${PAD.top + chartHeight + 16})`}
                        >
                          {shortLabel(row.label)}
                        </text>
                      </g>
                    );
                  })}

                  <polyline
                    points={linePoints}
                    fill="none"
                    stroke={CHART_COLORS.line}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />

                  {rows.map((row, index) => (
                    <circle
                      key={`dot-${row.key}`}
                      cx={getX(index)}
                      cy={getPercentY(row.cumulative)}
                      r={3}
                      fill={CHART_COLORS.line}
                      opacity={selectedMoneyType && selectedMoneyType !== row.key ? 0.35 : 1}
                    />
                  ))}
                </svg>

                {activeRow ? (
                  <SharedChartTooltip left={`${tooltipLeft}%`} top={0}>
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold">
                      <Icon name="tag" />
                      {activeRow.label}
                    </div>
                    <SharedChartTooltipRow
                      label={measure === 'count' ? 'Số GD' : 'Chi tiêu'}
                      value={fullValue(activeRow.value, measure)}
                    />
                    <SharedChartTooltipRow label="Tỷ trọng" value={percentText(activeRow.percent)} />
                    <SharedChartTooltipRow label="Lũy kế" value={percentText(activeRow.cumulative)} />
                    {measure === 'amount' ? (
                      <SharedChartTooltipRow label="Số GD" value={String(activeRow.count)} />
                    ) : null}
                  </SharedChartTooltip>
                ) : null}
              </div>
            </div>
          ) : (
            <SharedChartEmptyState text="Không có khoản chi nào trong khoảng đã lọc" />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <SharedChartLegend
              items={[
                { label: 'Nhóm chiếm 80% đầu', color: CHART_COLORS.bar, shape: 'bar' },
                { label: 'Nhóm còn lại', color: CHART_COLORS.barSoft, shape: 'bar' },
                { label: 'Lũy kế', color: CHART_COLORS.line, shape: 'line' },
                { label: 'Ngưỡng 80%', color: CHART_COLORS.line, shape: 'dashed' },
              ]}
            />
            <span className="text-[10px] text-skin-faint">
              {refund > 0
                ? `Hoàn tiền ${money(refund)} · chi ròng ${net < 0 ? '−' : ''}${money(Math.abs(net))}`
                : 'Bấm cột để lọc heatmap'}
            </span>
          </div>
        </>
      ) : null}
    </section>
  );
}
