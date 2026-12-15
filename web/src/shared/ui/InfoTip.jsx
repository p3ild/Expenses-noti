import { Popover } from 'antd';
import { Icon } from './Icon.jsx';

const BTN =
  'inline-flex flex-none w-auto m-0 p-0 bg-transparent border-0 cursor-help items-center justify-center' +
  ' text-[12px] leading-none text-skin-faint hover:text-skin-accent' +
  ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skin-accent' +
  ' [&_svg]:block [&_svg]:mr-0';

export function InfoTip({ text, label = 'Giải thích', placement = 'bottomLeft', className = '' }) {
  if (text == null || String(text).trim() === '') return null;

  return (
    <Popover
      content={<div className="max-w-[320px] text-[12.5px] leading-[1.5]">{text}</div>}
      trigger={['hover', 'focus']}
      placement={placement}
    >
      <button type="button" className={`${BTN} ${className}`.trim()} aria-label={label}>
        <Icon name="circle-info" />
      </button>
    </Popover>
  );
}
