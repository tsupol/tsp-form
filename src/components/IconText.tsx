import { type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import '../styles/icon-text.css';

type IconClick = (e: MouseEvent<HTMLButtonElement>) => void;

export interface IconTextProps extends HTMLAttributes<HTMLSpanElement> {
  /** Icon before the text. Pass it without a size; CSS sizes it to the font (1em). */
  startIcon?: ReactNode;
  /** Icon after the text. Same sizing as startIcon. */
  endIcon?: ReactNode;
  /** Makes the start icon a button. The click does not reach parents (a clickable row stays put). */
  onStartIconClick?: IconClick;
  /** Makes the end icon a button. The click does not reach parents (a clickable row stays put). */
  onEndIconClick?: IconClick;
  /** Name of the start icon's action, for screen readers and the hover tooltip. Give one whenever the icon is clickable. */
  startIconLabel?: string;
  /** Name of the end icon's action, for screen readers and the hover tooltip. Give one whenever the icon is clickable. */
  endIconLabel?: string;
  /** Cut the text with an ellipsis when the parent limits the width. */
  truncate?: boolean;
  className?: string;
  children?: ReactNode;
}

function IconSlot({ icon, onClick, label }: { icon: ReactNode; onClick?: IconClick; label?: string }) {
  if (!onClick) {
    return label
      ? <span className="icon-text-icon" role="img" aria-label={label} title={label}>{icon}</span>
      : <span className="icon-text-icon" aria-hidden="true">{icon}</span>;
  }
  return (
    <button
      type="button"
      className="icon-text-icon icon-text-icon-btn"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
    >
      {icon}
    </button>
  );
}

/**
 * Icon + text on one line, centred the way Badge centres them, with no box:
 * no background, border, padding or fixed height. In a baseline row
 * (`flex items-baseline`) its words sit on the same baseline as plain text
 * beside it, whatever their sizes. Colour and font size come
 * from the surrounding text or className (`text-xs text-subtle`), and the icon
 * scales with the font. Either icon can be a button (copy, open, call); with no
 * children it is an icon on its own.
 */
export const IconText = ({
  startIcon,
  endIcon,
  onStartIconClick,
  onEndIconClick,
  startIconLabel,
  endIconLabel,
  truncate = false,
  className,
  children,
  ...props
}: IconTextProps) => {
  const hasText = children !== undefined && children !== null && children !== false && children !== '';
  return (
    <span className={clsx('icon-text', truncate && 'icon-text-truncate', className)} {...props}>
      {startIcon && <IconSlot icon={startIcon} onClick={onStartIconClick} label={startIconLabel} />}
      {hasText && <span className="icon-text-label">{children}</span>}
      {endIcon && <IconSlot icon={endIcon} onClick={onEndIconClick} label={endIconLabel} />}
    </span>
  );
};

IconText.displayName = 'IconText';
