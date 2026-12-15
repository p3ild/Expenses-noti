export const GRID = 'grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-3.5 gap-y-2.5';

export const HINT = 'mt-1.5 text-xs text-skin-muted';

export const SUB = 'gd-sub min-h-4 text-skin-muted text-xs font-semibold tabular-nums';

export const ACTIONS = 'flex justify-end gap-2';

export const ACTION_BTN = 'flex-none w-auto mt-0 py-1.5 px-3.5'
  + ' bg-skin-accent-fill text-skin-on-strong text-[15px] leading-[1.2]';

export const SECOND_BTN = 'flex-none w-auto mt-0 py-1.5 px-3.5 border border-skin-line'
  + ' rounded-skin-pill bg-skin-bg text-skin-accent text-[15px] leading-[1.2] font-semibold'
  + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink';

export const TABS_STACK = 'tabs-stack flex flex-col items-stretch gap-4';

export const TABS_TITLE = 'tabs-title flex items-center gap-2.5 text-skin-muted text-[13px]'
  + ' font-semibold text-center'
  + " before:content-[''] before:flex-1 before:border-t before:border-t-skin-line"
  + " after:content-[''] after:flex-1 after:border-t after:border-t-skin-line"
  + ' [&_svg]:text-sm';

export const BADGE = 'gd-badge py-px px-1.5 bg-skin-fill-hover rounded-skin-pill text-skin-muted'
  + ' text-[11px] font-normal';

export const OV_WRAP = 'cf-ov-wrap mt-2.5 max-h-[calc(70vh/var(--ui-z))] overflow-auto'
  + ' bg-skin-bg border border-skin-line rounded-skin';

export const TABLE_FREEZE = ' [&_.cf-freeze]:sticky [&_.cf-freeze]:z-[1]'
  + ' [&_th.cf-freeze]:bg-skin-head [&_td.cf-freeze]:bg-skin-bg'
  + ' [&_tr.bg-skin-accent-bg_td.cf-freeze]:bg-skin-accent-bg'
  + ' [&_tr.bg-skin-bad-bg_td.cf-freeze]:bg-skin-bad-bg'
  + ' [&_.cf-freeze-1]:left-0 [&_.cf-freeze-1]:w-10 [&_.cf-freeze-1]:min-w-[2.5rem] [&_.cf-freeze-1]:max-w-[2.5rem]'
  + ' [&_.cf-freeze-2]:left-[2.5rem]'
  + ' [&_.cf-freeze-end]:shadow-[inset_-2px_0_0_var(--skin-line)]';

export const OV_WRAP_SHORT = 'cf-ov-wrap mt-2.5 max-h-[calc(50vh/var(--ui-z))] overflow-auto'
  + ' bg-skin-bg border border-skin-line rounded-skin';

const TABLE_BOX = 'cf-ov-table w-full border-collapse text-[12.5px] tabular-nums'
  + ' [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-[2]'
  + ' [&_th]:py-[7px] [&_th]:px-2.5 [&_th]:bg-skin-head [&_th]:border-b [&_th]:border-b-skin-line'
  + ' [&_th]:text-skin-muted [&_th]:text-[11.5px] [&_th]:font-semibold [&_th]:text-left'
  + ' [&_td]:py-2 [&_td]:px-2.5 [&_td]:border-b [&_td]:border-b-skin-fill-hover'
  + ' [&_th+th]:border-l [&_th+th]:border-l-skin-fill-hover'
  + ' [&_td+td]:border-l [&_td+td]:border-l-skin-fill-hover'

  + ' [&_thead_tr.cf-ov-total_td]:bg-skin-head [&_thead_tr.cf-ov-total_td]:border-y'
  + ' [&_thead_tr.cf-ov-total_td]:border-y-skin-line [&_thead_tr.cf-ov-total_td]:font-semibold'

  + ' [&_.cf-ov-legend]:whitespace-normal'
  + ' [&_.cf-ov-name]:font-semibold'
  + ' [&_.cf-ov-sub]:text-skin-muted [&_.cf-ov-sub]:text-[11px] [&_.cf-ov-sub]:font-normal'
  + ' [&_.cf-ov-warn]:text-skin-warn'

  + ' [&_tr[data-detail]]:cursor-pointer'
  + ' [&_tr[data-detail]:hover_td]:[background-image:linear-gradient(var(--skin-fill-hover),var(--skin-fill-hover))]'
  + ' [&_tr[data-open]]:cursor-pointer'
  + ' [&_tr[data-open]:hover_td]:[background-image:linear-gradient(var(--skin-fill-hover),var(--skin-fill-hover))]'

  + ' [&_tbody_tr.cf-on_td]:bg-skin-accent-bg'
  + ' [&_tbody_tr.cf-on_td:first-child]:shadow-[inset_3px_0_0_var(--skin-accent)]'

  + ' [&_tr.cf-detail>td]:p-2.5 [&_tr.cf-detail>td]:bg-skin-app-bg [&_tr.cf-detail>td]:border-t-0'

  + ' [&_tr.cf-detail_.cf-ov-wrap]:mt-0 [&_tr.cf-detail_.cf-ov-wrap]:isolate'

  + ' [&_tr.cf-detail_.cf-ov-wrap]:bg-transparent'

  + " [&:not(.no-caret)_tr[data-detail]>td:first-child]:before:content-['▸_']"
  + ' [&:not(.no-caret)_tr[data-detail]>td:first-child]:before:text-skin-muted'
  + " [&:not(.no-caret)_tr[data-detail][aria-expanded='true']>td:first-child]:before:content-['▾_']";

const TABLE_SUM = ' [&_th:nth-child(2)]:text-right [&_th:nth-child(3)]:text-right [&_th:nth-child(4)]:text-right'
  + ' [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap'
  + ' [&_td:nth-child(2)]:text-right [&_td:nth-child(3)]:text-right [&_td:nth-child(4)]:text-right'

  + ' [&_tbody_tr.cf-ov-total_td]:bg-skin-fill [&_tbody_tr.cf-ov-total_td]:border-t'
  + ' [&_tbody_tr.cf-ov-total_td]:border-t-skin-line [&_tbody_tr.cf-ov-total_td]:font-semibold'
  + ' [&_tbody_tr:last-child_td]:bg-skin-fill [&_tbody_tr:last-child_td]:border-t'
  + ' [&_tbody_tr:last-child_td]:border-t-skin-line [&_tbody_tr:last-child_td]:font-semibold';

const TABLE_ROWS_SKIN = ' [&_th]:whitespace-normal [&_td]:whitespace-normal'

  + ' [&_.gd-line]:block [&_.gd-line+.gd-line]:mt-0.5'

  + ' [&_.gd-line.gd-date]:whitespace-nowrap [&_.gd-line.gd-money]:whitespace-nowrap'
  + ' [&_.gd-line]:break-normal'

  + ' [&_.gd-tag]:py-0 [&_.gd-tag]:px-[5px] [&_.gd-tag]:text-[11px] [&_.gd-tag]:font-semibold'
  + ' [&_.gd-tag]:leading-[15px] [&_.gd-tag]:align-[1px]'
  + ' [&_.gd-tag-money]:bg-skin-accent-bg [&_.gd-tag-money]:text-skin-accent'
  + ' [&_.gd-tag-bank]:bg-[#fbefff] [&_.gd-tag-bank]:text-[#6639ba]'
  + ' [&_.gd-tag-who]:bg-[#ddf4ff] [&_.gd-tag-who]:text-[#0a3069]'

  + ' [@media(max-width:640px)]:[&_.cf-hide-narrow]:hidden';

const TABLE_CB_SKIN = ' cb-ov [&.cb-ov_th]:py-[3px] [&.cb-ov_th]:px-2'
  + ' [&.cb-ov_td]:py-[3px] [&.cb-ov_td]:px-2'

  + ' [&.cb-ov_.gd-line]:leading-[1.3]'

  + ' [&_.cb-profit]:text-skin-accent [&_.cb-profit]:font-bold [&_.cb-profit]:tabular-nums'

  + ' [&_.cb-profit.is-negative]:text-skin-bad';

const TABLE_PROFIT_SKIN = ' [&_th.cb-profit]:text-skin-accent [&_th.cb-profit]:font-bold'
  + ' [&_th.cb-profit]:text-right [&_th.cb-profit]:tabular-nums'
  + ' [&_td.cb-profit]:text-skin-accent [&_td.cb-profit]:font-bold [&_td.cb-profit]:text-right'
  + ' [&_td.cb-profit]:tabular-nums'
  + ' [&_td.cb-profit.is-unknown]:text-skin-muted [&_td.cb-profit.is-unknown]:font-normal'
  + ' [&_td.cb-profit.is-negative]:text-skin-bad';

export const TABLE = TABLE_BOX + TABLE_SUM;
export const TABLE_PLAIN = TABLE_BOX + ' plain [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap'
  + ' [&_th.num]:text-right [&_td.num]:text-right' + TABLE_PROFIT_SKIN;

export const TABLE_PLAIN_GD = TABLE_PLAIN + ' gd-rows';
export const TABLE_ROWS = TABLE_BOX + ' gd-rows' + TABLE_ROWS_SKIN;
export const TABLE_ROWS_PLAIN = TABLE_BOX + ' gd-rows plain' + TABLE_ROWS_SKIN
  + ' [&_th.num]:text-right [&_td.num]:text-right';
export const TABLE_ROWS_CB = TABLE_BOX + ' gd-rows no-caret' + TABLE_ROWS_SKIN + TABLE_CB_SKIN;

export const GROUP = 'cf-group flex flex-col gap-2 [&+.cf-group]:mt-3';

export const FOLD = 'adv bg-skin-bg border-2 border-[color:var(--section-ink)] rounded-skin shadow-skin-lift'
  + ' [&:not([open])]:border-0'
  + ' [--section-ink:var(--skin-muted)] open:[--section-ink:var(--skin-accent)]'
  + ' [&_.grid]:mt-2 [&_.output]:mt-2 [&_.cf-group]:mt-2';

export const SUB_FOLD = ' [&_.adv]:mt-3 [&_.adv]:ml-0 [&_.adv]:px-3'
  + ' [&_.adv]:bg-transparent [&_.adv]:border [&_.adv]:border-skin-line [&_.adv]:rounded-skin'
  + ' [&_.adv>summary]:px-0 [&_.adv>summary]:w-auto [&_.adv>summary]:m-0'
  + ' [&_.adv>summary]:bg-transparent [&_.adv>summary]:rounded-none [&_.adv>summary]:text-skin-muted'
  + ' [&_.adv>summary]:text-[12px] [&_.adv>summary]:font-semibold [&_.adv>summary]:text-left'
  + ' [&_.cf-fold]:mt-3 [&_.cf-fold]:ml-0 [&_.cf-fold]:px-3'
  + ' [&_.cf-fold]:bg-transparent [&_.cf-fold]:border [&_.cf-fold]:border-skin-line [&_.cf-fold]:rounded-skin'
  + ' [&_.cf-fold>summary]:px-0 [&_.cf-fold>summary]:w-auto [&_.cf-fold>summary]:m-0'
  + ' [&_.cf-fold>summary]:pt-0.5 [&_.cf-fold>summary]:pb-0'
  + ' [&_.cf-fold>summary]:bg-transparent [&_.cf-fold>summary]:rounded-none [&_.cf-fold>summary]:text-skin-muted'
  + ' [&_.cf-fold>summary]:text-[12px] [&_.cf-fold>summary]:font-semibold [&_.cf-fold>summary]:text-left';

export const POP = 'pop';

export const POP_WIDE = 'pop pop-wide';

export const POP_LOCK = 'pop-lock';

export const POP_HERO = 'pop-hero relative flex-none pt-3.5 pr-[34px] pb-3 pl-4'
  + ' bg-skin-fill border-b border-b-skin-fill-hover';
export const POP_EYEBROW = 'pop-eyebrow block text-skin-muted text-[11px] font-semibold'
  + ' tracking-[0.05em] uppercase';

const POP_HEAD = 'block mt-0.5 text-skin-ink text-[24px] font-bold leading-[1.15]'
  + ' tracking-[-0.01em] tabular-nums';
export const POP_TITLE = 'pop-title ' + POP_HEAD;
export const POP_AMOUNT = 'pop-amount ' + POP_HEAD;
export const POP_DATE = 'pop-date block mt-[3px] text-skin-muted text-xs';

export const POP_SUB = 'pop-sub block mt-[3px] text-xs font-semibold tabular-nums';

export const POP_X = 'pop-x absolute top-1.5 right-2 z-[1] w-auto mt-0 py-1 px-1.5'
  + ' bg-transparent border-0 rounded-skin-pill text-skin-faint text-[13px] leading-none cursor-pointer'
  + ' hover:bg-skin-hover-bg hover:text-skin-hover-ink';

export const POP_BODY = 'pop-body min-h-0 overflow-auto'
  + ' [&_.cf-ov-table_th]:whitespace-normal [&_.cf-ov-table_td]:whitespace-normal';

export const POP_FORM = 'px-4 pt-2.5';

export const POP_SEC = 'pop-sec pt-2.5 px-4 pb-1 [&+.pop-sec]:border-t [&+.pop-sec]:border-t-skin-fill-hover';

export const POP_SEC_BOX = POP_SEC + ' pb-2.5'
  + ' [&>div:last-child]:mt-0 [&>div:last-child]:bg-skin-app-bg [&>div:last-child]:p-2'
  + ' [&>div:last-child]:border [&>div:last-child]:border-skin-line [&>div:last-child]:rounded-skin';

export const POP_SEC_TITLE = 'pop-sec-title m-0 mb-0.5 text-skin-faint text-[10.5px] font-bold'
  + ' tracking-[0.05em] uppercase [&_svg]:text-skin-faint';

export const POP_ROW = 'pop-row flex items-baseline justify-between gap-3 m-0 py-1.5'
  + ' border-t border-t-skin-fill-hover [.pop-sec_&:first-of-type]:border-t-0';
export const POP_K = 'pop-k flex-none text-skin-muted text-[11.5px] [&_svg]:text-skin-faint';

export const POP_V = 'pop-v text-right [overflow-wrap:anywhere]';

export const POP_FOOT = 'pop-foot flex-none flex flex-wrap justify-end gap-2 py-2.5 px-4'
  + ' bg-skin-fill border-t border-t-skin-fill-hover [&+.pop-foot]:pt-0 [&+.pop-foot]:border-t-0';
export const POP_FOOT_TOP = 'pop-foot-top';

export const POP_BTN = 'pop-btn w-auto mt-0 py-1.5 px-3.5 bg-skin-bg border border-skin-line'
  + ' rounded-skin-pill text-skin-ink text-[13px] font-semibold leading-[1.3] cursor-pointer'
  + ' hover:bg-skin-hover-bg hover:border-skin-hover-ink hover:text-skin-hover-ink'

  + ' disabled:bg-skin-fill disabled:border-skin-line disabled:text-skin-faint disabled:cursor-not-allowed'
  + ' disabled:hover:bg-skin-fill disabled:hover:text-skin-faint'

  + ' [&.danger]:bg-skin-bad [&.danger]:border-skin-bad [&.danger]:text-skin-on-strong'
  + ' [&.danger:hover]:bg-skin-bad-strong [&.danger:hover]:border-skin-bad-strong'
  + ' [&.danger:disabled]:bg-skin-bad [&.danger:disabled]:border-skin-bad [&.danger:disabled]:text-skin-on-strong'
  + ' [&.danger:disabled:hover]:bg-skin-bad [&.danger:disabled:hover]:border-skin-bad'
  + ' [.pop-foot-top_&]:w-full';

export const POP_RES = 'pop-res flex flex-col items-center gap-1.5 pt-2.5 pb-1 text-center';

export const POP_RES_MARK = 'pop-res-mark text-[38px] leading-none animate-pop-res'
  + ' motion-reduce:animate-none [&_svg]:mr-0';

export const POP_RES_MSG = 'pop-res-msg m-0 text-skin-ink text-sm font-semibold'
  + ' [overflow-wrap:anywhere] [.pop-res-bad_&]:text-skin-bad';

export const POP_ON = 'pop-on'
  + ' [&_.cf-ov-table.gd-rows.plain_tbody_tr]:cursor-pointer'
  + ' [&_.cf-ov-table.gd-rows.plain_tbody_tr:active_td]:bg-skin-fill-hover';
