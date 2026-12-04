<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/troy-banner-dark.webp">
    <img src="assets/troy-banner-light.webp" width="100%" alt="Troy, a floppy-eared dog beside a gold assay balance">
  </picture>
</p>

<h3 align="center">Track bank gold accounts, Shanghai gold and international spot in one window.</h3>

<p align="center">
  <a href="https://github.com/Pixeldooooog/Troy/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Pixeldooooog/Troy?style=flat-square&color=8A6A1F"></a>
  <a href="https://github.com/Pixeldooooog/Troy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Pixeldooooog/Troy/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-365854?style=flat-square"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a><br>
  <a href="#install">Install</a> ·
  <a href="#features">Features</a> ·
  <a href="#markets">Markets</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="#development">Development</a>
</p>

---

Named for the troy ounce, Troy follows five bank gold accounts, Shanghai Gold Exchange Au99.99 and XAU/USD. Pin a quote to your Mac menu bar or check it from the Windows tray. Holdings, price targets and sampled history stay on your computer.

<a id="install"></a>

## Install

Download the latest build from [GitHub Releases](https://github.com/Pixeldooooog/Troy/releases/latest).

| Platform                          | File                                | Notes                                      |
| :-------------------------------- | :---------------------------------- | :----------------------------------------- |
| macOS 14+ (Apple Silicon & Intel) | `Troy-vX.Y.Z-macOS-universal.dmg`   | Open the DMG and drag Troy to Applications |
| Windows 11 x64                    | `Troy-vX.Y.Z-Windows-x64-setup.exe` | Run the installer                          |

> [!NOTE]
> The Mac app is ad hoc signed and not notarized, so allow it under **System Settings → Privacy & Security** on first launch. The Windows installer is unsigned and SmartScreen may warn. Every release ships a `SHA256SUMS.txt`.

Open **Settings → About** and choose **Check for updates** to check immediately. Automatic checks cache a successful result for 24 hours. When a new version appears, you can read the release notes, open the download page or install the signed update and restart.

<a id="features"></a>

## Reading the dashboard

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/overview-en-dark.webp">
  <img width="100%" src="assets/overview-en-light.webp" alt="Troy Overview with bank logos, watchlist sparklines, portfolio totals and a multi-market trend chart">
</picture>

<sub>Troy 2.2.0 · simulated quotes and holdings · times in Beijing time (UTC+8)</sub>

| View                | What you can do                                                                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Holdings**        | See purchase price, redemption price and spread. Hover over a sparkline for the last quote in that minute. Pin an account from its card. Enter grams and cost for a portfolio valuation and unrealized P&L.                                                                                                                  |
| **Comparison**      | Hover or focus the chart and use the arrow keys to read the original price and unit for each market at one minute. Choose window change (%), CNY/g or USD/oz. Click a legend item to show or hide its line.                                                                                                                  |
| **Market detail**   | Switch between intraday, 1- or 5-minute candles, and daily, weekly or monthly candles. Quote time and collection time have separate labels. Scroll or pinch on the chart to zoom the time axis, drag to pan and double-click to reset. Swipe horizontally across an unzoomed chart to move between markets in sidebar order. |
| **Purchase prices** | Rank comparable CNY accounts and see each bank’s premium to the lowest quote within the comparison window.                                                                                                                                                                                                                   |
| **Price alerts**    | Set a target per market. Drag its chart line or click its price tag, type a value and press Enter. A qualifying quote at or below the target triggers once and re-arms after a rise above it. Reopen the window from the Mac menu bar or Windows tray.                                                                       |
| **Settings**        | Use the gear at the bottom left to change language, theme, market colors, launch at login and automatic update checks. When a new stable release is available, Troy offers its download page. In Settings you can also choose to install a matching signed update and restart.                                               |

**New in 2.2.** Open Calculator in the sidebar to estimate the break-even sale price for all or part of a bank gold holding. Enter the purchase amount and verify the fees for your channel. Intraday charts span 09:10–22:30 Beijing time. Left-click the menu bar or tray icon for a panel with every quote, sparklines and one-click pinning; the title shows today's change with an arrow, and the right-click menu marks each market's direction in your rise/fall colors.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/panel-en-dark.webp">
  <img width="300" src="assets/panel-en-light.webp" alt="Troy menu bar panel with the pinned ICBC price, every market's price, change and sparkline, and Open / Quit buttons">
</picture>

<a id="markets"></a>

## Markets

| Market                            | Unit   | Quote                                       | Poll |
| :-------------------------------- | :----- | :------------------------------------------ | ---: |
| ICBC gold accumulation            | CNY/g  | Purchase price, redemption shown separately |  5 s |
| China Merchants Bank gold account | CNY/g  | Customer purchase price, with redemption    |  5 s |
| CCB gold accumulation             | CNY/g  | Official purchase and redemption prices     |  5 s |
| Minsheng gold (JD Finance)        | CNY/g  | Reference price, no redemption              |  5 s |
| Zheshang gold (JD Finance)        | CNY/g  | Reference price, no redemption              |  5 s |
| Shanghai Gold Exchange Au99.99    | CNY/g  | Official delayed quote                      | 30 s |
| International spot gold XAU/USD   | USD/oz | Live proxy quote                            | 10 s |
| USD/CNY                           | —      | Used only for unit conversion               | 60 s |

**Quote time and collection time.** The table lists default request intervals. In Settings, track one bank at 3, 5 or 10 seconds. When a feed fails, only that feed slows down; it resumes its configured interval after a successful request. The public SGE table carries a trading date. Its intraday chart uses timestamps from the exchange’s minute feed. [SGE delayed quotes](https://www.sge.com.cn/sjzx/yshqbg)

**Comparing units.** The CNY/g price axis converts spot gold using the available USD/CNY reference rate and grams per troy ounce. The chart identifies the reference rate used for conversion. The USD/oz axis shows the native spot price. Choose % to compare each market with its own first quote in the window.

<a id="usage"></a>

## Usage

1. Click the drawer beside **Overview** to manage your accounts, or open **Settings → Holdings**. Grams and cost are optional and enable P&L.
2. The **Overview** shows your holdings, relative performance, benchmarks and the price ranking. Click any card or ticker item for details. The scrolling ticker appears while the sidebar is collapsed.
3. On a market's page, **pin it to the menu bar or tray** or **set a price alert**.

| Shortcut                  | Action         |
| :------------------------ | :------------- |
| <kbd>⌘</kbd> <kbd>1</kbd> | Go to overview |
| <kbd>⌘</kbd> <kbd>\</kbd> | Toggle sidebar |
| <kbd>⌘</kbd> <kbd>,</kbd> | Open settings  |

Use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd> on Windows.

On macOS, closing the window, pressing <kbd>⌘</kbd> <kbd>Q</kbd> or quitting from the Dock hides the window and Dock icon while sampling continues. Choose **Open Troy** in the menu bar to bring it back and **Quit Troy** to quit.

<a id="faq"></a>

## FAQ

<details>
<summary><b>How is the day change calculated?</b></summary>

Against the source's official previous close where one is published (spot gold, USD/CNY), otherwise against the last quote this computer recorded on the previous Beijing calendar day. Hover the change to see which. Without either, it shows "—".

</details>

<details>
<summary><b>Why value holdings at the redemption price?</b></summary>

It's what you would get if you sold now. Markets without a redemption price (the two JD Finance products) fall back to the purchase price.

</details>

<details>
<summary><b>Where are my holdings stored?</b></summary>

Holdings and preferences are stored on this computer in `quotes.sqlite3` alongside sampled quotes and alert targets.

</details>

<details>
<summary><b>Why are parts of the chart blank?</b></summary>

The SGE intraday chart uses minutes published by the exchange. Other markets use quotes sampled on this computer. Missing minutes leave gaps in the chart.

</details>

<details>
<summary><b>Where did the Swift version go?</b></summary>

Troy 1.x was a native SwiftUI app for macOS. Troy 2 replaces it on both platforms and imports its data on first launch. The Swift source remains available under the `v1.*` tags.

</details>

<details>
<summary><b>I upgraded from 2.0.x. What carries over?</b></summary>

From 2.1 the app identifier is `com.pixeldooooog.troy` (it was `local.goldmonitor.desktop`). On first launch Troy copies the old database, so quote history, alerts and the pinned market carry over; the old files stay in place. Language, theme and holdings entered in the 2.0.x window were kept in webview storage and need to be set once more. macOS asks for notification permission again.

</details>

<a id="development"></a>

## Development

```sh
make setup   # install locked dependencies and enable git hooks
make dev     # work on the UI in a browser with simulated quotes
make app     # start the native Troy Dev app with live feeds
make check   # docs, versions, formatting, ESLint, Vitest, build, Rust tests and Clippy
```

- [Development guide](docs/guides/development.md) (Chinese): toolchain, debugging, local data
- [Architecture](docs/architecture.md) (Chinese): how sampling, storage and alerts run in one Rust process
- [Release guide](docs/guides/release.md) (Chinese): CI, update signing and the release pipeline
- [Documentation index](docs/README.md) (Chinese)
- [AGENTS.md](AGENTS.md): conventions for contributors and AI coding agents

## License

[MIT](LICENSE) © Pixeldooooog
