import { useState, useEffect, useRef, forwardRef, useId, type InputHTMLAttributes, type MutableRefObject, type ChangeEvent } from 'react';
import clsx from 'clsx';
import "../styles/checkbox.css";
import { Checkmark } from './Checkmark';

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, id, onChange, checked: controlledCheckedProp, ...props }, forwardedRef) => {
    const uniqueId = id || useId();

    const internalInputRef = useRef<HTMLInputElement>(null);

    const [isIconVisible, setIsIconVisible] = useState(false);

    const setRefs = (node: HTMLInputElement | null) => {
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        (forwardedRef as MutableRefObject<HTMLInputElement | null>).current = node;
      }
      internalInputRef.current = node;
    };

    useEffect(() => {
      if (controlledCheckedProp !== undefined) {
        setIsIconVisible(controlledCheckedProp);
      } else if (internalInputRef.current) {
        setIsIconVisible(internalInputRef.current.checked);
      }
    }, [controlledCheckedProp]); // Re-run if the controlled `checked` prop changes.

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      // Controlled: the tick follows the `checked` prop only. A parent that opens
      // a confirm box instead of flipping its state must keep the tick showing.
      if (controlledCheckedProp === undefined) setIsIconVisible(event.target.checked);

      onChange?.(event);
    };

    return (
      <>
        {/* Hidden native checkbox */}
        <input
          id={uniqueId}
          type="checkbox"
          className="checkbox-hidden checkbox-peer"
          ref={setRefs} // Use our combined ref setter
          checked={controlledCheckedProp}
          onChange={handleChange}
          {...props}
        />
        {/* Custom styled checkbox visual */}
        <div
          className={clsx(
           'checkbox-box',
            className
          )}

          onClick={(e) => {
            if (internalInputRef.current) {
              if (internalInputRef.current.disabled) {
                e.preventDefault();
                return;
              }
              // Prevent label from also toggling the input (double-toggle)
              e.preventDefault();
              internalInputRef.current.click();
              internalInputRef.current.focus();
            }
          }}
        >
          {/* Checkmark icon, visible based on the isIconVisible state */}
          {/*{isIconVisible && (*/}
          {/*  <Check className="w-3 h-3 text-primary-contrast"/>*/}
          {/*)}*/}
          {(controlledCheckedProp !== undefined ? !!controlledCheckedProp : isIconVisible) && (
            <Checkmark className="checkbox-mark"/>
          )}
        </div>
      </>
    );
  }
);

Checkbox.displayName = 'Checkbox';