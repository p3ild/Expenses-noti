import { useEffect, useRef, useState } from 'react';
import { DayInput } from './DayInput.jsx';
import { AreaChips, Chips } from './Chips.jsx';
import { Icon } from './Icon.jsx';
import { isoOf } from '../gd-render.js';
import { PICK_SEP, SUGGEST_LIMIT, pickValues } from '../gd-opts.js';
import { BADGE, HINT } from './classes.js';
import { normalizeDate } from '../../../../scripts/core-engine/string-util.mjs';

const box = (name) => `${name} pt-2 px-2.5 pb-2.5 bg-skin-bg border border-skin-line rounded-skin`
  + ' data-[locked]:bg-skin-fill-hover data-[locked]:cursor-not-allowed'
  + ' data-[invalid]:border-skin-bad';

const BOXES = { 'gd-field': box('gd-field'), 'gd-cell': box('gd-cell') };
const wrapClassName = (wrapClass) => {
  const [name, ...extra] = String(wrapClass).split(/\s+/).filter(Boolean);
  return [BOXES[name] || BOXES['gd-field'], ...extra].join(' ');
};

const LABEL_ROW_BASE = 'gd-label-row flex items-baseline flex-nowrap gap-1.5'
  + ' -mt-2 -mx-2.5 mb-2 py-[5px] px-2.5 border-b border-skin-line'
  + ' rounded-t-[calc(var(--skin-r)_-_1px)]'
  + ' [&>button]:order-2 [&>button:first-of-type]:ml-auto'
  + ' [&.loading::before]:order-1 [&.loading::before]:self-center [&.loading::before]:mr-0';

const labelRow = (locked) => `${LABEL_ROW_BASE} ${locked ? 'bg-transparent' : 'bg-skin-fill'}`;

const BADGE_LOCKED = BADGE + ' [&.gd-badge]:bg-skin-bg';

const LABEL = 'w-auto flex-[0_1_auto] min-w-0 relative m-0 rounded-[7px]'
  + ' py-[3px] pr-[9px] pl-3 leading-none whitespace-nowrap text-skin-accent font-bold'
  + ' bg-[color-mix(in_srgb,var(--skin-accent)_10%,var(--skin-bg))]'
  + " before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[3px]"
  + ' before:rounded-r before:bg-skin-accent before:content-[\'\']';
const REQ = 'gd-req text-skin-bad';

const HIT = ' relative before:absolute before:-inset-x-1.5 before:-inset-y-1 before:content-[\'\']';
const CLEAR = 'gd-clear inline-flex items-center justify-center min-w-[22px] min-h-5 w-auto m-0'
  + ' py-px px-1.5 bg-skin-bg border border-skin-line rounded-skin-pill'
  + ' text-skin-muted text-xs font-normal leading-[1.5] cursor-pointer'
  + ' hover:bg-skin-bad-bg hover:border-skin-bad hover:text-skin-bad' + HIT;
const TOGGLE = 'gd-input-toggle w-auto m-0 py-px px-1.5 bg-transparent border border-dashed'
  + ' border-skin-line text-skin-muted text-[11px] font-normal leading-[1.5] cursor-pointer'
  + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink' + HIT;

const OPTS = 'gd-opts flex flex-wrap gap-1.5 mt-1 [&:empty]:hidden';

const inputCls = (locked) => (locked
  ? 'border-transparent bg-transparent text-skin-muted cursor-not-allowed'
  : ' aria-invalid:border-skin-bad aria-invalid:focus:outline-skin-bad-ring');

const PROP_NAME = { inputmode: 'inputMode', autocomplete: 'autoComplete', maxlength: 'maxLength' };

export const toggledChoice = (shown, chosen) => (
  String(shown).trim() === String(chosen) ? '' : String(chosen)
);

function inputProps(attrs) {
  const out = {};
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k !== 'value') out[PROP_NAME[k] || k] = v;
  }
  return out;
}

export function Clear({ target, hidden, onClick }) {
  return (
    <button
      type="button"
      className={CLEAR}
      data-target={target}
      hidden={hidden || undefined}
      title="Xoá"
      aria-label="Xoá"
      onClick={onClick}
    >
      <Icon name="xmark" />
    </button>
  );
}

function Toggle({ target, open, hidden, onClick }) {
  return (
    <button
      type="button"
      className={TOGGLE}
      data-target={target}
      aria-expanded={open ? 'true' : 'false'}
      title="Hiện ô nhập tay"
      hidden={hidden || undefined}
      onClick={onClick}
    >
      <Icon name="keyboard" />
      {open ? 'thu gọn' : 'nhập tay'}
    </button>
  );
}

export function Field({
  id, label, badge = null, required = false, attrs = null, control = null, kind = 'text',
  datalistId = null, datalistValues = null, msg = null, hint = null, hintIcon = null,
  chipId = null, chips = null,
  folded = false, clear = true, multi = false, pickOnly = false, wrapClass = 'gd-field',
  chipLimit = SUGGEST_LIMIT, wrapAttrs = null, busy = false,

  value = null, onInput = null,

  onBlur = null,
}) {
  const inputRef = useRef(null);
  const props = inputProps(attrs);

  const shown = value === null || value === undefined ? cellValue({ id, attrs }, null) : String(value);
  const setShown = (next) => onInput?.(next);
  const [open, setOpen] = useState(false);
  const [expand, setExpand] = useState(false);

  const locked = Boolean(props.disabled);
  const foldedNow = Boolean(folded) && !open;

  const invalidBox = props['aria-invalid'] === 'true' && foldedNow;
  const wantFocus = useRef(false);

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  function pick(chosen) {
    if (locked || chosen === undefined) return;
    let next;
    if (multi) {
      if (!chosen) {
        setShown('');
        setExpand(true);
        return;
      }
      const list = pickValues(shown);
      const at = list.indexOf(chosen);
      if (at === -1) list.push(chosen); else list.splice(at, 1);
      next = list.join(PICK_SEP);
    } else {
      next = toggledChoice(shown, chosen);
    }
    setShown(next);
    setExpand(true);
  }

  function clearBox() {
    if (locked) return;
    setShown('');
    setExpand(false);
  }

  return (
    <div className={wrapClassName(wrapClass)} {...wrapAttrs} data-invalid={invalidBox ? 'true' : undefined}>
      <span className={`${labelRow(locked)}${busy ? ' loading' : ''}`}>
        <label className={LABEL} htmlFor={id}>{label}{required ? <> <span className={REQ}>*</span></> : null}{badge ? <> <span className={locked ? BADGE_LOCKED : BADGE}>{badge}</span></> : null}</label>
        {chipId && !pickOnly ? (
          <Toggle
            target={id}
            open={open}
            hidden={!folded}
            onClick={() => { wantFocus.current = !open; setOpen(!open); }}
          />
        ) : null}
        {clear ? <Clear target={id} hidden={shown === ''} onClick={clearBox} /> : null}
      </span>
      {control || (kind === 'date' ? (

        <DayInput
          id={id}
          {...props}
          className="gd-day"
          value={isoOf(shown)}
          status={props['aria-invalid'] === 'true' ? 'error' : undefined}

          aria-invalid={props['aria-invalid']}
          required={required || undefined}
          onChange={(iso) => { setExpand(false); onInput?.(normalizeDate(iso)); }}
        />
      ) : (
        <input
          ref={inputRef}
          id={id}
          {...props}

          value={shown}
          onChange={(event) => { setExpand(false); onInput?.(event.target.value); }}
          onBlur={onBlur ? () => onBlur(shown) : undefined}
          className={inputCls(locked)}
          required={required || undefined}
          hidden={foldedNow || undefined}
        />
      ))}
      {datalistId ? (
        <datalist id={datalistId}>
          {(datalistValues || []).map((v) => <option key={v} value={v} />)}
        </datalist>
      ) : null}
      {msg}
      {chipId ? (

        <p className={OPTS} id={chipId} data-input={id} data-multi={multi ? '' : undefined}>
          {Array.isArray(chips)
            ? (
              <Chips
                chips={chips.filter(Boolean)}
                limit={chipLimit}
                text={shown}
                expand={expand || pickOnly}
                multi={multi}
                locked={locked}
                onPick={pick}
              />
            )

            : chips ? (
              <AreaChips
                limit={chipLimit}
                {...chips}
                text={shown}
                expand={expand || pickOnly}
                multi={multi}
                locked={locked}
                onPick={pick}
              />
            ) : null}
        </p>
      ) : null}
      {}
      {hint ? <p className={HINT}>{hint}{hintIcon ? <Icon name={hintIcon} /> : null}</p> : null}
    </div>
  );
}

export function cellValue(cell, values) {
  return String(values?.[cell.id] ?? cell.attrs?.value ?? '');
}

export function Fields({ cells = [], busy = false, values, onCell = null }) {
  return cells.map((cell) => (
    <Field
      key={cell.id}
      busy={busy}
      {...cell}

      value={cellValue(cell, values)}
      onInput={onCell ? (raw) => onCell(cell.id, raw) : undefined}
    />
  ));
}
