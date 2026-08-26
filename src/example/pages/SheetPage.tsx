import { useRef, useState } from 'react';
import { ArrowRightFromLine } from 'lucide-react';
import { Sheet, type SheetHandle } from '../../components/Sheet';
import { MobileHeader } from '../../components/MobileHeader';
import { Button } from '../../components/Button';

/**
 * Sheet playground.
 *
 * The demo fills the screen rather than sitting in a card partway down the
 * page: a sheet is swiped from the bottom of the screen with a thumb, so a demo
 * you have to scroll to — with the sheet's own snap points measured against a
 * box floating mid-page — tests nothing you actually ship. The notes live inside
 * the sheet, which is where they are read.
 *
 * The container is sized in `dvh` rather than `h-full`: the example's component
 * layout wraps pages in auto-height divs, so a percentage height resolves
 * against nothing and collapses the box — and the sheet's snap points are
 * fractions of that box. `dvh` also tracks the mobile address bar collapsing,
 * which is exactly when a bottom sheet must stay put.
 *
 * The page hosts the nav toggle in a `MobileHeader` instead of letting
 * SideMenu float it over the content: collapsed, that floating button lands on
 * the page's own top-left corner and sits across the title. Mounting a
 * MobileHeader sets `body[data-mobile-header]`, which hides the floating one.
 */

const STATS = [
  { label: 'X-factor', value: '63.0°', sub: 'at 2.05s' },
  { label: 'Shoulder turn', value: '89.4°' },
  { label: 'Hip turn', value: '26.3°' },
  { label: 'Shoulder finish', value: '152.1°', sub: 'at 3.40s' },
  { label: 'Spine tilt (address)', value: '36.2°' },
  { label: 'Spine tilt (top)', value: '41.7°' },
];

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="border border-line rounded-lg p-3 min-w-0">
    <div className="text-small text-subtle truncate">{label}</div>
    <div className="heading-3 tabular-nums">{value}</div>
    {sub && <div className="text-small text-subtler tabular-nums">{sub}</div>}
  </div>
);

export const SheetPage = () => {
  const [snap, setSnap] = useState(0);
  const [taps, setTaps] = useState(0);
  const [dismissible, setDismissible] = useState(false);
  const [scrim, setScrim] = useState(false);
  const sheetRef = useRef<SheetHandle>(null);
  const points = dismissible ? [0, 0.5, 0.92] : [0.14, 0.5, 0.92];

  return (
    <div className="flex flex-col min-h-0 h-[100dvh]">
      <MobileHeader className="md:hidden">
        {/* The slot centres its child and takes no width of its own — nesting a
            width class here and on the button pushes the glyph off centre. */}
        <div className="mobile-header-start">
          <button
            type="button"
            className="flex items-center justify-center w-nav h-nav cursor-pointer hover:bg-surface-hover transition-colors bg-transparent border-none text-current"
            aria-label="Open menu"
            onClick={() => window.dispatchEvent(new CustomEvent('sidemenu:open'))}
          >
            <ArrowRightFromLine size={18} />
          </button>
        </div>
        <div className="mobile-header-title mobile-header-title-truncate">Sheet</div>
        {/* Balances the start slot so the title stays centred. */}
        <div className="mobile-header-end w-12" />
      </MobileHeader>

      <div className="flex-none px-4 pt-4 md:px-8 md:pt-6">
        <h1 className="heading-1 mb-1 max-md:hidden">Sheet</h1>
        <p className="text-subtle text-small">
          Draggable bottom sheet with snap points. Not a modal — no scrim, no portal —
          so it lives inside its own container and what is behind it stays interactive.
        </p>
      </div>

      {/* The sheet's container. `relative` and a real height are both required:
          the snap points are fractions of this box. */}
      <div className="relative flex-1 min-h-0 m-4 md:mx-8 rounded-lg overflow-hidden bg-black">
        <button
          type="button"
          className="absolute inset-0 grid place-items-center text-center bg-transparent border-none cursor-pointer text-white/60 p-6"
          onClick={() => setTaps((n) => n + 1)}
        >
          <span>
            stand-in for a video or map
            <br />
            <span className="text-small">
              tapped {taps}× —{' '}
              {scrim ? 'blocked by the scrim while open' : 'stays live under the sheet'}
            </span>
          </span>
        </button>

        <Sheet
          ref={sheetRef}
          key={dismissible ? 'dismissible' : 'peek'}
          snapPoints={points}
          snap={snap}
          onSnapChange={setSnap}
          ariaLabel="Swing metrics"
          scrim={scrim}
          peek={
            dismissible ? undefined : (
              <div className="flex items-baseline justify-between gap-3 w-full px-1">
                <span className="text-small text-subtle">X-factor</span>
                <span className="font-medium tabular-nums">63.0°</span>
              </div>
            )
          }
        >
          <div className="grid grid-cols-2 gap-3 pt-1">
            {STATS.map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>

          <h3 className="heading-3 mt-6 mb-2">Gestures</h3>
          <ul className="text-subtle text-small grid gap-1.5 list-disc pl-5">
            <li>Drag the handle — the sheet tracks your finger, then settles.</li>
            <li>A slow drag lands on the nearest snap point.</li>
            <li>A flick beats proximity: it moves one point the way you threw it.</li>
            <li>Tap the handle to cycle up, and back down from the top.</li>
            <li>Escape collapses to the lowest point.</li>
          </ul>

          <h3 className="heading-3 mt-6 mb-2">Snap</h3>
          <p className="text-subtle text-small mb-3">
            Index <strong className="tabular-nums">{snap}</strong> of{' '}
            {points.map((p) => p.toFixed(2)).join(' / ')} — fractions of this container's
            height, not the viewport's.
          </p>
          <div className="flex flex-wrap gap-2 mb-6">
            {points.map((p, i) => (
              <Button
                key={p}
                size="sm"
                variant={snap === i ? 'primary' : 'outline'}
                onClick={() => sheetRef.current?.snapTo(i)}
              >
                {p === 0 ? 'Hidden' : `${Math.round(p * 100)}%`}
              </Button>
            ))}
          </div>

          <h3 className="heading-3 mb-2">Backdrop</h3>
          <p className="text-subtle text-small mb-3">
            By default the content behind stays live — tap the area above the sheet and
            the counter still rises, which is the point when the sheet annotates a video
            or a map. <code>scrim</code> blocks it instead, and a tap there collapses the
            sheet.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mb-6"
            onClick={() => setScrim((v) => !v)}
          >
            {scrim ? 'Remove the scrim' : 'Add a scrim'}
          </Button>

          <h3 className="heading-3 mb-2">Lowest point</h3>
          <p className="text-subtle text-small mb-3">
            A lowest point above zero is a peek strip that never goes away. A lowest
            point of <code>0</code> swipes away entirely, so the page needs its own way
            to bring it back.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setDismissible((v) => !v);
              setSnap(1);
            }}
          >
            {dismissible ? 'Use a peek strip' : 'Make it dismissible'}
          </Button>

          <p className="text-subtler text-small mt-6">
            The body scrolls on its own once expanded, and{' '}
            <code>overscroll-behavior: contain</code> stops that scroll chaining to the
            page behind it.
          </p>
        </Sheet>

        {/* Dismissed, the sheet is gone — this is the way back. */}
        {dismissible && snap === 0 && (
          <div className="absolute inset-x-0 bottom-0 p-4 flex justify-center">
            <Button onClick={() => setSnap(1)}>Show sheet</Button>
          </div>
        )}
      </div>
    </div>
  );
};
