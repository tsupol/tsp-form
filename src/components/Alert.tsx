import { type HTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import '../styles/alert.css';

export type AlertColor = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'color'> {
  /** Border and icon colour. Leave out for a neutral alert. */
  color?: AlertColor;
  /** An SVG icon (e.g. a lucide icon). Pass it without a size; CSS sizes it to 1.25rem. */
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Anything else in the text block, under the description. It stays with the text, never moves with the actions. */
  children?: ReactNode;
  /**
   * Buttons. Primary first: it leads a row and tops a column.
   * Below 22rem of the alert's text-and-buttons width they go under the text,
   * left-aligned with the title; from 22rem they sit beside it.
   */
  actions?: ReactNode;
  /**
   * Beside the text: centred on the text block (default), or the first button
   * centred on the title's line. The text never moves for the buttons; a
   * button column taller than the text hangs below it.
   */
  actionsAlign?: 'center' | 'top';
  /** Beside the text: a column, every button as wide as the widest (default), or a row. */
  actionsSide?: 'column' | 'row';
  /** Under the text: a row that wraps (default), or a column. */
  actionsUnder?: 'row' | 'column';
  /** Shows a × at the top right. Not shown inside a snackbar, which has its own. */
  onDismiss?: () => void;
  /** Name of the × for screen readers and the hover tooltip. */
  dismissLabel?: string;
  className?: string;
}

/**
 * Inline message with an optional icon, title, description, action buttons
 * and dismiss ×. It writes the `.alert` markup (alert.css), so hand-written
 * markup with the same classes lays out the same.
 *
 * The actions decide by the alert's own width (container query on
 * `.alert-body`, named `alert`), not the screen's. The alert must get its
 * width from its parent: in a shrink-to-fit parent (inline-flex,
 * `flex-col items-start`) the text block collapses.
 */
export const Alert = ({
  color,
  icon,
  title,
  description,
  children,
  actions,
  actionsAlign = 'center',
  actionsSide = 'column',
  actionsUnder = 'row',
  onDismiss,
  dismissLabel = 'Close',
  className,
  ...rest
}: AlertProps) => {
  return (
    <div
      className={clsx(
        'alert',
        color && `alert-${color}`,
        actionsAlign === 'top' && 'alert-actions-top',
        actionsSide === 'row' && 'alert-actions-side-row',
        actionsUnder === 'column' && 'alert-actions-under-column',
        className,
      )}
      {...rest}
    >
      {icon}
      <div className="alert-body">
        <div className="alert-content">
          {title != null && <div className="alert-title">{title}</div>}
          {description != null && <div className="alert-description">{description}</div>}
          {children}
        </div>
        {actions != null && <div className="alert-actions">{actions}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="alert-dismiss"
          aria-label={dismissLabel}
          title={dismissLabel}
          onClick={onDismiss}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
};
