use crate::{
    feeds::Feeds,
    market::{candles, chart_prices, CalendarPeriod, Candle, DisplayMode, Instrument, Quote},
    storage::{Alert, BankTracking, Lang, Settings, Store},
};
use anyhow::{ensure, Result};
use chrono::Utc;
use serde::Serialize;
use std::{
    collections::BTreeMap,
    sync::{mpsc, Arc, Mutex},
    thread,
    time::Duration,
};

/// Quote state as a stable code; the window and tray translate it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    /// Fresh quote from the primary source.
    Live,
    /// Fresh, but the source itself is delayed or a daily reference.
    Delayed,
    /// The latest fetch failed or none has finished since launch.
    LastKnown,
    /// The quote is older than its freshness window.
    Stale,
    /// No quote and no attempt yet.
    Waiting,
    /// No quote and the last attempt failed.
    Unavailable,
}
impl Status {
    pub fn label(self, lang: Lang) -> &'static str {
        match (self, lang) {
            (Self::Live, Lang::Zh) => "有效",
            (Self::Delayed, Lang::Zh) => "延时参考",
            (Self::LastKnown, Lang::Zh) => "上次报价",
            (Self::Stale, Lang::Zh) => "报价过期",
            (Self::Waiting, Lang::Zh) => "等待报价",
            (Self::Unavailable, Lang::Zh) => "暂不可用",
            (Self::Live, Lang::En) => "Live",
            (Self::Delayed, Lang::En) => "Delayed",
            (Self::LastKnown, Lang::En) => "Last known",
            (Self::Stale, Lang::En) => "Stale",
            (Self::Waiting, Lang::En) => "Waiting",
            (Self::Unavailable, Lang::En) => "Unavailable",
        }
    }
}
#[derive(Clone, Serialize)]
pub struct Reading {
    pub market: Instrument,
    pub quote: Option<Quote>,
    pub status: Status,
    pub detail: Option<String>,
}
/// Where a day-over-day baseline came from.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Basis {
    /// Previous close published by the source.
    Official,
    /// Last quote recorded locally on the previous Beijing calendar day.
    Local,
}
/// Everything the overview needs for one market, fetched in one call.
#[derive(Clone, Serialize)]
pub struct Trend {
    pub market: Instrument,
    /// 1-minute bars within the Beijing chart session in the market's own unit.
    pub intraday: Vec<Candle>,
    pub prev_close: Option<f64>,
    pub basis: Option<Basis>,
}
#[derive(Serialize)]
pub struct Snapshot {
    pub revision: u64,
    pub readings: Vec<Reading>,
    pub pinned: Instrument,
    pub limits: BTreeMap<String, f64>,
    pub last_alert: Option<Alert>,
    pub storage_error: Option<String>,
    pub chart: (DisplayMode, i64),
    pub legacy_alert: Option<String>,
    pub lang: Lang,
}
struct State {
    tracking: Option<BankTracking>,
    store: Store,
    quotes: BTreeMap<Instrument, Quote>,
    attempts: BTreeMap<Instrument, Option<String>>,
    minutes: BTreeMap<i64, f64>,
    revision: u64,
    storage_error: Option<String>,
}
#[derive(Clone)]
pub struct Monitor(Arc<Mutex<State>>);
pub struct Workers {
    _stop: Vec<mpsc::Sender<()>>,
}
/// Each worker owns its counter, including the separate SGE minute-series feed.
#[derive(Default)]
struct RetryDelay(u32);

impl RetryDelay {
    fn next(&mut self, base: u64, success: bool) -> Duration {
        self.0 = if success { 0 } else { (self.0 + 1).min(7) };
        Duration::from_secs((base << self.0).min(300))
    }
}

/// Polls a feed less often while its quote stays the same — nights, weekends
/// and holidays — without encoding each bank's trading hours. After a minute of
/// identical quotes the interval doubles step by step up to 60 seconds, which
/// keeps every market within its freshness window; the first change restores
/// the normal interval.
#[derive(Default)]
struct QuietDelay(u32);

impl QuietDelay {
    const CEILING: u64 = 60;
    const AFTER_SECS: u64 = 60;

    fn next(&mut self, base: u64, changed: bool) -> u64 {
        if changed || base >= Self::CEILING {
            self.0 = 0;
            return base;
        }
        self.0 = self.0.saturating_add(1);
        let calm = (Self::AFTER_SECS / base.max(1)) as u32;
        if self.0 <= calm {
            return base;
        }
        (base << (self.0 - calm).min(6)).min(Self::CEILING)
    }
}

/// Whether two quotes carry the same market data; the observation time is ignored.
fn same_quote(a: &Quote, b: &Quote) -> bool {
    a.price == b.price
        && a.redemption == b.redemption
        && a.published == b.published
        && a.day == b.day
        && a.high == b.high
        && a.low == b.low
}

impl Monitor {
    pub fn new(store: Store) -> Result<Self> {
        let quotes = store.latest()?.into_iter().map(|q| (q.market, q)).collect();
        Ok(Self(Arc::new(Mutex::new(State {
            tracking: store.settings()?.tracking,
            store,
            quotes,
            attempts: BTreeMap::new(),
            minutes: BTreeMap::new(),
            revision: 0,
            storage_error: None,
        }))))
    }
    pub fn start(&self, feeds: Feeds, notify: impl Fn(Alert) + Send + Sync + 'static) -> Workers {
        let notify = Arc::new(notify);
        let mut stop = vec![];
        for market in Instrument::ALL
            .into_iter()
            .map(Some)
            .chain(std::iter::once(None))
        {
            let (tx, rx) = mpsc::channel();
            stop.push(tx);
            let monitor = self.clone();
            let feeds = feeds.clone();
            let notify = notify.clone();
            let mut retry = RetryDelay::default();
            let mut quiet = QuietDelay::default();
            thread::spawn(move || loop {
                let (base, success) = if let Some(m) = market {
                    let result = feeds.fetch(m);
                    let success = result.is_ok();
                    let changed = match (&result, monitor.0.lock().unwrap().quotes.get(&m)) {
                        (Ok(new), Some(old)) => !same_quote(new, old),
                        _ => true,
                    };
                    if let Some(alert) = monitor.receive(m, result) {
                        notify(alert);
                    }
                    let tracking = monitor.0.lock().unwrap().tracking;
                    let base = tracking
                        .filter(|t| t.bank == m)
                        .map_or(m.interval(), |t| t.seconds);
                    let base = if success {
                        quiet.next(base, changed)
                    } else {
                        base
                    };
                    (base, success)
                } else {
                    let result = feeds.minutes();
                    let success = result.is_ok();
                    if let Ok(points) = result {
                        let mut state = monitor.0.lock().unwrap();
                        // The exchange starts a new feed at night; keep today's earlier minutes.
                        let midnight = CalendarPeriod::Day
                            .bucket(Utc::now().timestamp())
                            .unwrap_or(0);
                        state.minutes.retain(|&time, _| time >= midnight);
                        state
                            .minutes
                            .extend(points.into_iter().filter(|(time, _)| *time >= midnight));
                        state.revision += 1;
                    }
                    (60, success)
                };
                if rx.recv_timeout(retry.next(base, success))
                    != Err(mpsc::RecvTimeoutError::Timeout)
                {
                    break;
                }
            });
        }
        Workers { _stop: stop }
    }
    pub fn receive(&self, m: Instrument, result: Result<Quote>) -> Option<Alert> {
        let mut s = self.0.lock().unwrap();
        s.revision += 1;
        match result {
            Ok(q) => {
                s.attempts.insert(m, None);
                let saved = s.store.record(&q, Utc::now().timestamp());
                s.quotes.insert(m, q);
                match saved {
                    Ok(alert) => {
                        s.storage_error = None;
                        alert
                    }
                    Err(e) => {
                        s.storage_error = Some(e.to_string());
                        None
                    }
                }
            }
            Err(e) => {
                s.attempts.insert(m, Some(e.to_string()));
                None
            }
        }
    }
    pub fn snapshot(&self) -> Result<Snapshot> {
        let s = self.0.lock().unwrap();
        let now = Utc::now().timestamp();
        let pinned = s
            .store
            .preference("menuMarket")?
            .and_then(|id| {
                Instrument::ALL
                    .into_iter()
                    .find(|m| m.id() == id && *m != Instrument::Fx)
            })
            .unwrap_or(Instrument::Icbc);
        let readings = Instrument::ALL
            .into_iter()
            .map(|market| {
                let quote = s.quotes.get(&market).cloned();
                let attempt = s.attempts.get(&market);
                let status = match (&quote, attempt) {
                    (None, None) => Status::Waiting,
                    (None, _) => Status::Unavailable,
                    (Some(_), None | Some(Some(_))) => Status::LastKnown,
                    (Some(q), _) if !q.current(now) => Status::Stale,
                    (Some(q), _) if q.daily || market == Instrument::Sge => Status::Delayed,
                    _ => Status::Live,
                };
                Reading {
                    market,
                    quote,
                    status,
                    detail: attempt.cloned().flatten(),
                }
            })
            .collect();
        Ok(Snapshot {
            revision: s.revision,
            pinned,
            readings,
            limits: s.store.limits()?,
            chart: s.store.chart_settings()?,
            legacy_alert: s.store.preference("lastGoldAlert")?,
            last_alert: s
                .store
                .preference("lastAlert")?
                .map(|s| serde_json::from_str(&s))
                .transpose()?
                .filter(|a: &Alert| a.market != Instrument::Uob),
            storage_error: s.storage_error.clone(),
            lang: s.store.settings()?.lang,
        })
    }
    pub fn settings(&self) -> Result<Settings> {
        self.0.lock().unwrap().store.settings()
    }
    pub fn save_settings(&self, settings: &Settings) -> Result<()> {
        let mut s = self.0.lock().unwrap();
        s.store.save_settings(settings)?;
        s.tracking = settings.tracking;
        s.revision += 1;
        Ok(())
    }
    /// Intraday bars and a day-change baseline for every market in one lock.
    pub fn overview(&self) -> Result<Vec<Trend>> {
        let now = Utc::now().timestamp();
        let s = self.0.lock().unwrap();
        let today = CalendarPeriod::Day.bucket(now).unwrap_or(now);
        Instrument::ALL
            .into_iter()
            .map(|market| {
                let official = s.quotes.get(&market).and_then(|q| q.reference);
                let (prev_close, basis) = match official {
                    Some(close) => (Some(close), Some(Basis::Official)),
                    None => match s.store.last_close(market, today - 86400, today)? {
                        Some(close) => (Some(close), Some(Basis::Local)),
                        None => (None, None),
                    },
                };
                Ok(Trend {
                    market,
                    intraday: Self::history_in(&s, market, 60, DisplayMode::Original, now)?,
                    prev_close,
                    basis,
                })
            })
            .collect()
    }
    pub fn pin(&self, m: Instrument) -> Result<()> {
        let mut s = self.0.lock().unwrap();
        s.store.pin(m)?;
        s.revision += 1;
        Ok(())
    }
    pub fn set_limit(&self, m: Instrument, t: Option<f64>) -> Result<()> {
        let mut s = self.0.lock().unwrap();
        s.store.set_limit(m, t)?;
        s.revision += 1;
        Ok(())
    }
    pub fn set_chart(&self, mode: DisplayMode, seconds: i64) -> Result<()> {
        let mut s = self.0.lock().unwrap();
        s.store.set_chart(mode, seconds)?;
        s.revision += 1;
        Ok(())
    }
    pub fn calendar(&self, market: Instrument, period: CalendarPeriod) -> Result<Vec<Candle>> {
        self.0
            .lock()
            .unwrap()
            .store
            .calendar(market, period, Utc::now().timestamp())
    }
    pub fn history(&self, m: Instrument, seconds: i64, mode: DisplayMode) -> Result<Vec<Candle>> {
        let s = self.0.lock().unwrap();
        Self::history_in(&s, m, seconds, mode, Utc::now().timestamp())
    }
    fn history_in(
        s: &State,
        m: Instrument,
        seconds: i64,
        mode: DisplayMode,
        now: i64,
    ) -> Result<Vec<Candle>> {
        ensure!(matches!(seconds, 60 | 300), "周期应为 1 或 5 分钟");
        let midnight = CalendarPeriod::Day
            .bucket(now)
            .ok_or_else(|| anyhow::anyhow!("Invalid chart date"))?;
        let start = midnight + (9 * 60 + 10) * 60;
        // Include all observations in the final 22:30 minute, never later buckets.
        let end = now.min(midnight + (22 * 60 + 31) * 60 - 1);
        let points = if m == Instrument::Sge {
            // Only the exchange's minute feed supplies intraday timestamps.
            // Polling the delayed table after close must not create fresh candles.
            s.minutes
                .iter()
                .filter(|(t, _)| (start..=end).contains(t))
                .map(|(&time, &price)| (time, price))
                .collect()
        } else {
            s.store.points(m, start, end)?
        };
        let fx = s
            .quotes
            .get(&Instrument::Fx)
            .filter(|q| q.current(now) && matches!(s.attempts.get(&Instrument::Fx), Some(None)))
            .map(|q| q.price);
        Ok(candles(&chart_prices(&points, m, mode, fx), seconds))
    }
}

#[cfg(test)]
mod cadence_tests {
    use super::*;
    #[test]
    fn backoff_is_local_and_resets_to_current_interval() {
        let mut tracked = RetryDelay::default();
        let mut normal = RetryDelay::default();
        for expected in [6, 12, 24, 48, 96, 192, 300, 300] {
            assert_eq!(tracked.next(3, false).as_secs(), expected);
            assert_eq!(normal.next(5, true).as_secs(), 5);
        }
        assert_eq!(tracked.next(5, true).as_secs(), 5);
        assert_eq!(normal.next(60, false).as_secs(), 120);
        assert_eq!(normal.next(60, true).as_secs(), 60);
    }

    #[test]
    fn unchanged_quotes_slow_polling_to_a_minute_and_a_change_restores_it() {
        let mut bank = QuietDelay::default();
        // A minute of identical 5-second quotes keeps the normal pace.
        for _ in 0..12 {
            assert_eq!(bank.next(5, false), 5);
        }
        for expected in [10, 20, 40, 60, 60, 60] {
            assert_eq!(bank.next(5, false), expected);
        }
        assert_eq!(bank.next(5, true), 5);
        assert_eq!(bank.next(5, false), 5);
        // Feeds already at a minute or slower are left alone.
        let mut fx = QuietDelay::default();
        for _ in 0..20 {
            assert_eq!(fx.next(60, false), 60);
        }
    }
}
