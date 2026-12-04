import { useEffect, useState } from "react";
import logo from "@/assets/logo.png";
import { bankMarks } from "@/components/bankMarks";
import { Sparkline } from "@/components/charts/Sparkline";
import { icon } from "@/components/Icons";
import { useOverview } from "@/hooks/useOverview";
import { useSnapshot, type Run } from "@/hooks/useSnapshot";
import { useT } from "@/i18n";
import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import { clock, fmt, signed, trendClass } from "@/lib/format";
import { BANKS, BENCHMARKS, FX, tone, unitOf } from "@/lib/markets";
import { dayChange } from "@/lib/portfolio";
import { statusLabel } from "@/lib/quoteTiming";
import type { Settings, Snapshot, Trend } from "@/lib/types";
import { watchlistMarkets } from "@/lib/watchlist";
import { SettingsContext } from "@/store/settings";

/**
 * Menu bar panel, shown in its own small window under the tray icon. It only
 * reads the snapshot; clicking a market opens it in the main window.
 */
export function TrayPanel() {
  const { data, error, tick, run } = useSnapshot();
  const series = useOverview(tick);
  const [settings, setSettings] = useState<Settings>();

  // The panel stays loaded while hidden; reread settings each time it opens so
  // theme, language and colours changed in the main window apply.
  useEffect(() => {
    const load = () =>
      api
        .settings()
        .then(setSettings)
        .catch(() => {});
    load();
    window.addEventListener("focus", load);
    const close = (e: KeyboardEvent) => e.key === "Escape" && void api.hidePanel();
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("keydown", close);
    };
  }, []);
  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.updown = settings.upDown;
    root.lang = settings.lang === "zh" ? "zh-CN" : "en";
  }, [settings]);

  if (!settings) return null;
  return (
    <SettingsContext.Provider value={[settings, () => {}]}>
      <Panel data={data} series={series} run={run} error={error} held={settings.held} />
    </SettingsContext.Provider>
  );
}

function Panel({
  data,
  series,
  run,
  error,
  held,
}: {
  data?: Snapshot;
  series: Record<string, Trend>;
  run: Run;
  error: string;
  held: string[];
}) {
  const t = useT();
  const tray = navigator.platform.includes("Mac") ? t.menubar : t.tray;
  const reading = (id: string) => data?.readings.find((r) => r.market === id);
  const groups = (
    [
      [t.myGold, watchlistMarkets("held", held)],
      [t.otherBanks, watchlistMarkets("other", held)],
      [t.benchmarks, BENCHMARKS],
    ] as [string, string[]][]
  ).filter(([, ids]) => ids.length);
  const pinned = data?.pinned;
  const hero = pinned && [...BANKS, ...BENCHMARKS].includes(pinned) ? pinned : null;
  const latest = Math.max(0, ...(data?.readings.map((r) => r.quote?.observed ?? 0) ?? []));
  const fx = reading(FX)?.quote;
  const alert = data?.last_alert;

  const heroBlock = (id: string) => {
    const r = reading(id);
    const change = dayChange(r?.quote, series[id]);
    return (
      <button className="tp-hero" onClick={() => void run(api.openMain(id))}>
        <span className="tp-hero-name">
          {t.markets[id]}
          <em className="tp-tag">{t.inMenuBar}</em>
          {r && r.status !== "live" && (
            <em className={"pill " + tone(r.status)}>{statusLabel(r, t)}</em>
          )}
        </span>
        <span className="tp-hero-price">
          <b>{fmt(r?.quote?.price)}</b>
          <small>{unitOf(id, t)}</small>
          <span className={trendClass(change?.abs)}>
            {change ? `${signed(change.abs)}  ${signed(change.pct)}%` : "—"}
          </span>
        </span>
        <Sparkline
          bars={series[id]?.intraday ?? []}
          unit={unitOf(id, t)}
          trend={change ? trendClass(change.abs) : undefined}
        />
      </button>
    );
  };

  const row = (id: string) => {
    const r = reading(id);
    const change = dayChange(r?.quote, series[id]);
    const mark = bankMarks[en.short[id]];
    const isPinned = pinned === id;
    return (
      <div className="tp-row" key={id}>
        <button className="tp-open" onClick={() => void run(api.openMain(id))}>
          <span className="tp-name">
            {mark ? <img className="bank-mark" src={mark} alt="" /> : <i className="tp-blank" />}
            {t.short[id]}
            {id.startsWith("jd_") && <small className="watch-channel">JD</small>}
            {r && r.status !== "live" && (
              <i className={"dot " + tone(r.status)} title={statusLabel(r, t)} />
            )}
          </span>
          <Sparkline
            bars={series[id]?.intraday ?? []}
            unit={unitOf(id, t)}
            trend={change ? trendClass(change.abs) : undefined}
          />
          <span className="tp-quote">
            <b>{fmt(r?.quote?.price)}</b>
            <em className={"badge " + trendClass(change?.pct)}>
              {change ? signed(change.pct) + "%" : "—"}
            </em>
          </span>
        </button>
        <button
          className={"tp-pin" + (isPinned ? " on" : "")}
          title={isPinned ? t.inMenuBar : t.pinTo + tray}
          aria-label={(isPinned ? t.inMenuBar : t.pinTo + tray) + " · " + t.markets[id]}
          aria-pressed={isPinned}
          disabled={isPinned}
          onClick={() => void run(api.pin(id))}
        >
          {icon.pin}
        </button>
      </div>
    );
  };

  return (
    <div className="tray-panel">
      <header className="tp-head">
        <span className="brand">
          <img src={logo} alt="" />
          Troy
        </span>
        <span className="tp-time">
          {latest ? `${clock(latest, false)} · ${t.beijing}` : t.waiting}
        </span>
      </header>
      {hero && heroBlock(hero)}
      <div className="tp-list">
        {!data && <p className="empty">{t.panelEmpty}</p>}
        {data &&
          groups.map(([title, ids]) => (
            <section key={title}>
              <h2>{title}</h2>
              {ids.map(row)}
            </section>
          ))}
      </div>
      <footer className="tp-foot">
        {(error || alert) && (
          <p className={error ? "tp-error" : "tp-alert"} role={error ? "alert" : undefined}>
            {error ||
              (alert &&
                `${t.lastAlert} · ${clock(alert.time, false)} ${t.short[alert.market]} ${fmt(alert.price)}`)}
          </p>
        )}
        <div className="tp-actions">
          {fx && (
            <span className="tp-fx">
              USD/CNY <b>{fx.price.toFixed(4)}</b>
            </span>
          )}
          <button className="ghost" onClick={() => void run(api.quitApp())}>
            {t.panelQuit}
          </button>
          <button className="primary" onClick={() => void run(api.openMain(null))}>
            {t.panelOpen}
          </button>
        </div>
      </footer>
    </div>
  );
}
