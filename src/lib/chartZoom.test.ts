import { describe, expect, it } from "vitest";
import { panWindow, priceRange, timeTicks, zoomWindow } from "./chartZoom";

const full = { start: 0, end: 1000 };

describe("zoomWindow", () => {
  it("keeps the anchor at the same relative position", () => {
    expect(zoomWindow(full, null, 250, 0.5, 10)).toEqual({ start: 125, end: 625 });
  });

  it("clamps the window inside the full range", () => {
    expect(zoomWindow(full, { start: 900, end: 1000 }, 1000, 1.5, 10)).toEqual({
      start: 850,
      end: 1000,
    });
  });

  it("never zooms below the minimum span", () => {
    expect(zoomWindow(full, { start: 100, end: 120 }, 110, 0.1, 10)).toEqual({
      start: 105,
      end: 115,
    });
  });

  it("returns null once the window covers everything", () => {
    expect(zoomWindow(full, { start: 100, end: 800 }, 400, 2, 10)).toBeNull();
    expect(zoomWindow(full, null, 400, 1.2, 10)).toBeNull();
  });
});

describe("panWindow", () => {
  it("moves the window and stops at the edges", () => {
    expect(panWindow(full, { start: 100, end: 300 }, 50)).toEqual({ start: 150, end: 350 });
    expect(panWindow(full, { start: 100, end: 300 }, -500)).toEqual({ start: 0, end: 200 });
    expect(panWindow(full, { start: 100, end: 300 }, 5000)).toEqual({ start: 800, end: 1000 });
  });

  it("does nothing while unzoomed", () => {
    expect(panWindow(full, null, 50)).toBeNull();
  });
});

describe("timeTicks", () => {
  // 2026-12-03 14:00 Beijing time.
  const two = Date.UTC(2026, 11, 3, 6) / 1000;

  it("labels round Beijing minutes between the edges", () => {
    const ticks = timeTicks(two - 7 * 60, two + 53 * 60);
    expect(ticks[0]).toBe(two - 7 * 60);
    expect(ticks.at(-1)).toBe(two + 53 * 60);
    expect(ticks.slice(1, -1)).toEqual([two, two + 15 * 60, two + 30 * 60, two + 45 * 60]);
  });

  it("drops interior ticks that crowd an edge label", () => {
    const ticks = timeTicks(two - 60, two + 3600 - 60);
    expect(ticks).not.toContain(two);
    expect(ticks.slice(1, -1).every((t) => (t + 8 * 3600) % 900 === 0)).toBe(true);
  });
});

describe("priceRange", () => {
  it("pads the visible values", () => {
    expect(priceRange([10, 20])).toEqual({ bottom: 8.5, top: 21.5 });
  });

  it("uses a minimum pad for flat data and null for no data", () => {
    expect(priceRange([5])).toEqual({ bottom: 4.98, top: 5.02 });
    expect(priceRange([])).toBeNull();
  });
});
