/**
 * Adapted from 21st.dev "Compare Slider" (diceui/compare-slider).
 * Kept: role="slider" root with aria-valuenow/min/max, clip-path reveal of the
 * "before" layer, round grip handle, Before/After corner labels, arrow/PageUp/
 * PageDown/Home/End keyboard control and pointer dragging.
 * Changed: single self-contained component (no Radix Slot / store helpers), brand
 * styling, and it accepts any content (here: placeholder website mock-ups).
 */
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const clamp = (v: number) => Math.min(100, Math.max(0, v));

export default function CompareSlider({
  before,
  after,
  label,
  beforeLabel = 'Before',
  afterLabel = 'After',
  initial = 50,
}: {
  before: ReactNode;
  after: ReactNode;
  label: string;
  beforeLabel?: string;
  afterLabel?: string;
  initial?: number;
}) {
  const [value, setValue] = useState(initial);
  const root = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const fromPointer = useCallback((clientX: number) => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    setValue(clamp(((clientX - box.left) / box.width) * 100));
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    fromPointer(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => { if (dragging.current) fromPointer(e.clientX); };
  const onPointerUp = () => { dragging.current = false; };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    const map: Record<string, number> = {
      ArrowLeft: value - step, ArrowDown: value - step, PageDown: value - 10,
      ArrowRight: value + step, ArrowUp: value + step, PageUp: value + 10,
      Home: 0, End: 100,
    };
    if (e.key in map) { e.preventDefault(); setValue(clamp(map[e.key])); }
  };

  return (
    <div
      ref={root}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${Math.round(value)}% showing ${beforeLabel.toLowerCase()}`}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="relative isolate aspect-[4/3] w-full touch-pan-y select-none overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-card)] sm:aspect-[16/10]"
    >
      <div className="absolute inset-0">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}>{before}</div>

      <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-md bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white">{beforeLabel}</span>
      <span className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-md bg-brand px-2.5 py-1 text-xs font-semibold text-ink">{afterLabel}</span>

      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-30 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_#14191e26]" style={{ left: `${value}%` }}>
        <div className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-subtle shadow-md">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18-6-6 6-6M15 6l6 6-6 6" /></svg>
        </div>
      </div>
    </div>
  );
}
