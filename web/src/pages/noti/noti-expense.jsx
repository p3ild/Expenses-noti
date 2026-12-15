import { useEffect, useMemo, useState } from 'react';

import { Icon } from '../../shared/ui/Icon.jsx';
import { InfoTip } from '../../shared/ui/InfoTip.jsx';
import { NotiCalendarSpendingHeatmap } from './noti-calendar-heatmap.jsx';
import { NotiDailyChart } from './noti-daily-chart.jsx';
import { NotiSpendingParetoChart } from './noti-pareto-chart.jsx';
import { MEASURES, quickRanges } from './noti-heatmap.js';
import { NotiExpenseHeatmap } from './noti-heatmap.jsx';
import { spendingRecords, spendingView } from './noti-spending.js';

const SEG_BTN = 'm-0 w-auto rounded-skin-pill border-0 px-2.5 py-1 text-[11.5px] font-medium';
const DATE_INPUT =
  'm-0 w-[124px] rounded-skin border border-skin-line bg-skin-bg px-2 py-1 text-[11.5px] font-normal text-skin-ink';
const SELECT =
  'm-0 w-auto max-w-[150px] rounded-skin border border-skin-line bg-skin-bg px-2 py-1 text-[11.5px] font-normal text-skin-ink';

function Segmented({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted">{label}</span>
      <div className="inline-flex rounded-skin-pill border border-skin-line bg-skin-fill p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            className={`${SEG_BTN} ${
              value === option.value
                ? 'bg-skin-bg text-skin-ink shadow-skin'
                : 'bg-transparent text-skin-muted hover:text-skin-ink'
            }`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="m-0 flex items-center gap-1 text-[11px] font-normal text-skin-muted">
      {label}
      <select
        value={value}
        aria-label={`Lọc ${label}`}
        className={SELECT}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Tất cả</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NotiExpensePanel({ rows = [], selectedDate: selectedDateProp, onSelectDate }) {
  const [measure, setMeasure] = useState('amount');
  const [app, setApp] = useState('');
  const [cardType, setCardType] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [moneyType, setMoneyType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [localSelectedDate, setLocalSelectedDate] = useState('');
  const [quick, setQuick] = useState('');
  const selectedDate = selectedDateProp === undefined ? localSelectedDate : selectedDateProp;
  const setSelectedDate = (value) => {
    if (selectedDateProp === undefined) setLocalSelectedDate(value);
    else onSelectDate?.(value);
  };

  const records = useMemo(() => spendingRecords(rows), [rows]);
  const view = useMemo(
    () =>
      spendingView(records, {
        measure,
        app,
        cardType,
        transactionType,
        moneyType,
        startDate,
        endDate,
        selectedDate,
      }),
    [records, measure, app, cardType, transactionType, moneyType, startDate, endDate, selectedDate]
  );

  useEffect(() => {
    if (!selectedDate || view.selectedDate === selectedDate) return;
    if (selectedDateProp === undefined) setLocalSelectedDate(view.selectedDate);
    else onSelectDate?.(view.selectedDate);
  }, [selectedDate, selectedDateProp, view.selectedDate, onSelectDate]);

  const ranges = quickRanges();
  const hasQuickData = (range) =>
    view.bounds.min && view.bounds.max && range.end >= view.bounds.min && range.start <= view.bounds.max;

  const clearPicks = () => {
    setSelectedDate('');
    setQuick('');
  };

  const changeMeasure = (value) => {
    setMeasure(value);
    setSelectedDate('');
  };

  const changeApp = (value) => {
    setApp(value);
    setMoneyType('');
    clearPicks();
  };

  const changeCardType = (value) => {
    setCardType(value);
    setMoneyType('');
    clearPicks();
  };

  const changeTransactionType = (value) => {
    setTransactionType(value);
    setMoneyType('');
    clearPicks();
  };

  const changeMoneyType = (value) => {
    setMoneyType(value);
    clearPicks();
  };

  const changeStartDate = (value) => {
    setStartDate(value);
    clearPicks();
  };

  const changeEndDate = (value) => {
    setEndDate(value);
    clearPicks();
  };

  const applyQuick = (range) => {
    setStartDate(range.start);
    setEndDate(range.end);
    clearPicks();
    setQuick(range.key);
  };

  const clearSelection = () => {
    setMoneyType('');
    setSelectedDate('');
  };

  const hasSelection = Boolean(view.moneyType || view.selectedDate);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Đo" options={MEASURES} value={measure} onChange={changeMeasure} />
          <FilterSelect label="Ứng dụng" value={view.app} options={view.apps} onChange={changeApp} />
          <FilterSelect
            label="Loại thẻ"
            value={view.cardType}
            options={view.cardTypes}
            onChange={changeCardType}
          />
          <FilterSelect
            label="Loại GD"
            value={view.transactionType}
            options={view.transactionTypes}
            onChange={changeTransactionType}
          />
          <FilterSelect
            label="Tiêu gì"
            value={view.moneyType}
            options={view.moneyTypes}
            onChange={changeMoneyType}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="m-0 flex items-center gap-1 text-[11px] font-normal text-skin-muted">
            Từ
            <input
              type="date"
              value={view.start}
              min={view.bounds.min || undefined}
              max={view.end || undefined}
              aria-label="Từ ngày"
              className={DATE_INPUT}
              onChange={(event) => changeStartDate(event.target.value)}
            />
          </label>

          <label className="m-0 flex items-center gap-1 text-[11px] font-normal text-skin-muted">
            Đến
            <input
              type="date"
              value={view.end}
              min={view.start || undefined}
              max={view.bounds.max || undefined}
              aria-label="Đến ngày"
              className={DATE_INPUT}
              onChange={(event) => changeEndDate(event.target.value)}
            />
          </label>

          {hasSelection ? (
            <button
              type="button"
              className="m-0 inline-flex w-auto items-center gap-1 rounded-skin-pill border border-skin-line bg-skin-bg px-2 py-0.5 text-[10.5px] font-medium text-skin-muted hover:bg-skin-fill-hover hover:text-skin-ink"
              onClick={clearSelection}
            >
              <Icon name="xmark" />
              Bỏ chọn
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-[10.5px] font-semibold uppercase tracking-[0.02em] text-skin-muted">
          Nhanh
        </span>
        {ranges.map((range) => {
          const available = hasQuickData(range);

          return (
            <button
              key={range.key}
              type="button"
              aria-pressed={quick === range.key}
              disabled={!available}
              title={available ? undefined : 'Không có dữ liệu trong khoảng này'}
              className={`m-0 w-auto rounded-skin-pill border px-2 py-0.5 text-[10.5px] font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                quick === range.key
                  ? 'border-skin-accent bg-skin-accent-bg text-skin-accent'
                  : 'border-skin-line bg-skin-bg text-skin-muted hover:bg-skin-fill-hover hover:text-skin-ink'
              }`}
              onClick={() => applyQuick(range)}
            >
              {range.label}
            </button>
          );
        })}
        <InfoTip
          text="Phân loại theo TransactionType · chi = Tiêu dùng + dòng trống · hoàn tiền trừ ròng · bỏ tiêu hoàn, thanh toán thẻ, chuyển nội bộ"
          label="Giải thích cách tính khoản chi"
          className="ml-1"
        />
      </div>

      <NotiSpendingParetoChart
        data={view.pareto}
        measure={measure}
        selectedMoneyType={view.moneyType}
        onSelectMoneyType={setMoneyType}
        onClearMoneyType={() => setMoneyType('')}
      />

      <NotiCalendarSpendingHeatmap
        data={view.calendar}
        measure={measure}
        selectedDate={view.selectedDate}
        onSelectDate={setSelectedDate}
        onClearDate={() => setSelectedDate('')}
      />

      <NotiDailyChart
        days={view.daily}
        measure={measure}
        selectedDate={view.selectedDate}
        onDateSelect={setSelectedDate}
        onClearDate={() => setSelectedDate('')}
      />

      <NotiExpenseHeatmap records={view.heatmap} direction="out" measure={measure} />
    </div>
  );
}
