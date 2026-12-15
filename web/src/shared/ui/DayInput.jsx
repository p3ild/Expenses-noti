import { DatePicker } from 'antd';
import dayjs from 'dayjs';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const toDay = (iso) => {
  const s = String(iso ?? '').trim();
  if (!ISO.test(s)) return null;
  const day = dayjs(s);
  return day.isValid() && day.format('YYYY-MM-DD') === s ? day : null;
};

export const toIso = (day) => (day ? day.format('YYYY-MM-DD') : '');

export const popupInto = (trigger) => trigger.closest('dialog') || trigger.ownerDocument.body;

export function DayInput({

  value = '', onChange = null, status, className = '', placeholder = 'dd/mm/yyyy',
  getPopupContainer = popupInto,

  type: _type,
  ...rest
}) {
  const day = toDay(value);
  return (
    <DatePicker
      {...rest}
      getPopupContainer={getPopupContainer}
      className={`w-full ${className}`.trim()}
      value={day && day.isValid() ? day : null}
      format="DD/MM/YYYY"
      placeholder={placeholder}
      allowClear={false}
      status={status}
      onChange={(next) => onChange?.(toIso(next))}
    />
  );
}
