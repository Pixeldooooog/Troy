// Time-axis zoom for the detail chart. Windows are Unix seconds; null means the full window.

export type Span = { start: number; end: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Scale the visible window around `anchor` (factor < 1 zooms in). The result stays inside
 * `full`, never gets shorter than `minSpan`, and is null once it covers the whole window.
 */
export function zoomWindow(
  full: Span,
  view: Span | null,
  anchor: number,
  factor: number,
  minSpan: number,
): Span | null {
  const current = view ?? full;
  const fullSpan = full.end - full.start;
  const span = Math.min(fullSpan, Math.max(minSpan, (current.end - current.start) * factor));
  if (span >= fullSpan) return null;
  const at = clamp(anchor, current.start, current.end);
  const ratio = (at - current.start) / (current.end - current.start);
  const start = clamp(at - ratio * span, full.start, full.end - span);
  return { start, end: start + span };
}

/** Move a zoomed window by `delta` seconds without leaving the full window. */
export function panWindow(full: Span, view: Span | null, delta: number): Span | null {
  if (!view) return null;
  const span = view.end - view.start;
  const start = clamp(view.start + delta, full.start, full.end - span);
  return { start, end: start + span };
}

const STEPS = [5, 10, 15, 30, 60, 120, 180].map((minutes) => minutes * 60);
const BEIJING = 8 * 3600;

/**
 * Time-axis labels for a zoomed intraday window: both edges, plus round Beijing-time
 * minutes in between that keep clear of the edge labels.
 */
export function timeTicks(start: number, end: number, count = 5) {
  const span = end - start;
  const step = STEPS.find((s) => span / s <= count) ?? STEPS[STEPS.length - 1];
  const margin = span * 0.1;
  const inner: number[] = [];
  for (let t = Math.ceil((start + BEIJING) / step) * step - BEIJING; t < end; t += step)
    if (t - start >= margin && end - t >= margin) inner.push(t);
  return [start, ...inner, end];
}

/** Padded price range for the visible values, or null when nothing is visible. */
export function priceRange(values: number[], minPad = 0.02, ratio = 0.15) {
  if (!values.length) return null;
  const low = Math.min(...values),
    high = Math.max(...values);
  const pad = Math.max(minPad, (high - low) * ratio);
  return { bottom: low - pad, top: high + pad };
}
