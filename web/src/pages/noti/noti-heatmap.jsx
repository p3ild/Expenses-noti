import { useMemo, useState } from 'react';

import { money } from '../../shared/format.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import {
  buildHeatmapTree,
  expandableIds,
  flattenTree,
  heatmapColumns,
  maxLeafValue,
  metricOf,
  nodeTotal,
} from './noti-heatmap.js';

const HEAT_RGB = 'var(--skin-heat-rgb)';
const LEGEND_STEPS = [0.15, 0.3, 0.5, 0.7, 0.9];
const ROW_BG = ['bg-skin-head', 'bg-skin-app-bg', 'bg-skin-bg'];
const CELL =
  'flex min-h-8 w-full items-center justify-center rounded-[6px] px-1.5 py-1 text-[11.5px] tabular-nums';
const CONTROL =
  'm-0 w-auto rounded-skin border border-skin-line bg-skin-bg px-2 py-1 text-[11.5px] font-normal text-skin-muted';

const numberFormat = new Intl.NumberFormat('vi-VN');
const compactFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

function compactValue(value, measure) {
  if (!value) return '—';
  if (measure === 'count') return numberFormat.format(value);

  if (value >= 1_000_000_000) return `${compactFormat.format(value / 1_000_000_000)} tỷ`;
  if (value >= 1_000_000) return `${compactFormat.format(value / 1_000_000)} tr`;
  if (value >= 1_000) return `${compactFormat.format(value / 1_000)} k`;
  return numberFormat.format(value);
}

const fullValue = (value, measure) =>
  measure === 'count' ? `${numberFormat.format(value)} GD` : money(value);

function heatStyle(value, max) {
  if (!value || !max) return undefined;

  const ratio = Math.min(value / max, 1);

  return {
    backgroundColor: `rgba(${HEAT_RGB}, ${0.1 + ratio * 0.8})`,
    color: ratio > 0.9 ? '#ffffff' : undefined,
  };
}

const rowBackground = (level) => ROW_BG[level] || ROW_BG[2];
const rowIcon = (level) => (level === 0 ? 'house' : level === 1 ? 'credit-card' : 'tag');
const rowWeight = (level) => (level === 0 ? 'font-semibold' : level === 1 ? 'font-medium' : 'font-normal');

function tooltipOf(node, transactionType, metric) {
  const value = metric || { in: 0, out: 0, countAll: 0 };

  return [
    ...node.path,
    transactionType,
    '',
    `Tiền ra: ${money(value.out)}`,
    `Tiền vào: ${money(value.in)}`,
    `Số GD: ${numberFormat.format(value.countAll)}`,
  ].join('\n');
}

export function NotiExpenseHeatmap({ records = [], direction = 'out', measure = 'amount' }) {
  const [collapsed, setCollapsed] = useState(() => new Set());

  const columns = useMemo(() => heatmapColumns(records, direction), [records, direction]);
  const tree = useMemo(() => buildHeatmapTree(records), [records]);
  const allExpandable = useMemo(() => expandableIds(tree), [tree]);
  const visible = useMemo(() => flattenTree(tree, collapsed), [tree, collapsed]);
  const max = useMemo(() => maxLeafValue(tree, direction, measure), [tree, direction, measure]);
  const total = nodeTotal(tree, direction, measure);

  const toggle = (id) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted">
          Ứng dụng · loại thẻ · tiêu gì × loại GD
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={`${CONTROL} inline-flex items-center gap-1 hover:bg-skin-fill-hover hover:text-skin-ink`}
            onClick={() => setCollapsed(new Set())}
          >
            <Icon name="expand" /> Mở tất cả
          </button>
          <button
            type="button"
            className={`${CONTROL} inline-flex items-center gap-1 hover:bg-skin-fill-hover hover:text-skin-ink`}
            onClick={() => setCollapsed(new Set(allExpandable))}
          >
            <Icon name="compress" /> Thu gọn
          </button>
        </div>
      </div>

      <div className="mt-2 max-h-[520px] overflow-auto rounded-skin border border-skin-line">
        <table className="w-full border-separate border-spacing-0 text-[11.5px]">
          <thead className="sticky top-0 z-30 bg-skin-head">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-40 min-w-[210px] border-b border-r border-skin-line bg-skin-head px-2 py-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted"
              >
                Ứng dụng / Loại thẻ / Tiêu gì
              </th>
              {columns.map((type) => (
                <th
                  key={type}
                  scope="col"
                  className="min-w-[92px] whitespace-nowrap border-b border-skin-line px-2 py-2 text-center text-[10.5px] font-semibold text-skin-muted"
                >
                  {type}
                </th>
              ))}
              <th
                scope="col"
                className="min-w-[92px] border-b border-l border-skin-line px-2 py-2 text-center text-[10.5px] font-semibold text-skin-ink"
              >
                Tổng
              </th>
            </tr>
          </thead>

          <tbody>
            {visible.map((node) => {
              const expandable = node.children.size > 0;
              const expanded = !collapsed.has(node.id);
              const background = rowBackground(node.level);
              const labelStyle = { paddingLeft: 6 + node.level * 14 };
              const label = (
                <>
                  {expandable ? (
                    <Icon name={expanded ? 'chevron-down' : 'arrow-right'} />
                  ) : (
                    <span className="w-[1em] shrink-0" />
                  )}
                  <Icon name={rowIcon(node.level)} />
                  <span className="min-w-0 truncate">{node.name}</span>
                </>
              );

              return (
                <tr key={node.id} className={background}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 border-r border-b border-skin-line p-0 text-left font-normal ${background}`}
                  >
                    {expandable ? (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        style={labelStyle}
                        className={`m-0 flex w-full items-center gap-1.5 border-0 bg-transparent py-1.5 pr-2 text-[11.5px] text-skin-ink hover:bg-skin-fill-hover ${rowWeight(
                          node.level
                        )}`}
                        onClick={() => toggle(node.id)}
                      >
                        {label}
                      </button>
                    ) : (
                      <div
                        style={labelStyle}
                        className={`flex items-center gap-1.5 py-1.5 pr-2 text-[11.5px] text-skin-ink ${rowWeight(
                          node.level
                        )}`}
                      >
                        {label}
                      </div>
                    )}
                  </th>

                  {columns.map((type) => {
                    const metric = node.metrics.get(type);
                    const value = metricOf(metric, direction, measure);
                    const leaf = node.level === 2;

                    return (
                      <td key={type} className="min-w-[92px] border-b border-skin-line p-0.5">
                        <div
                          title={tooltipOf(node, type, metric)}
                          style={leaf ? heatStyle(value, max) : undefined}
                          className={`${CELL} ${leaf ? 'font-medium' : 'font-semibold text-skin-ink'} ${
                            leaf && !value ? 'bg-skin-fill text-skin-faint' : ''
                          }`}
                        >
                          {compactValue(value, measure)}
                        </div>
                      </td>
                    );
                  })}

                  <td className="border-l border-b border-skin-line px-2 py-1.5 text-center text-[11.5px] font-semibold tabular-nums text-skin-ink">
                    {compactValue(nodeTotal(node, direction, measure), measure)}
                  </td>
                </tr>
              );
            })}

            {!visible.length ? (
              <tr>
                <td colSpan={columns.length + 2} className="py-10 text-center text-[12px] text-skin-muted">
                  Không có dòng nào khớp.
                </td>
              </tr>
            ) : null}
          </tbody>

          <tfoot className="sticky bottom-0 z-20 bg-skin-head">
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-30 border-r border-t border-skin-line bg-skin-head px-2 py-2 text-left text-[11.5px] font-bold text-skin-ink"
              >
                Tổng cộng
              </th>
              {columns.map((type) => {
                const value = metricOf(tree.metrics.get(type), direction, measure);

                return (
                  <td
                    key={type}
                    title={fullValue(value, measure)}
                    className="border-t border-skin-line px-2 py-2 text-center text-[11.5px] font-bold tabular-nums text-skin-ink"
                  >
                    {compactValue(value, measure)}
                  </td>
                );
              })}
              <td
                title={fullValue(total, measure)}
                className="border-l border-t border-skin-line px-2 py-2 text-center text-[11.5px] font-bold tabular-nums text-skin-accent"
              >
                {compactValue(total, measure)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-skin-muted">
        <span>
          {measure === 'count' ? 'Đơn vị: giao dịch' : 'k = nghìn · tr = triệu · tỷ = tỷ'} · màu đậm hơn = giá
          trị lớn hơn
        </span>
        <span className="flex items-center gap-1">
          Thấp
          {LEGEND_STEPS.map((step) => (
            <span
              key={step}
              className="h-3 w-3 rounded-[2px]"
              style={{ backgroundColor: `rgba(${HEAT_RGB}, ${step})` }}
            />
          ))}
          Cao
        </span>
      </div>
    </div>
  );
}
