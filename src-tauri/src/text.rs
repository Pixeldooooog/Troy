//! Tray and notification strings. The window has its own copy in `src/i18n`.
use troy_core::{
    market::Instrument,
    storage::{Alert, Lang},
};

pub struct Text {
    pub my_gold: &'static str,
    pub other_banks: &'static str,
    pub benchmarks: &'static str,
    pub open: &'static str,
    pub quit: &'static str,
    pub last_alert: &'static str,
    pub quoted: &'static str,
    pub observed: &'static str,
    pub beijing: &'static str,
}

pub fn text(lang: Lang) -> &'static Text {
    match lang {
        Lang::Zh => &Text {
            my_gold: "我的积存金",
            other_banks: "其他银行",
            benchmarks: "市场基准",
            open: "打开 Troy",
            quit: "退出 Troy",
            last_alert: "最近提醒",
            quoted: "报价",
            observed: "采集",
            beijing: "北京时间",
        },
        Lang::En => &Text {
            my_gold: "My gold",
            other_banks: "Other banks",
            benchmarks: "Benchmarks",
            open: "Open Troy",
            quit: "Quit Troy",
            last_alert: "Last alert",
            quoted: "Quoted",
            observed: "Observed",
            beijing: "Beijing time",
        },
    }
}

pub fn market(m: Instrument, lang: Lang) -> &'static str {
    match lang {
        Lang::Zh => m.name(),
        Lang::En => m.name_en(),
    }
}

/// Price unit, matching the window's `units` strings.
pub fn unit(m: Instrument, lang: Lang) -> &'static str {
    match (m, lang) {
        (Instrument::Spot, Lang::Zh) => "美元/盎司",
        (Instrument::Spot, Lang::En) => "USD/oz",
        (Instrument::Uob, Lang::Zh) => "新元/克",
        (Instrument::Uob, Lang::En) => "SGD/g",
        (_, Lang::Zh) => "元/克",
        (_, Lang::En) => "CNY/g",
    }
}

/// Alert notification: the market in the title, then the price, the target and
/// how far past it the price went. Alerts fire at or below the target.
pub fn alert_message(a: &Alert, lang: Lang) -> (String, String) {
    let name = market(a.market, lang);
    let unit = unit(a.market, lang);
    let gap = a.price - a.target;
    let below = gap <= -0.005;
    let gap = format!("−{:.2}", gap.abs());
    match lang {
        Lang::Zh => (
            format!("到价提醒 · {name}"),
            if below {
                format!("{:.2} {unit}，已低于目标 {:.2}（{gap}）", a.price, a.target)
            } else {
                format!("{:.2} {unit}，已到达目标价", a.price)
            },
        ),
        Lang::En => (
            format!("Price alert · {name}"),
            if below {
                format!(
                    "{:.2} {unit}, below your {:.2} target ({gap})",
                    a.price, a.target
                )
            } else {
                format!("{:.2} {unit}, at your target", a.price)
            },
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn alert(market: Instrument, price: f64, target: f64) -> Alert {
        Alert {
            market,
            price,
            target,
            time: 0,
        }
    }

    #[test]
    fn alert_names_the_market_and_the_gap() {
        assert_eq!(
            alert_message(&alert(Instrument::Icbc, 935.8, 936.0), Lang::Zh),
            (
                "到价提醒 · 工行".to_string(),
                "935.80 元/克，已低于目标 936.00（−0.20）".to_string()
            )
        );
        assert_eq!(
            alert_message(&alert(Instrument::Spot, 4000.0, 4000.0), Lang::En),
            (
                "Price alert · Spot gold".to_string(),
                "4000.00 USD/oz, at your target".to_string()
            )
        );
    }
}
