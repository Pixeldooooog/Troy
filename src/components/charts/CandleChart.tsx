import { useEffect, useId, useRef, useState } from "react";
import { chartSession } from "@/lib/tape";
import { panWindow, priceRange, timeTicks, zoomWindow, type Span } from "@/lib/chartZoom";
import { useNow } from "@/hooks/useNow";
import { useT } from "@/i18n";
import type { Candle, View } from "@/lib/types";

const clock = (t: number) =>
  new Date(t * 1000).toLocaleTimeString("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
export function CandleChart({
  bars,
  chartType,
  target,
  onTargetChange,
  displayPrice,
  nativePrice,
  seconds,
  unit,
  empty,
  note,
  view,
  onViewChange,
}: {
  chartType: View;
  target?: number;
  displayPrice: (native: number) => number;
  nativePrice: (value: number) => number;
  onTargetChange: (price: number) => Promise<boolean>;
  bars: Candle[];
  seconds: number;
  unit: string;
  empty: string;
  note: string;
  /** Visible time window in Unix seconds; null shows the full window. */
  view: Span | null;
  onViewChange: (view: Span | null) => void;
}) {
  const t = useT();
  const fillId = "fill" + useId().replace(/[^\w-]/g, "");
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{
    id: number;
    startY: number;
    initial: number;
    value: number;
    top: number;
    bottom: number;
  } | null>(null);
  const [editor, setEditor] = useState<{ initial: string; convert: typeof nativePrice } | null>(
    null,
  );
  // Draw in real pixels so the plot fills the card and labels keep their size.
  const plot = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 726, h: 272 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        w: Math.max(320, Math.round(entry.contentRect.width)),
        h: Math.max(220, Math.round(entry.contentRect.height)),
      }),
    );
    if (plot.current) observer.observe(plot.current);
    return () => observer.disconnect();
  }, []);
  const plotHeight = size.h - 67;
  const floor = 12 + plotHeight;
  const now = useNow();
  const calendar = !["line", "candles"].includes(chartType);
  const format = (ts: number) =>
    calendar
      ? new Date(ts * 1000).toLocaleDateString("zh-CN", {
          timeZone: "Asia/Shanghai",
          year: "numeric",
          month: "2-digit",
          ...(chartType === "month" ? {} : { day: "2-digit" as const }),
        })
      : clock(ts);
  const interval = chartType === "month" ? 30 * 86400 : chartType === "week" ? 7 * 86400 : 86400;
  const session = chartSession(now);
  const full = {
    start: calendar && bars.length ? bars[0].time - interval / 2 : session.start,
    end: calendar && bars.length ? bars[bars.length - 1].time + interval / 2 : session.end,
  };
  const start = view?.start ?? full.start,
    end = view?.end ?? full.end;
  const step = calendar ? interval : seconds;
  // Zooming stops at about ten bars (five calendar periods).
  const minSpan = (calendar ? 5 : 10) * step;
  const line = chartType === "line";
  const last = bars[bars.length - 1];
  const visible = bars.filter((b) => b.time >= start && b.time <= end);
  // One extra bar past each edge keeps lines running to the clipped plot border.
  const drawn = view ? bars.filter((b) => b.time >= start - step && b.time <= end + step) : visible;
  // The price axis fits what is visible; an alert outside it is drawn at the edge instead.
  const range = priceRange(visible.flatMap((b) => (line ? [b.close] : [b.low, b.high]))) ??
    (target != null ? priceRange([target]) : null) ?? { bottom: 0, top: 1 };
  const bottom = drag?.bottom ?? range.bottom,
    top = drag?.top ?? range.top;
  const shownTarget = drag?.value ?? target;
  const boundedPrice = (price: number) =>
    Math.min(999999999.99, Math.max(0.01, Math.round(price * 100) / 100));
  const pointerY = (event: React.PointerEvent<SVGGElement>) => {
    const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM();
    return matrix
      ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).y
      : null;
  };
  const draggedPrice = (py: number) =>
    drag
      ? boundedPrice(drag.initial + ((drag.startY - py) * (drag.top - drag.bottom)) / plotHeight)
      : target;
  const axis = size.w - 66;
  const x = (ts: number) => 12 + ((ts - start) / (end - start)) * (axis - 24);
  const y = (price: number) => 12 + ((top - price) / (top - bottom)) * plotHeight;
  const width = Math.min(16, (step / (end - start)) * axis * 0.52);
  const drift = visible.length > 1 ? visible.at(-1)!.close - visible[0].close : 0;
  const trend = drift > 0 ? "up" : drift < 0 ? "down" : "flat";
  // Connected runs of samples; gaps in sampling break both the line and its fill.
  const runs: Candle[][] = [];
  drawn.forEach((b, i) => {
    if (i > 0 && b.time - drawn[i - 1].time === seconds) runs.at(-1)!.push(b);
    else runs.push([b]);
  });
  // Range strip under the time axis: one bar per sample, height = high − low.
  const ranges = visible.map((b) => b.high - b.low);
  const widest = Math.max(...ranges, 0);
  const barWidth = Math.max(1, Math.min(width * 0.35, 2.4));
  const cursorTime = hover ? start + ((hover.x - 12) / (axis - 24)) * (end - start) : start;
  const nearest =
    hover && visible.length
      ? visible.reduce((a, b) =>
          Math.abs(a.time - cursorTime) <= Math.abs(b.time - cursorTime) ? a : b,
        )
      : null;
  const selected =
    nearest && Math.abs(nearest.time - cursorTime) <= (calendar ? interval : seconds) / 2
      ? nearest
      : null;
  const active = hover ? selected : last;
  const tipRows = selected
    ? line
      ? [displayPrice(selected.close).toFixed(2) + " " + unit]
      : t.ohlc.map(
          (label, i) =>
            label +
            "  " +
            displayPrice([selected.open, selected.high, selected.low, selected.close][i]).toFixed(
              2,
            ) +
            " " +
            unit,
        )
    : [t.noMinute];
  const tipWidth = 144,
    tipHeight = 27 + tipRows.length * 16;
  const clipId = fillId + "-clip";
  const svgPoint = (svg: SVGSVGElement | null | undefined, clientX: number, clientY: number) => {
    const matrix = svg?.getScreenCTM();
    return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()) : null;
  };
  // Wheel: vertical scroll or pinch zooms around the cursor, horizontal scroll pans.
  // Attached natively so it can cancel the page scroll (React wheel listeners are passive).
  useEffect(() => {
    const el = plot.current;
    if (!el || !last) return;
    // Several wheel events can arrive before React re-renders; chain from the latest result.
    let current = view;
    const wheel = (e: WheelEvent) => {
      const pt = svgPoint(el.querySelector("svg"), e.clientX, e.clientY);
      if (!pt || pt.x < 0 || pt.x > axis) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1;
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        if (!e.deltaY) return;
        e.preventDefault();
        const factor = Math.exp(e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0015));
        const span = (current?.end ?? full.end) - (current?.start ?? full.start);
        const anchor = (current?.start ?? full.start) + ((pt.x - 12) / (axis - 24)) * span;
        current = zoomWindow(full, current, anchor, factor, minSpan);
        onViewChange(current);
      } else if (current) {
        e.preventDefault();
        current = panWindow(
          full,
          current,
          (e.deltaX * unit * (current.end - current.start)) / (axis - 24),
        );
        onViewChange(current);
      }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  const [pan, setPan] = useState<{ id: number; x: number; view: Span } | null>(null);
  const targetY = shownTarget != null ? y(shownTarget) : 0;
  // Alerts outside the visible prices sit on the top or bottom edge with an arrow.
  const offChart =
    shownTarget == null ? null : targetY < 12 ? "above" : targetY > floor ? "below" : null;
  const tagY = Math.min(floor, Math.max(12, targetY));
  return (
    <>
      <div className="ohlc">
        {active ? (
          <>
            <b>{format(active.time)}</b>
            {line ? (
              <span>
                {t.close} <b>{displayPrice(active.close).toFixed(2)}</b>
              </span>
            ) : (
              t.ohlc.map((v, i) => (
                <span key={v}>
                  {v}{" "}
                  <b>
                    {displayPrice([active.open, active.high, active.low, active.close][i]).toFixed(
                      2,
                    )}
                  </b>
                </span>
              ))
            )}
          </>
        ) : (
          <span>{hover && last ? t.noMinute : empty}</span>
        )}
        {view && (
          <button
            type="button"
            className="zoom-chip"
            title={t.zoomHelp}
            onClick={() => onViewChange(null)}
          >
            {format(start)}–{format(end)}
            <span>{t.resetZoom}</span>
          </button>
        )}
        <i>{unit}</i>
      </div>
      <div
        className={"candle-plot" + (view ? " zoomed" : "") + (pan ? " panning" : "")}
        ref={plot}
        {...(view ? { "data-no-swipe": "" } : {})}
      >
        <svg
          viewBox={`0 0 ${size.w} ${size.h}`}
          role="group"
          aria-label={
            calendar ? "本机历史采样 K 线" : line ? "北京时间分时折线" : "北京时间分钟 K 线"
          }
          onPointerLeave={() => setHover(null)}
          onPointerDown={(e) => {
            if (!view || !e.isPrimary || e.button !== 0) return;
            const pt = svgPoint(e.currentTarget, e.clientX, e.clientY);
            if (!pt) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setHover(null);
            setPan({ id: e.pointerId, x: pt.x, view });
          }}
          onPointerUp={(e) => pan?.id === e.pointerId && setPan(null)}
          onPointerCancel={() => setPan(null)}
          onLostPointerCapture={() => setPan(null)}
          onDoubleClick={(e) => {
            if (!(e.target as Element).closest(".alert-line, foreignObject")) onViewChange(null);
          }}
          onPointerMove={(e) => {
            const svg = e.currentTarget;
            const pt = svgPoint(svg, e.clientX, e.clientY);
            if (pan?.id === e.pointerId && pt) {
              const delta = ((pan.x - pt.x) * (pan.view.end - pan.view.start)) / (axis - 24);
              onViewChange(panWindow(full, pan.view, delta));
              return;
            }
            if (!pt || !last || drag) return;
            setHover(
              pt.x >= 0 && pt.x <= axis && pt.y >= 8 && pt.y <= floor ? { x: pt.x, y: pt.y } : null,
            );
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line
                className="grid"
                x1="0"
                x2={axis}
                y1={12 + (i * plotHeight) / 4}
                y2={12 + (i * plotHeight) / 4}
              />
              <text x={axis + 8} y={16 + (i * plotHeight) / 4}>
                {last || target != null
                  ? displayPrice(top - (i * (top - bottom)) / 4).toFixed(2)
                  : "—"}
              </text>
            </g>
          ))}
          <line className="baseline" x1="0" x2={axis} y1={floor} y2={floor} />
          {(calendar
            ? (view ? visible : bars)
                .filter((_, i, list) =>
                  [
                    0,
                    Math.round((list.length - 1) / 3),
                    Math.round(((list.length - 1) * 2) / 3),
                    list.length - 1,
                  ].includes(i),
                )
                .map((b) => b.time)
            : view
              ? timeTicks(start, end)
              : session.ticks
          ).map((tick, i, ticks) => (
            <g key={i}>
              {i > 0 && i < ticks.length - 1 && (
                <line className="grid tick" x1={x(tick)} x2={x(tick)} y1="8" y2={floor} />
              )}
              <text
                x={x(tick)}
                y={floor + 23}
                textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"}
              >
                {format(tick)}
              </text>
            </g>
          ))}
          {widest > 0 && (
            <g className="range-strip">
              {visible.map((b, i) => {
                const h = Math.max(1, (ranges[i] / widest) * 12);
                return (
                  <rect
                    key={b.time}
                    x={x(b.time) - barWidth / 2}
                    width={barWidth}
                    y={size.h - 4 - h}
                    height={h}
                  />
                );
              })}
            </g>
          )}
          {hover !== null && active && (
            <line className="cursor" x1={x(active.time)} x2={x(active.time)} y1="8" y2={floor} />
          )}
          <clipPath id={clipId}>
            <rect x="0" y="0" width={axis} height={floor} />
          </clipPath>
          {line ? (
            <g className={"trend-line " + trend} clipPath={`url(#${clipId})`}>
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              {runs
                .filter((run) => run.length > 1)
                .map((run) => (
                  <path
                    key={"f" + run[0].time}
                    fill={`url(#${fillId})`}
                    stroke="none"
                    d={
                      run.map((b, i) => (i ? "L" : "M") + x(b.time) + " " + y(b.close)).join(" ") +
                      ` L${x(run.at(-1)!.time)} ${floor} L${x(run[0].time)} ${floor} Z`
                    }
                  />
                ))}
              {runs.map((run) => (
                <path
                  key={run[0].time}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  d={run.map((b, i) => (i ? "L" : "M") + x(b.time) + " " + y(b.close)).join(" ")}
                />
              ))}
              {drawn
                .filter(
                  (b, i) =>
                    b === last ||
                    b === active ||
                    (drawn[i - 1]?.time !== b.time - seconds &&
                      drawn[i + 1]?.time !== b.time + seconds),
                )
                .map((b) => (
                  <circle
                    key={b.time}
                    cx={x(b.time)}
                    cy={y(b.close)}
                    r={b === active ? 2 : 1.3}
                    fill="currentColor"
                  />
                ))}
            </g>
          ) : (
            drawn.map((b) => (
              <g
                key={b.time}
                clipPath={`url(#${clipId})`}
                fill={
                  b.close > b.open
                    ? "var(--rise)"
                    : b.close < b.open
                      ? "var(--fall)"
                      : "var(--muted)"
                }
              >
                <rect
                  x={x(b.time) - 0.6}
                  width="1.2"
                  y={y(b.high)}
                  height={Math.max(1.3, y(b.low) - y(b.high))}
                />
                <rect
                  x={x(b.time) - width / 2}
                  width={width}
                  y={Math.min(y(b.open), y(b.close))}
                  height={Math.max(1.6, Math.abs(y(b.open) - y(b.close)))}
                />
              </g>
            ))
          )}
          {shownTarget != null && (
            <>
              <g
                className={"alert-line" + (offChart ? " off" : "")}
                data-no-swipe=""
                transform={`translate(0 ${tagY})`}
                role="slider"
                tabIndex={0}
                aria-label={t.alertWhen}
                aria-valuenow={displayPrice(shownTarget)}
                aria-valuemin={displayPrice(0.01)}
                aria-valuemax={displayPrice(999999999.99)}
                aria-valuetext={displayPrice(shownTarget).toFixed(2) + " " + unit}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setDrag(null);
                    return;
                  }
                  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                  e.preventDefault();
                  onTargetChange(boundedPrice(shownTarget + (e.key === "ArrowUp" ? 0.01 : -0.01)));
                }}
                onPointerDown={(e) => {
                  // The alert drags on its own; it never pans the chart.
                  e.stopPropagation();
                  const py = pointerY(e);
                  if (py == null || !e.isPrimary || e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setHover(null);
                  setDrag({
                    id: e.pointerId,
                    startY: py,
                    initial: shownTarget,
                    value: shownTarget,
                    top,
                    bottom,
                  });
                }}
                onPointerMove={(e) => {
                  e.stopPropagation();
                  const py = pointerY(e);
                  if (drag?.id === e.pointerId && py != null)
                    setDrag({ ...drag, value: draggedPrice(py)! });
                }}
                onPointerUp={(e) => {
                  if (drag?.id !== e.pointerId) return;
                  const py = pointerY(e);
                  const price = py == null ? drag.value : draggedPrice(py)!;
                  setDrag(null);
                  if (price !== drag.initial) onTargetChange(price);
                }}
                onPointerCancel={() => setDrag(null)}
                onLostPointerCapture={() => setDrag(null)}
              >
                <title>{t.dragAlert}</title>
                <rect width={axis} y="-7" height="14" fill="transparent" />
                <line className="target" x1="0" x2={axis} y1="0" y2="0" />
              </g>
              <foreignObject
                x={axis}
                y={tagY - 10}
                width="65"
                height="20"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerMove={(e) => e.stopPropagation()}
              >
                {editor ? (
                  <form
                    className="target-editor"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const input = e.currentTarget.elements.namedItem("value") as HTMLInputElement;
                      if (input.value === editor.initial) {
                        setEditor(null);
                        return;
                      }
                      const price = Math.round(editor.convert(input.valueAsNumber) * 100) / 100;
                      if (!Number.isFinite(price) || price < 0.01 || price >= 1e9) {
                        input.setCustomValidity(t.invalidTarget);
                        input.reportValidity();
                        return;
                      }
                      if (await onTargetChange(price)) setEditor(null);
                    }}
                  >
                    <input
                      autoFocus
                      name="value"
                      type="number"
                      required
                      step="0.01"
                      aria-label={t.alertWhen + " (" + unit + ")"}
                      defaultValue={editor.initial}
                      onFocus={(e) => e.currentTarget.select()}
                      onInput={(e) => e.currentTarget.setCustomValidity("")}
                      onBlur={() => setEditor(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          setEditor(null);
                        }
                      }}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    className={"alert-price-tag" + (offChart ? " off" : "")}
                    title={t.editTarget}
                    aria-label={
                      t.editTarget + " " + displayPrice(shownTarget).toFixed(2) + " " + unit
                    }
                    onClick={() => {
                      setHover(null);
                      setEditor({
                        initial: displayPrice(shownTarget).toFixed(2),
                        convert: nativePrice,
                      });
                    }}
                  >
                    {offChart === "above" ? "↑" : offChart === "below" ? "↓" : ""}
                    {displayPrice(shownTarget).toFixed(2)}
                  </button>
                )}
              </foreignObject>
            </>
          )}
          {hover && last && (
            <g
              className="detail-tooltip"
              pointerEvents="none"
              transform={`translate(${hover.x + tipWidth + 10 <= axis ? hover.x + 10 : hover.x - tipWidth - 10},${hover.y + tipHeight + 10 <= floor ? hover.y + 10 : Math.max(0, hover.y - tipHeight - 10)})`}
            >
              <rect width={tipWidth} height={tipHeight} rx="5" />
              <text x="9" y="16">
                {format(
                  selected?.time ??
                    (calendar ? cursorTime : Math.round(cursorTime / seconds) * seconds),
                )}
              </text>
              {tipRows.map((row, i) => (
                <text className="detail-tooltip-value" key={i} x="9" y={33 + i * 16}>
                  {row}
                </text>
              ))}
            </g>
          )}
        </svg>
      </div>
      <div className="legend">
        <span>{note}</span>
        {line ? (
          <span>{t.everyN(seconds / 60)}</span>
        ) : (
          <>
            <span className="up">{t.up}</span>
            <span className="down">{t.down}</span>
          </>
        )}
        <span>{calendar ? t.periods(bars.length) : t.gaps}</span>
        {last && <span title={t.zoomHelp}>{t.zoomHint}</span>}
        {target != null && last && (
          <span className="tgt">
            {t.targetLine} {displayPrice(target).toFixed(2)}
            {target > top ? t.aboveChart : target < bottom ? t.belowChart : ""}
          </span>
        )}
      </div>
    </>
  );
}
