import { Children, isValidElement, type HTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import '../styles/badge.css';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  color?: 'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
  variant?: 'solid' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  truncate?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

function getBadgeClassName(
  variant: string,
  color: string,
  size: string,
  iconOnly: boolean,
  truncate: boolean,
  className?: string,
) {
  const classes = ['badge', size !== 'md' ? `badge-${size}` : '', iconOnly && 'badge-icon-only', truncate && 'badge-truncate', className];
  switch (variant) {
    case 'solid':
      classes.push(`badge-${color}`);
      break;
    case 'outline':
      classes.push(`badge-outline-${color}`);
      break;
  }
  return clsx(classes);
}

// The words inside, as far as they can be read from here: a component that makes its own
// text (a date, a translation element) adds nothing.
function textOf(node: ReactNode): string {
  let text = '';
  Children.forEach(node, child => {
    if (typeof child === 'string' || typeof child === 'number') text += child;
    else if (isValidElement<{ children?: ReactNode }>(child)) text += textOf(child.props.children);
  });
  return text;
}

// What the words look like in height, for a theme to centre each kind (--badge-text-top):
//   latin      has a Latin letter or digit, or no Thai: reaches the cap height
//   thai       Thai alone: lower
//   thai-tall  Thai with a tone mark on top of an upper vowel, as in the Thai for "buyer"
function textKind(text: string) {
  if (!text.trim()) return undefined;
  if (/[A-Za-z0-9]/.test(text) || !/[\u0E00-\u0E7F]/.test(text)) return 'latin';
  return /[\u0E31\u0E34-\u0E37\u0E47][\u0E48-\u0E4C]|[\u0E48-\u0E4B]\u0E33/.test(text) ? 'thai-tall' : 'thai';
}

export const Badge = ({
  color = 'default',
  variant = 'solid',
  size = 'md',
  truncate = false,
  startIcon,
  endIcon,
  className,
  children,
  ...props
}: BadgeProps) => {
  const iconOnly = !children && !!(startIcon || endIcon);
  const classes = getBadgeClassName(variant, color, size, iconOnly, truncate, className);

  return (
    <span className={classes} data-text={textKind(textOf(children))} {...props}>
      {startIcon && <span className="badge-icon-slot">{startIcon}</span>}
      <span className={truncate ? 'badge-label' : 'badge-content'}>{children}</span>
      {endIcon && <span className="badge-icon-slot">{endIcon}</span>}
    </span>
  );
};

Badge.displayName = 'Badge';
