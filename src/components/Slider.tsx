import { forwardRef, InputHTMLAttributes, ReactNode, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import clsx from 'clsx';
import '../styles/slider.css';

export type SliderMark = number | { value: number; label?: ReactNode };

export type SliderProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value' | 'min' | 'max' | 'step'> & {
  value?: number;
  onChange?: (value: number) => void;
  /** Fires once when the finger or mouse lets go, and after a tap, a key press or a − / + press. */
  onChangeEnd?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  showValue?: boolean;
  showMinMax?: boolean;
  /** Bubble above the thumb while it is held, because the finger hides the thumb. */
  showBubble?: boolean;
  /** How the value reads in the bubble and the value label. */
  formatValue?: (value: number) => ReactNode;
  /** − and + buttons at the ends: one step per tap, repeats while held. */
  showSteppers?: boolean;
  /** Values the thumb sticks to, drawn as ticks. A mark with a label also gets a label under the track. */
  marks?: SliderMark[];
  scale?: 'sm' | 'md' | 'lg';
  error?: boolean;
};

// ── How a finger maps to a value ─────────────────────────────────────────────
// All distances are CSS px, speeds are px/ms. Only touch uses the gain and the
// lift-off fix: a mouse is precise on its own, so its thumb stays under the cursor.

/** A finger moving slowly travels this far per step, whatever the range is.
 *  Sets the lowest gain: gain = pxPerStep / FINE_PX_PER_STEP, never above 1. */
const FINE_PX_PER_STEP = 16;
const MIN_GAIN = 0.08;
/** Finger speed below SLOW gets the lowest gain, above FAST the thumb moves 1:1. */
const SPEED_SLOW = 0.06;
const SPEED_FAST = 0.4;
/** How quickly the measured speed follows the finger. */
const SPEED_SMOOTHING_MS = 50;
/** How quickly a fast finger pulls the thumb back under itself. */
const CATCH_UP_MS = 120;
/** Finger movement before a press counts as a drag. */
const SLOP_PX = 4;
/** Half the 44px minimum touch target: a press this close to the thumb grabs it. */
const GRAB_RADIUS_PX = 22;
/** Extra travel past the halfway point between two steps, so a resting finger can't flicker between them. */
const HYSTERESIS_PX = 3;
/** Finger distance at which a mark catches the thumb, and at which it lets go. */
const MARK_CATCH_PX = 12;
const MARK_RELEASE_PX = 16;
/** A tap this close to a mark lands on the mark. */
const MARK_TAP_PX = 22;
/** A lifting finger rolls and shifts its contact point, so the value at release is
 *  the one from this long before. Too short for anyone to have read a newer value. */
const LIFT_OFF_MS = 70;
const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 80;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (lo: number, hi: number, v: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
const decimalsOf = (n: number) => (String(n).split('.')[1] ?? '').length;
const markValue = (m: SliderMark) => (typeof m === 'number' ? m : m.value);

/** The legal value nearest `raw`, same rule as a native range input: min + k × step, not above max. */
function snapToStep(raw: number, min: number, max: number, step: number) {
  const lastK = Math.floor((max - min) / step + 1e-9);
  const k = clamp(Math.round((raw - min) / step), 0, lastK);
  return Number((min + k * step).toFixed(Math.max(decimalsOf(step), decimalsOf(min))));
}

type Gesture = {
  kind: 'touch' | 'mouse';
  touchId: number;
  phase: 'pending' | 'drag';
  startX: number;
  startY: number;
  startValue: number;
  moved: boolean;
  onThumb: boolean;
  left: number;
  thumb: number;
  travel: number;
  /** Thumb position along the travel. Fractional, so slow fingers add up across events. */
  pos: number;
  /** Finger offset from the thumb's centre at the moment it was grabbed. */
  grab: number;
  lastX: number;
  lastT: number;
  speed: number;
  stuck: number | null;
  samples: { t: number; value: number }[];
};

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      className,
      value = 0,
      onChange,
      onChangeEnd,
      min = 0,
      max = 100,
      step = 1,
      showValue = false,
      showMinMax = false,
      showBubble = false,
      formatValue,
      showSteppers = false,
      marks,
      scale = 'md',
      disabled = false,
      error = false,
      ...rest
    },
    ref
  ) => {
    const [active, setActive] = useState(false);
    const hitRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const thumbRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const gestureRef = useRef<Gesture | null>(null);
    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    const range = max - min;
    const fraction = range > 0 ? clamp((value - min) / range, 0, 1) : 0;
    const markValues = (marks ?? []).map(markValue).filter((m) => m >= min && m <= max);

    // Touch listeners are attached once, so everything they read lives in a ref.
    const latest = useRef({ value, min, max, step, range, disabled, markValues, onChange, onChangeEnd });
    latest.current = { value, min, max, step, range, disabled, markValues, onChange, onChangeEnd };

    const emit = useCallback((next: number) => {
      if (next === latest.current.value) return;
      latest.current.value = next;
      latest.current.onChange?.(next);
    }, []);

    /** Thumb position → value: marks first, then the nearest step with hysteresis. */
    const resolve = useCallback((g: Gesture, gain: number) => {
      const { min, max, step, range, value, markValues } = latest.current;
      const pxPerValue = g.travel / range;
      const raw = min + g.pos / pxPerValue;

      if (g.stuck != null && Math.abs(raw - g.stuck) * pxPerValue > MARK_RELEASE_PX * gain) g.stuck = null;
      if (g.stuck == null) {
        const near = markValues.find((m) => Math.abs(raw - m) * pxPerValue <= MARK_CATCH_PX * gain);
        if (near != null) g.stuck = near;
      }
      if (g.stuck != null) return g.stuck;

      const margin = Math.min(0.25, HYSTERESIS_PX / (pxPerValue * step));
      if (Math.abs(raw - value) < step * (0.5 + margin)) return value;
      return snapToStep(raw, min, max, step);
    }, []);

    const beginGesture = useCallback((kind: Gesture['kind'], touchId: number, x: number, y: number, t: number) => {
      const track = trackRef.current;
      const { value, min, range, disabled } = latest.current;
      if (!track || disabled || range <= 0) return null;
      const rect = track.getBoundingClientRect();
      const thumb = thumbRef.current?.offsetWidth ?? 0;
      const travel = rect.width - thumb;
      if (travel <= 0) return null;
      const pos = clamp((value - min) / range, 0, 1) * travel;
      const fingerPos = x - rect.left - thumb / 2;
      const grabRadius = kind === 'touch' ? Math.max(GRAB_RADIUS_PX, thumb / 2) : thumb / 2;
      const onThumb = Math.abs(fingerPos - pos) <= grabRadius;
      const g: Gesture = {
        kind, touchId, phase: 'pending', startX: x, startY: y, startValue: value, moved: false, onThumb,
        left: rect.left, thumb, travel, pos,
        grab: onThumb ? fingerPos - pos : 0,
        lastX: x, lastT: t, speed: 0, stuck: null, samples: [{ t, value }],
      };
      gestureRef.current = g;
      return g;
    }, []);

    /** The press turned into a drag. A press away from the thumb brings the thumb to the finger. */
    const startDrag = useCallback((g: Gesture, x: number, t: number) => {
      g.phase = 'drag';
      g.moved = true;
      g.lastX = x;
      g.lastT = t;
      if (!g.onThumb) {
        g.pos = clamp(x - g.left - g.thumb / 2, 0, g.travel);
        emit(resolve(g, 1));
      }
      setActive(true);
    }, [emit, resolve]);

    const dragTo = useCallback((g: Gesture, x: number, t: number) => {
      const dx = x - g.lastX;
      const dt = Math.max(1, t - g.lastT);
      const target = clamp(x - g.left - g.thumb / 2 - g.grab, 0, g.travel);
      let gain = 1;

      if (g.kind === 'mouse') {
        g.pos = target;
      } else {
        g.speed += (Math.abs(dx) / dt - g.speed) * (1 - Math.exp(-dt / SPEED_SMOOTHING_MS));
        const fast = smoothstep(SPEED_SLOW, SPEED_FAST, g.speed);
        const { step, range } = latest.current;
        const lowest = clamp((g.travel / (range / step)) / FINE_PX_PER_STEP, MIN_GAIN, 1);
        gain = lowest + (1 - lowest) * fast;
        g.pos += dx * gain;
        // Slow fingers leave the thumb behind on purpose. Only a fast finger,
        // already not aiming at one step, pulls it back underneath.
        g.pos += (target - g.pos) * fast * (1 - Math.exp(-dt / CATCH_UP_MS));
        g.pos = clamp(g.pos, 0, g.travel);
      }

      g.lastX = x;
      g.lastT = t;
      const next = resolve(g, gain);
      g.samples.push({ t, value: next });
      if (g.samples.length > 32) g.samples.shift();
      emit(next);
    }, [emit, resolve]);

    const finishGesture = useCallback((g: Gesture, x: number, t: number) => {
      gestureRef.current = null;
      setActive(false);
      if (g.phase === 'pending') {
        // A tap. Pressing the thumb without moving it changes nothing.
        if (g.onThumb) return;
        const { min, max, step, range, markValues } = latest.current;
        const pxPerValue = g.travel / range;
        const raw = min + (x - g.left - g.thumb / 2) / pxPerValue;
        const nearest = markValues.reduce<number | null>(
          (best, m) => (best == null || Math.abs(raw - m) < Math.abs(raw - best) ? m : best), null);
        const landed = nearest != null && Math.abs(raw - nearest) * pxPerValue <= MARK_TAP_PX
          ? nearest
          : snapToStep(raw, min, max, step);
        emit(landed);
        latest.current.onChangeEnd?.(landed);
        return;
      }
      if (g.kind === 'touch' && g.speed < SPEED_FAST) {
        const settled = [...g.samples].reverse().find((s) => s.t <= t - LIFT_OFF_MS);
        if (settled) emit(settled.value);
      }
      latest.current.onChangeEnd?.(latest.current.value);
    }, [emit]);

    /** The system took the gesture away, so nothing the user chose happened. */
    const cancelGesture = useCallback((g: Gesture) => {
      gestureRef.current = null;
      setActive(false);
      if (g.moved) emit(g.startValue);
    }, [emit]);

    // Touch goes through touch events, not pointer events: iOS Safari cancels a
    // pointer drag on `touch-action: pan-y` unless the finger stays very straight,
    // and only a non-passive touchmove can stop the page scrolling under the thumb.
    // React attaches its own touch listeners as passive.
    useEffect(() => {
      const hit = hitRef.current;
      if (!hit) return;

      const ownTouch = (e: TouchEvent, g: Gesture | null) => {
        if (!g || g.kind !== 'touch') return null;
        return Array.from(e.changedTouches).find((touch) => touch.identifier === g.touchId) ?? null;
      };

      const onTouchStart = (e: TouchEvent) => {
        if (gestureRef.current || e.touches.length > 1) return;
        const touch = e.changedTouches[0];
        const g = beginGesture('touch', touch.identifier, touch.clientX, touch.clientY, e.timeStamp);
        if (g?.onThumb) setActive(true);
      };
      const onTouchMove = (e: TouchEvent) => {
        const g = gestureRef.current;
        const touch = ownTouch(e, g);
        if (!g || !touch) return;
        if (g.phase === 'pending') {
          const dx = touch.clientX - g.startX;
          const dy = touch.clientY - g.startY;
          if (Math.abs(dy) > Math.abs(dx)) {
            // A vertical swipe that began on the slider is a page scroll.
            gestureRef.current = null;
            setActive(false);
            return;
          }
          // Decided on the first move: iOS won't let a later one stop the scroll.
          if (e.cancelable) e.preventDefault();
          if (Math.hypot(dx, dy) >= SLOP_PX) startDrag(g, touch.clientX, e.timeStamp);
          return;
        }
        if (e.cancelable) e.preventDefault();
        dragTo(g, touch.clientX, e.timeStamp);
      };
      const onTouchEnd = (e: TouchEvent) => {
        const g = gestureRef.current;
        const touch = ownTouch(e, g);
        if (g && touch) finishGesture(g, touch.clientX, e.timeStamp);
      };
      const onTouchCancel = (e: TouchEvent) => {
        const g = gestureRef.current;
        if (g && ownTouch(e, g)) cancelGesture(g);
      };

      hit.addEventListener('touchstart', onTouchStart, { passive: true });
      hit.addEventListener('touchmove', onTouchMove, { passive: false });
      hit.addEventListener('touchend', onTouchEnd);
      hit.addEventListener('touchcancel', onTouchCancel);
      return () => {
        hit.removeEventListener('touchstart', onTouchStart);
        hit.removeEventListener('touchmove', onTouchMove);
        hit.removeEventListener('touchend', onTouchEnd);
        hit.removeEventListener('touchcancel', onTouchCancel);
      };
    }, [beginGesture, cancelGesture, dragTo, finishGesture, startDrag]);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const g = beginGesture('mouse', -1, e.clientX, e.clientY, e.timeStamp);
      if (!g) return;
      e.preventDefault(); // keeps the press from selecting nearby text
      inputRef.current?.focus({ preventScroll: true });
      e.currentTarget.setPointerCapture(e.pointerId);
      startDrag(g, e.clientX, e.timeStamp);
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const g = gestureRef.current;
      if (g?.kind === 'mouse') dragTo(g, e.clientX, e.timeStamp);
    };
    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      const g = gestureRef.current;
      if (g?.kind === 'mouse') finishGesture(g, e.clientX, e.timeStamp);
    };
    const onPointerCancel = () => {
      const g = gestureRef.current;
      if (g?.kind === 'mouse') cancelGesture(g);
    };

    // A control disabled mid-drag must not keep following the finger.
    useEffect(() => {
      if (disabled && gestureRef.current) {
        gestureRef.current = null;
        setActive(false);
      }
    }, [disabled]);

    const nudge = useCallback((direction: 1 | -1) => {
      const { value, min, max, step } = latest.current;
      const next = snapToStep(value + direction * step, min, max, step);
      emit(next);
      return next;
    }, [emit]);

    // A tap is the button's click, so a scroll that starts on the button changes
    // nothing. Holding repeats, and the click that follows a hold is ignored.
    const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const held = useRef(false);
    const stopHold = useCallback(() => {
      if (holdTimer.current != null) clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }, []);
    useEffect(() => stopHold, [stopHold]);

    const stepperProps = (direction: 1 | -1) => {
      const repeat = () => {
        held.current = true;
        const before = latest.current.value;
        if (nudge(direction) === before) {
          stopHold();
          return;
        }
        holdTimer.current = setTimeout(repeat, HOLD_REPEAT_MS);
      };
      const release = () => {
        stopHold();
        if (held.current) latest.current.onChangeEnd?.(latest.current.value);
      };
      return {
        type: 'button' as const,
        className: 'slider-stepper',
        disabled: disabled || (direction > 0 ? value >= max : value <= min),
        onPointerDown: (e: React.PointerEvent) => {
          if (e.button !== 0) return;
          held.current = false;
          holdTimer.current = setTimeout(repeat, HOLD_DELAY_MS);
        },
        onPointerUp: release,
        onPointerLeave: release,
        onPointerCancel: release,
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        onClick: () => {
          if (held.current) {
            held.current = false;
            return;
          }
          const next = nudge(direction);
          latest.current.onChangeEnd?.(next);
        },
      };
    };

    const shown = formatValue ? formatValue(value) : value;

    return (
      <div
        className={clsx(
          'slider-wrapper',
          `slider-${scale}`,
          {
            'slider-disabled': disabled,
            'slider-dragging': active,
            'slider-error': error,
          },
          className
        )}
      >
        {showSteppers && (
          <button {...stepperProps(-1)} aria-label="Decrease">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        )}
        {showMinMax && (
          <span className="slider-min-max-label">{min}</span>
        )}
        <div
          ref={hitRef}
          className="slider-container"
          style={{ '--slider-fraction': fraction } as React.CSSProperties}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <div ref={trackRef} className="slider-track">
            <input
              ref={inputRef}
              type="range"
              className="slider-input"
              value={value}
              onChange={(e) => {
                const next = Number(e.target.value);
                emit(next);
                latest.current.onChangeEnd?.(next);
              }}
              min={min}
              max={max}
              step={step}
              disabled={disabled}
              {...rest}
            />
            <div className="slider-track-fill" />
            {markValues.map((m) => (
              <span
                key={m}
                className={clsx('slider-tick', { 'slider-tick-passed': m <= value })}
                style={{ '--slider-at': (m - min) / range } as React.CSSProperties}
              />
            ))}
            <div ref={thumbRef} className="slider-thumb">
              {showBubble && (
                <output className="slider-bubble" aria-hidden="true">{shown}</output>
              )}
            </div>
          </div>
          {marks?.some((m) => typeof m !== 'number' && m.label != null) && (
            <div className="slider-mark-labels" aria-hidden="true">
              {marks.map((m) => (typeof m === 'number' || m.label == null || m.value < min || m.value > max ? null : (
                <span
                  key={m.value}
                  className={clsx('slider-mark-label', { 'slider-mark-label-active': m.value === value })}
                  style={{ '--slider-at': (m.value - min) / range } as React.CSSProperties}
                >
                  {m.label}
                </span>
              )))}
            </div>
          )}
        </div>
        {showMinMax && (
          <span className="slider-min-max-label">{max}</span>
        )}
        {showValue && (
          <span className="slider-value-label">{shown}</span>
        )}
        {showSteppers && (
          <button {...stepperProps(1)} aria-label="Increase">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        )}
      </div>
    );
  }
);

Slider.displayName = 'Slider';
