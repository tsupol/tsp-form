import { useEffect, useId, useRef, useState, useLayoutEffect, ReactNode, type CSSProperties, type FocusEvent } from 'react';
import { createPortal } from 'react-dom';
import '../styles/tooltip.css';

export type TooltipProps = {
  content: ReactNode;
  children: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  className?: string;
  disabled?: boolean;
};

export const Tooltip = ({
  content,
  children,
  placement = 'top',
  delay = 200,
  className = '',
  disabled = false,
}: TooltipProps) => {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; arrow?: number }>({ top: 0, left: 0 });
  const [actualPlacement, setActualPlacement] = useState(placement);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  // Set by a press or Esc: the tooltip stays closed until the pointer leaves (or focus leaves),
  // so it doesn't come straight back while the pointer is still on the trigger.
  const dismissedRef = useRef(false);
  const tooltipId = useId();

  const calculatePosition = () => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    // Use offsetWidth/offsetHeight for tooltip size — getBoundingClientRect is affected
    // by the scale() animation and returns smaller dimensions during fade-in
    const tooltipWidth = tooltipRef.current.offsetWidth;
    const tooltipHeight = tooltipRef.current.offsetHeight;

    const gap = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calculate available space
    const spaceAbove = triggerRect.top;
    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceLeft = triggerRect.left;
    const spaceRight = viewportWidth - triggerRect.right;

    // Determine best placement
    let finalPlacement = placement;

    if (placement === 'top' && spaceAbove < tooltipHeight + gap && spaceBelow > spaceAbove) {
      finalPlacement = 'bottom';
    } else if (placement === 'bottom' && spaceBelow < tooltipHeight + gap && spaceAbove > spaceBelow) {
      finalPlacement = 'top';
    } else if (placement === 'left' && spaceLeft < tooltipWidth + gap && spaceRight > spaceLeft) {
      finalPlacement = 'right';
    } else if (placement === 'right' && spaceRight < tooltipWidth + gap && spaceLeft > spaceRight) {
      finalPlacement = 'left';
    }

    let top = 0;
    let left = 0;

    switch (finalPlacement) {
      case 'top':
        top = triggerRect.top - tooltipHeight - gap;
        left = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
        break;
      case 'bottom':
        top = triggerRect.bottom + gap;
        left = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
        break;
      case 'left':
        top = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
        left = triggerRect.left - tooltipWidth - gap;
        break;
      case 'right':
        top = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
        left = triggerRect.right + gap;
        break;
    }

    // Keep tooltip within viewport
    // Only clamp cross-axis — main axis is handled by flip logic above
    if (finalPlacement === 'top' || finalPlacement === 'bottom') {
      if (left + tooltipWidth > viewportWidth - gap) {
        left = viewportWidth - tooltipWidth - gap;
      }
      if (left < gap) left = gap;
    }
    if (finalPlacement === 'left' || finalPlacement === 'right') {
      if (top + tooltipHeight > viewportHeight - gap) {
        top = viewportHeight - tooltipHeight - gap;
      }
      if (top < gap) top = gap;
    }

    // The arrow points at the trigger's middle, also when the box was pushed in from an edge
    // (kept 8px from the box's ends so it never hangs off a rounded corner).
    const arrow = finalPlacement === 'top' || finalPlacement === 'bottom'
      ? Math.min(tooltipWidth - 8, Math.max(8, triggerRect.left + triggerRect.width / 2 - left))
      : Math.min(tooltipHeight - 8, Math.max(8, triggerRect.top + triggerRect.height / 2 - top));

    setPosition({ top, left, arrow });
    setActualPlacement(finalPlacement);
  };

  useLayoutEffect(() => {
    if (isVisible) {
      calculatePosition();
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    const handleScroll = () => calculatePosition();
    const handleResize = () => calculatePosition();

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isVisible]);

  // Esc closes it (the key still reaches the page, so a modal behind closes as usual).
  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide(true);
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [isVisible]);

  // While it shows, the wrapped element points at the tooltip (aria-describedby), so a screen
  // reader reads the tooltip after the element's own name, e.g. an icon button's aria-label.
  // It goes on the element itself, not the wrapper span: the description is read for the
  // element that has focus. Ids the element already had are kept.
  useEffect(() => {
    const wrapper = triggerRef.current;
    if (!isVisible || !wrapper) return;
    const focused = wrapper.contains(document.activeElement) ? document.activeElement : null;
    const target = (focused ?? wrapper.firstElementChild ?? wrapper) as Element;
    const before = target.getAttribute('aria-describedby');
    target.setAttribute('aria-describedby', before ? `${before} ${tooltipId}` : tooltipId);
    return () => {
      if (before) target.setAttribute('aria-describedby', before);
      else target.removeAttribute('aria-describedby');
    };
  }, [isVisible, tooltipId]);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const show = () => {
    if (disabled || dismissedRef.current) return;
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  const hide = (dismiss = false) => {
    clearTimeout(timeoutRef.current);
    if (dismiss) dismissedRef.current = true;
    setIsVisible(false);
  };

  const handleLeave = () => {
    dismissedRef.current = false;
    hide();
  };

  // Keyboard focus shows it; the focus a mouse press gives a button does not (:focus-visible).
  const handleFocus = (e: FocusEvent) => {
    if ((e.target as Element).matches?.(':focus-visible')) show();
  };

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={handleLeave}
        onPointerDown={() => hide(true)}
        onFocus={handleFocus}
        onBlur={handleLeave}
        className="tooltip-trigger"
      >
        {children}
      </span>

      {isVisible &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            className={`tooltip tooltip-${actualPlacement} ${className}`}
            style={{
              top: position.top,
              left: position.left,
              ...(position.arrow != null ? { '--tooltip-arrow': `${position.arrow}px` } : {}),
            } as CSSProperties}
            role="tooltip"
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
};

Tooltip.displayName = 'Tooltip';
