import { useEffect, useRef, useState } from 'react';
import { Slider } from '../../components/Slider';
import { ExamplePageHeader } from '../ExamplePageHeader';
import '../styles/old-slider.css';

// ?debug=1 sends every landing to devlog, so results from a real iPad come back
// without anyone reading them off the screen.
const DEVLOG = 'https://devlog.krat.uk/log';
const debug = new URLSearchParams(location.search).get('debug') === '1';
const session = `slider-${Math.random().toString(36).slice(2, 8)}`;

function devlog(level: 'info' | 'error', ...args: unknown[]) {
  if (!debug) return;
  const body = JSON.stringify([{ ts: Date.now(), level, session, args, url: location.pathname + location.search }]);
  fetch(DEVLOG, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
}

function OldSlider({ value, onChange, min, max, onRelease }: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  onRelease: () => void;
}) {
  return (
    <div className="old-slider">
      <input
        type="range"
        className="old-slider-input"
        value={value}
        min={min}
        max={max}
        step={1}
        onChange={(e) => onChange(Number(e.target.value))}
        onMouseUp={onRelease}
        onTouchEnd={onRelease}
      />
      <div className="old-slider-fill" style={{ width: `${((value - min) / (max - min)) * 100}%` }} />
    </div>
  );
}

const MIN = 10;
const MAX = 90;
const ROUNDS = 5;
const FIVES = [10, 15, 20, 25, 30, 35, 40, 45, 50];

function nextTarget(current: number | null) {
  let target = current;
  while (target === current || target === null || target % 5 === 0) {
    target = MIN + Math.floor(Math.random() * (MAX - MIN + 1));
  }
  return target;
}

type Landing = { target: number; ms: number; tries: number };

/** One slider, five random numbers: how long until the finger lets go on the number. */
function LandingTest({ name, render }: {
  name: string;
  render: (value: number, setValue: (v: number) => void, onRelease: (v?: number) => void) => React.ReactNode;
}) {
  const [value, setValue] = useState(30);
  const [target, setTarget] = useState(() => nextTarget(null));
  const [results, setResults] = useState<Landing[]>([]);
  const started = useRef<number | null>(null);
  const tries = useRef(0);
  const valueRef = useRef(value);
  valueRef.current = value;

  const change = (v: number) => {
    if (started.current == null) started.current = performance.now();
    setValue(v);
  };

  const release = (v?: number) => {
    // A native input's touchend can run before its last change event lands.
    setTimeout(() => {
      if (started.current == null) return;
      tries.current += 1;
      const landedOn = v ?? valueRef.current;
      if (landedOn !== target) return;
      const landing = { target, ms: Math.round(performance.now() - started.current), tries: tries.current };
      devlog('info', `[landing] ${name}`, landing);
      setResults((list) => [...list, landing].slice(-ROUNDS));
      setTarget(nextTarget(target));
      started.current = null;
      tries.current = 0;
    }, 30);
  };

  const average = results.length ? results.reduce((sum, r) => sum + r.ms, 0) / results.length / 1000 : null;
  const averageTries = results.length ? results.reduce((sum, r) => sum + r.tries, 0) / results.length : null;

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <span className="font-semibold">{name}</span>
        <span className="text-sm text-muted tabular-nums">
          {average != null ? `${results.length} landed · ${average.toFixed(1)}s each · ${averageTries?.toFixed(1)} tries` : 'No landings yet'}
        </span>
      </div>
      <div className="flex items-baseline gap-2 tabular-nums">
        <span className="text-sm text-muted">Land on</span>
        <span className="text-3xl font-semibold">{target}%</span>
        <span className="text-sm text-muted ml-auto">Now</span>
        <span className={`text-xl font-semibold ${value === target ? 'text-success-fg' : ''}`}>{value}%</span>
      </div>
      <div className="pt-8">{render(value, change, release)}</div>
    </div>
  );
}

export function SliderPage() {
  const [basic, setBasic] = useState(40);
  const [down, setDown] = useState(20);
  const [labelled, setLabelled] = useState(25);
  const [exact, setExact] = useState(23);
  const [price, setPrice] = useState(12300);
  const [term, setTerm] = useState(3);
  const [commission, setCommission] = useState(4.5);
  const [small, setSmall] = useState(30);
  const [large, setLarge] = useState(70);
  const [released, setReleased] = useState<number | null>(null);

  useEffect(() => {
    const onError = (e: ErrorEvent) => devlog('error', `Uncaught: ${e.message}`, { file: e.filename, line: e.lineno });
    window.addEventListener('error', onError);
    devlog('info', '[slider page] opened', {
      ua: navigator.userAgent,
      width: window.innerWidth,
      coarse: window.matchMedia('(pointer: coarse)').matches,
    });
    return () => window.removeEventListener('error', onError);
  }, []);

  const terms = [6, 9, 12, 15, 18, 21, 24];

  return (
    <div className="page-content">
      <ExamplePageHeader title="Slider" />
      <div className="grid gap-6">
        <div>
          <h1 className="heading-1">Slider</h1>
          <p className="text-muted">Built for a finger: a finger can't hit a 10px step, and it hides what it is touching.</p>
        </div>

        <section>
          <h3 className="heading-3 mb-1">Try both: land on the number</h3>
          <p className="text-muted mb-3">Same range as a down payment, 10–90 by 1. Drag, let go on the number, and the next one appears.</p>
          <div className="grid gap-4">
            <LandingTest
              name="Old slider"
              render={(value, setValue, onRelease) => (
                <OldSlider value={value} onChange={setValue} min={MIN} max={MAX} onRelease={() => onRelease()} />
              )}
            />
            <LandingTest
              name="New slider"
              render={(value, setValue, onRelease) => (
                <Slider
                  value={value}
                  onChange={setValue}
                  onChangeEnd={onRelease}
                  min={MIN}
                  max={MAX}
                  marks={FIVES}
                  showBubble
                  formatValue={(v) => `${v}%`}
                />
              )}
            />
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-1">Things to feel</h3>
          <div className="card">
            <ul className="list-disc pl-5 text-sm grid gap-1">
              <li><b>Slow finger, fine steps.</b> Move slowly and every step takes 16px of finger, however long the range is. Move fast and the thumb catches back up under the finger.</li>
              <li><b>Press anywhere near the thumb.</b> A 44px strip takes the press, and the thumb doesn't jump to where the finger landed.</li>
              <li><b>Tap the track</b> and the thumb goes there. A tap close to a tick lands on the tick.</li>
              <li><b>Ticks are sticky.</b> The thumb holds on a tick for a moment, and the numbers beside it stay reachable.</li>
              <li><b>Lift the finger.</b> The value doesn't shift as the fingertip rolls off.</li>
              <li><b>Scroll the page starting on a slider.</b> The value stays put.</li>
              <li><b>Number above the finger.</b> The bubble shows while the thumb is held.</li>
            </ul>
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Default (same props as before)</h3>
          <div className="card flex flex-col gap-2">
            <span className="text-sm tabular-nums">Value: {basic}</span>
            <Slider value={basic} onChange={setBasic} />
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Sticky marks and a bubble</h3>
          <div className="card flex flex-col gap-2 pt-10">
            <Slider
              value={down}
              onChange={setDown}
              onChangeEnd={setReleased}
              min={0}
              max={90}
              marks={FIVES}
              showBubble
              showMinMax
              formatValue={(v) => `${v}%`}
            />
            <span className="text-sm text-muted tabular-nums">onChangeEnd last fired with: {released ?? '—'}</span>
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Labelled marks</h3>
          <div className="card pt-10">
            <Slider
              value={labelled}
              onChange={setLabelled}
              step={5}
              marks={[0, 25, 50, 75, 100].map((value) => ({ value, label: `${value}%` }))}
              showBubble
              formatValue={(v) => `${v}%`}
            />
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">− and + buttons</h3>
          <div className="card flex flex-col gap-2">
            <span className="text-sm text-muted">One step per tap. Hold to repeat.</span>
            <Slider value={exact} onChange={setExact} min={10} max={90} showSteppers showValue formatValue={(v) => `${v}%`} />
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Steps of very different sizes</h3>
          <div className="card flex flex-col gap-5 pt-10">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">Price, 3,000–30,000 by 100: well under 2px per step on an iPad</span>
              <div className="pt-8">
                <Slider value={price} onChange={setPrice} min={3000} max={30000} step={100} showBubble formatValue={(v) => v.toLocaleString()} />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">Term, 7 choices: steps wide enough that the slow-finger rule never applies</span>
              <div className="pt-8">
                <Slider value={term} onChange={setTerm} min={0} max={terms.length - 1} showBubble formatValue={(i) => `${terms[i]} months`} />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">Commission, 0–10 by 0.5</span>
              <div className="pt-8">
                <Slider value={commission} onChange={setCommission} min={0} max={10} step={0.5} showBubble formatValue={(v) => `${v}%`} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Sizes</h3>
          <div className="card flex flex-col gap-4">
            <Slider scale="sm" value={small} onChange={setSmall} showValue />
            <Slider scale="md" value={basic} onChange={setBasic} showValue />
            <Slider scale="lg" value={large} onChange={setLarge} showValue />
          </div>
        </section>

        <section>
          <h3 className="heading-3 mb-3">Disabled and error</h3>
          <div className="card flex flex-col gap-4">
            <Slider disabled value={40} marks={[25, 50, 75]} showMinMax />
            <Slider error value={small} onChange={setSmall} showMinMax />
          </div>
        </section>
      </div>
    </div>
  );
}
