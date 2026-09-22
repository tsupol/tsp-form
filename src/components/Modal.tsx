import { CSSProperties, useEffect, useRef, useState, type ReactNode, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import "../styles/modal.css";
import { useModal, useModalContext } from '../context/ModalContext';

type ModalProps = {
  id?: string;
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  maxWidth?: CSSProperties['maxWidth'];
  maxHeight?: CSSProperties['maxHeight'];
  style?: CSSProperties;
};

export const Modal = ({
  id,
  open,
  onClose,
  children,
  className = '',
  ariaLabel,
  width,
  height,
  maxWidth,
  maxHeight,
  style
}: ModalProps) => {
  const autoId = useId();
  const modalId = id ?? autoId;
  const modalHook = useModal(modalId);
  const { registerOnClose, unregisterOnClose, closeModal } = useModalContext();
  const { isOpen, isTop, zIndex } = modalHook;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    registerOnClose(modalId, () => onCloseRef.current?.());
    return () => unregisterOnClose(modalId);
  }, [modalId, registerOnClose, unregisterOnClose]);
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(false);
  const mountNodeRef = useRef<HTMLElement | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);
  const mouseDownTargetRef = useRef<EventTarget | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Create mount node
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const el = document.createElement('div');
    el.setAttribute('data-modal-mount', modalId);
    document.body.appendChild(el);
    mountNodeRef.current = el;

    return () => {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    };
  }, [modalId]);

  // Sync open state with modal context. This reconciles the stack to the
  // `open` prop on every run (not only when the prop changes), so a Modal that
  // mounts with `open` already true still joins the stack, and StrictMode's
  // mount → unmount → mount replay lands in the right state.
  useEffect(() => {
    if (open && !isOpen) {
      modalHook.open();
    } else if (!open && isOpen) {
      modalHook.close();
    }
  }, [open, isOpen, modalHook.open, modalHook.close]);

  // Leave the stack on unmount. Without this, a Modal torn down while open
  // (parent re-keyed, route change, conditional render flipped) leaves its id
  // on the stack forever: the shared backdrop stays up at full opacity over a
  // page with no dialog on it, and nothing can dismiss it.
  useEffect(() => {
    return () => closeModal(modalId);
  }, [modalId, closeModal]);

  // Detect isOpen transition during render so closing is set before shouldRender check
  if (prevIsOpenRef.current && !isOpen && !closing) {
    setClosing(true);
    setVisible(false);
  }
  prevIsOpenRef.current = isOpen;

  // Trigger enter animation: flip visible on next frame so browser paints base state first
  useEffect(() => {
    if (isOpen) {
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isOpen]);

  // Handle exit animation completion
  useEffect(() => {
    if (!closing) return;

    const panel = panelRef.current;

    const finish = () => {
      if (closingTimeoutRef.current) {
        clearTimeout(closingTimeoutRef.current);
        closingTimeoutRef.current = null;
      }
      setClosing(false);
    };

    // Listen for transitionend on the panel
    if (panel) {
      const handleTransitionEnd = (e: TransitionEvent) => {
        if (e.target === panel) {
          finish();
        }
      };
      panel.addEventListener('transitionend', handleTransitionEnd);

      // Safety timeout in case transitionend doesn't fire
      closingTimeoutRef.current = setTimeout(finish, 200);

      return () => {
        panel.removeEventListener('transitionend', handleTransitionEnd);
        if (closingTimeoutRef.current) {
          clearTimeout(closingTimeoutRef.current);
          closingTimeoutRef.current = null;
        }
      };
    } else {
      // No panel ref, just unmount immediately
      setClosing(false);
    }
  }, [closing]);

  // Track mousedown target to prevent closing when selecting text
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    mouseDownTargetRef.current = event.target;
  }, []);

  // Handle backdrop click on the modal layer
  const handleLayerClick = useCallback((event: React.MouseEvent) => {
    // Only close if this is the top modal, clicking the layer (not the panel),
    // and both mousedown and mouseup happened on the backdrop
    if (
      event.target === event.currentTarget &&
      mouseDownTargetRef.current === event.currentTarget &&
      isTop
    ) {
      onClose?.();
    }
    // Reset after handling click
    mouseDownTargetRef.current = null;
  }, [isTop, onClose]);

  // Prevent closing when clicking inside modal panel
  const handleModalClick = useCallback((event: React.MouseEvent) => {
    event.stopPropagation();
  }, []);

  const shouldRender = isOpen || closing;
  if (!mountNodeRef.current || !shouldRender) return null;

  const panelStyle: CSSProperties = {
    width,
    height,
    maxWidth,
    maxHeight,
    ...style
  };

  return createPortal(
    <div
      className="modal-layer"
      style={{ zIndex }}
      data-open={visible ? 'true' : 'false'}
      data-top={isTop ? 'true' : 'false'}
      data-modal-id={modalId}
      onMouseDown={handleMouseDown}
      onClick={handleLayerClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`modal-panel ${className}`.trim()}
        style={panelStyle}
        tabIndex={-1}
        onClick={handleModalClick}
      >
        {children}
      </div>
    </div>,
    mountNodeRef.current
  );
};

