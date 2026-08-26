import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import '../styles/sheet.css';

/**
 * A bottom sheet you drag between snap points — the Maps/Apple pattern.
 *
 * Unlike `Drawer`, this is NOT a modal by default: no portal, no ModalContext,
 * and nothing over the content, so whatever sits behind it (a video, a map)
 * stays live and touchable while the sheet is up — which is the point, since a
 * sheet usually describes the thing behind it. Pass `scrim` when the content
 * behind should instead be blocked, and a tap on it collapses the sheet.
 *
 * It is `position: absolute`, so it fills the nearest positioned ancestor
 * rather than the viewport — put it inside the panel it belongs to and it stays
 * inside that panel's bounds.
 *
 * Snap points are fractions of the *container* height, smallest first. The
 * lowest one is the resting peek — pass `0` for a sheet that can be swiped
 * away entirely.
 */

export type SheetHandle = {
  /** Snap to a point by index (clamped). */
  snapTo: (index: number) => void;
};

export type SheetProps = {
  children: ReactNode;
  /**
   * Fractions of the container height, ascending. `0.12` is a peek strip,
   * `1` is full height. Defaults to a peek plus a two-thirds expansion.
   */
  snapPoints?: number[];
  /** Snap index when uncontrolled. */
  defaultSnap?: number;
  /** Snap index — pass with `onSnapChange` to control the sheet. */
  snap?: number;
  onSnapChange?: (index: number) => void;
  /**
   * Content shown only at the lowest snap point, in place of `children` —
   * a one-line summary for the collapsed strip.
   */
  peek?: ReactNode;
  /** Hide the grab handle. The whole header stays draggable regardless. */
  showHandle?: boolean;
  /**
   * Dim and block the content behind while the sheet is above its lowest snap
   * point, and collapse it when that area is tapped. Off by default — a sheet
   * normally annotates live content rather than covering it.
   */
  scrim?: boolean;
  /**
   * Also start a drag from the body, not just the header. Off by default:
   * a scrollable body needs its own vertical gestures.
   */
  dragFromBody?: boolean;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
  ref?: Ref<SheetHandle>;
};

/** Past this speed the flick direction wins over the nearest snap point. */
const VELOCITY_THRESHOLD = 0.4; // px per ms
/** Movement under this is a tap on the handle, not a drag. */
const TAP_SLOP = 4; // px
/** Velocity is measured over this trailing slice of the gesture, not all of it. */
const VELOCITY_WINDOW_MS = 100;

export const Sheet = ({
  children,
  snapPoints = [0.14, 0.66],
  defaultSnap = 0,
  snap,
  onSnapChange,
  peek,
  showHandle = true,
  scrim = false,
  dragFromBody = false,
  className,
  style,
  ariaLabel,
  ref,
}: SheetProps) => {
  const points = normalizePoints(snapPoints);
  const controlled = snap != null;

  const [uncontrolledSnap, setUncontrolledSnap] = useState(() =>
    clampIndex(defaultSnap, points.length),
  );
  const snapIndex = clampIndex(controlled ? snap! : uncontrolledSnap, points.length);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  // Intrinsic height of the grab handle + peek row. A snap point is a fraction
  // of the container, which on a short container can resolve to less than the
  // header needs — and the sheet clips, so the handle is squeezed and the peek
  // text wraps. The lowest point is floored at this instead.
  const [headerH, setHeaderH] = useState(0);
  // Container height in px. Measured, because the snap points are fractions of
  // it and a sheet inside a flex panel has no height until layout runs.
  const [containerH, setContainerH] = useState(0);
  // Live drag offset in px, or null when settled. While dragging the sheet is
  // driven from here and transitions are off, so it tracks the finger exactly.
  const [dragH, setDragH] = useState<number | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startH: number;
    /**
     * Height the finger is asking for, before clamping to the snap range. Past
     * the ends the sheet stops moving but the gesture keeps going, and it is
     * the intent — not the clamped position — that says where to land.
     */
    intentH: number;
    /** Trailing [time, y] samples; velocity is measured across this window. */
    samples: { t: number; y: number }[];
    moved: boolean;
  } | null>(null);
  // A drag ends on pointerup, and the click that follows would then be read as
  // a tap on the handle and cycle the sheet a second time.
  const suppressClickRef = useRef(false);

  const commitSnap = useCallback(
    (index: number) => {
      const next = clampIndex(index, points.length);
      if (!controlled) setUncontrolledSnap(next);
      onSnapChange?.(next);
    },
    [controlled, onSnapChange, points.length],
  );

  useImperativeHandle(ref, () => ({ snapTo: commitSnap }), [commitSnap]);

  // The container is the offset parent, so its height is what the fractions
  // mean. ResizeObserver rather than a resize listener: a phone rotating and a
  // flex sibling growing both change it, and only one of those is a window
  // event.
  useLayoutEffect(() => {
    const el = rootRef.current?.parentElement;
    if (!el) return;
    const measure = () => {
      // Round down: a fractional container height makes the settled height land
      // a hair under the snap fraction, which reads as a 1px gap at the bottom.
      const h = Math.floor(el.getBoundingClientRect().height);
      setContainerH((prev) => (prev === h ? prev : h));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    // Observe the sheet as well as the container: a container sized in `dvh`
    // or by a flex parent can settle a frame after mount, and on a phone the
    // address bar collapsing resizes it again mid-scroll.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, []);

  // The header's natural height, measured from its content rather than assumed:
  // a peek row is whatever the caller puts in it. scrollHeight, not the rect —
  // the rect is the clipped height once the sheet is shorter than the header,
  // which is exactly the case this floor exists to prevent.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const measure = () => {
      // Sum the children rather than read the header's own height: the peek is
      // display:none while expanded, so the header measures short there, and a
      // floor taken from it would collapse to the bare grab handle. Children
      // are measured with their own natural heights, whichever is showing.
      const cs = getComputedStyle(el);
      let content = 0;
      for (const child of Array.from(el.children) as HTMLElement[]) {
        // scrollHeight, not offsetHeight: the peek is collapsed to height 0
        // while the sheet is expanded, and its natural height is the point.
        content += Math.max(child.offsetHeight, child.scrollHeight);
      }
      const gap = parseFloat(cs.rowGap) || 0;
      const h = Math.ceil(
        content +
          (el.children.length > 1 ? gap * (el.children.length - 1) : 0) +
          parseFloat(cs.paddingTop) +
          parseFloat(cs.paddingBottom),
      );
      setHeaderH((prev) => (prev === h ? prev : h));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [peek, showHandle]);

  /**
   * Pixel height of a snap point. Every point except a deliberate zero is
   * floored at the header height: a fraction that lands under it would clip the
   * handle and wrap the peek text, which is a short container (phone with
   * browser chrome) rather than a bad snap point. Zero stays zero — that is the
   * caller asking for a sheet that dismisses entirely.
   */
  const pointHeight = (fraction: number) => {
    const px = containerH * fraction;
    return fraction === 0 ? 0 : Math.max(px, headerH);
  };

  const settledH = pointHeight(points[snapIndex]);
  const height = dragH ?? settledH;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Mouse: ignore anything but the primary button. Touch/pen always pass.
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Capture AFTER arming the drag, and never let it kill the gesture: on real
    // devices setPointerCapture throws NotFoundError when the pointer is
    // already gone by the time the handler runs, and with the capture call
    // first the throw aborted the handler before dragRef was set — leaving the
    // sheet completely undraggable. Touch has implicit capture on the target
    // anyway, so a failed explicit capture still drags fine.
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startH: height,
      intentH: height,
      samples: [{ t: e.timeStamp, y: e.clientY }],
      moved: false,
    };
    setDragH(height);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer already inactive — the drag still runs on bubbled events.
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    d.samples.push({ t: e.timeStamp, y: e.clientY });
    // Keep only the recent tail: a flick at the end of a long slow drag is
    // still a flick, and averaging over the whole gesture would hide it.
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > VELOCITY_WINDOW_MS) {
      d.samples.shift();
    }
    if (Math.abs(e.clientY - d.startY) > TAP_SLOP) d.moved = true;
    d.intentH = d.startH + (d.startY - e.clientY);
    const min = pointHeight(points[0]);
    const max = pointHeight(points[points.length - 1]);
    setDragH(clamp(d.intentH, min, max));
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragH(null);
    // Under the slop threshold this was a tap, not a drag — leave the snap
    // alone and let the click handler cycle it.
    if (!d.moved) return;
    suppressClickRef.current = true;
    if (containerH <= 0) return;

    // Velocity across the trailing window. Downward shrinks the sheet, so
    // invert: positive means growing.
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = last.t - first.t;
    const velocity = dt > 0 ? (first.y - last.y) / dt : 0;

    // Snap against what the finger asked for, not where the sheet stopped.
    // Dragging past the bottom pins the sheet at its lowest point while the
    // gesture keeps going, and measuring the clamped position there reads a
    // full swipe-away as "nearest to whatever point it is resting on".
    const target = d.intentH;

    // A flick is a *short* fast gesture: it means "next point this way" when the
    // sheet barely moved. A long fast swipe is not a flick — the finger already
    // said where to go, and stepping one point would strand a full swipe-away
    // one stop short of the bottom.
    const settledTarget = nearestIndex(target, points.map(pointHeight));
    const flicked =
      Math.abs(velocity) >= VELOCITY_THRESHOLD && settledTarget === snapIndex;
    if (flicked) {
      commitSnap(snapIndex + (velocity > 0 ? 1 : -1));
      return;
    }
    commitSnap(settledTarget);
  };

  // Escape collapses to the lowest point — the sheet is not modal, so it never
  // traps focus, but a keyboard user still needs a way back down.
  useEffect(() => {
    if (snapIndex === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') commitSnap(0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snapIndex, commitSnap]);

  const collapsed = snapIndex === 0;
  // The peek/body swap follows the LIVE height, not the settled snap point. A
  // drag that never lifts the sheet off its floor — pulling down on a
  // non-dismissible peek — must not flash the body through the strip, and a
  // drag that does lift it should reveal the body once there is room to show
  // it. Tying this to "is a finger down" did the former; this does the latter.
  const atPeek = height <= pointHeight(points[0]) + 8;
  const dragging = dragH != null;
  const dragHandlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };

  return (
    <>
      {/* Only above the lowest point: at rest the sheet must never block the
          content it is annotating. */}
      {scrim && !collapsed && (
        <div
          className="sheet-scrim"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => commitSnap(0)}
          aria-hidden
        />
      )}
    <div
      ref={rootRef}
      role="dialog"
      aria-label={ariaLabel}
      className={clsx('sheet', dragging && 'sheet-dragging', className)}
      data-snap={snapIndex}
      data-collapsed={atPeek ? 'true' : undefined}
      // Percentage fallback until the container is measured. Omitting the
      // height entirely would let the sheet size to its own content, which
      // renders the whole expanded body at the collapsed snap point — the
      // symptom being a peek strip with the full grid spilling out of it.
      style={{
        height: containerH ? height : `${points[snapIndex] * 100}%`,
        minHeight: points[snapIndex] === 0 ? undefined : headerH || undefined,
        ...style,
      }}
    >
      <div
        ref={headerRef}
        className="sheet-header"
        {...dragHandlers}
        onClick={() => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          // Tapping the handle is the no-gesture way through the snap points:
          // up one, and back to the bottom from the top.
          if (dragRef.current) return;
          commitSnap(snapIndex === points.length - 1 ? 0 : snapIndex + 1);
        }}
      >
        {showHandle && <div className="sheet-grab" aria-hidden />}
        {/* Always mounted, hidden by CSS when expanded. Unmounting it would make
            the header's height depend on the snap point, and the floor derived
            from it would collapse to the bare handle. */}
        {peek != null && <div className="sheet-peek">{peek}</div>}
      </div>
      <div
        className="sheet-body better-scroll"
        {...(dragFromBody ? dragHandlers : null)}
        // Collapsed, the body is behind the peek strip and must not eat taps
        // meant for the video underneath.
        inert={atPeek && peek != null ? true : undefined}
      >
        {children}
      </div>
    </div>
    </>
  );
};

/** Ascending, de-duplicated, clamped to 0..1 — the drag maths assumes all three. */
function normalizePoints(input: number[]): number[] {
  const cleaned = input
    .filter((p) => Number.isFinite(p))
    .map((p) => clamp(p, 0, 1))
    .sort((a, b) => a - b)
    .filter((p, i, arr) => i === 0 || p !== arr[i - 1]);
  return cleaned.length > 0 ? cleaned : [0.14, 0.66];
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function clampIndex(i: number, len: number) {
  return Math.min(len - 1, Math.max(0, Math.round(i) || 0));
}

/** Index of whichever value in `points` is closest to `value` (same units). */
function nearestIndex(value: number, points: number[]) {
  let best = 0;
  let bestDist = Infinity;
  points.forEach((p, i) => {
    const d = Math.abs(p - value);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}
