// Overview charts use minute closes. Keep holes in the time axis when polling stops.
import type { Candle, CompareAxis } from "@/lib/types";

export type MinutePoint = { time: number; value: number };

/** Epoch seconds for today's Beijing chart window, regardless of the host timezone. */
export function chartSession(now = Date.now() / 1000) {
  const midnight = Math.floor((now + 8 * 3600) / 86400) * 86400 - 8 * 3600;
  const start = midnight + (9 * 60 + 10) * 60;
  const end = midnight + (22 * 60 + 30) * 60;
  const ticks = [start, ...[12, 15, 18, 21].map((hour) => midnight + hour * 3600), end];
  return { start, end, ticks };
}

export const minuteAt = (fraction: number, start: number, end: number) =>
  start + Math.round((Math.max(0, Math.min(fraction, 1)) * (end - start)) / 60) * 60;

export function inWindow(bars: Candle[], start: number, end: number) {
  return bars.filter((bar) => bar.time >= start && bar.time <= end);
}

export function segments<T extends { time: number }>(points: T[]) {
  const result: T[][] = [];
  let previous: number | undefined;
  for (const p of points) {
    if (previous === undefined || p.time !== previous + 60) result.push([]);
    result[result.length - 1].push(p);
    previous = p.time;
  }
  return result;
}

export function quotePoints(bars: Candle[], axis: CompareAxis, scale: number) {
  const first = bars[0]?.open;
  if (!first || first <= 0) return [];
  return bars.map(({ time, close }) => {
    const ratio = close / first;
    const value =
      axis === "percent" ? (ratio - 1) * 100 : axis === "index" ? ratio * 100 : close * scale;
    return { time, raw: close, value };
  });
}

export function linePath(
  points: MinutePoint[],
  x: (n: number) => number,
  y: (n: number) => number,
) {
  return points.map((p, i) => (i ? "L" : "M") + x(p.time) + " " + y(p.value)).join(" ");
}
