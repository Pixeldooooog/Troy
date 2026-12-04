# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

This file starts with the release after 2.1.1. Notes for 2.1.1 and earlier releases
are on [GitHub Releases](https://github.com/Pixeldooooog/Troy/releases).

## [Unreleased]

## [2.2.0] - 2026-12-04

### Added

- Bank gold calculator for break-even prices, partial redemptions, fees and estimated profit.
- Menu bar panel: left-click the menu bar (or tray) icon for a small Troy-styled panel with the pinned market's price and intraday sparkline, every market's price and change, one-click pinning, the last alert, and Open / Quit. It closes when you click elsewhere; right-click still opens the native menu.
- Time-axis zoom on the market detail chart: scroll or pinch to zoom around the cursor, drag to pan, double-click or the span chip to reset. The price axis fits the visible bars, the range stats follow the zoomed span, and an alert outside the visible prices is pinned to the chart edge with an arrow instead of stretching the axis.

### Changed

- Lighter in the background: a feed whose quote has not changed for a minute (nights, weekends, holidays) is polled less often, up to once a minute, and returns to its normal pace on the first change. A login-item launch no longer loads the main window, and windows that stay hidden release their webview (main window after 5 minutes, menu bar panel after 2) and are rebuilt when opened.
- Intraday charts use a 09:10–22:30 Beijing time window. The comparison chart starts with one series and keeps separate selections for each price axis.
- New look: light warm-paper and dark Indigo hour gradients, quiet gold accents and light film grain. Texture sits in the sidebar (hatching) and in a halftone band at the top of the trend, detail chart and calculator result cards. Change badges are tinted instead of filled, chart legends are chips, and the detail page puts the chart and its stats on one card with a larger price.
- The comparison chart labels its % axis as measured from the first sample in the window.
- The calculator shows an example amount instead of a fake value, focuses the amount field, puts the results above the fee rules and leads with the price that recovers the whole cost and how far the current redemption price is from it.
- The price alert popover closes when you click outside it.
- The sidebar explains the menu-bar dot and any delayed or stale status dots on screen.
- The scrolling ticker only appears while the sidebar is collapsed.
- The detail chart fills the window height and draws at its real size, so axis labels no longer grow with wide windows.
- One page layout across the app: the same content width, page header and spacing on every page. On wide windows the overview puts the price ranking beside the trend and shows benchmarks as a strip of tiles, so it fits on one screen; the trend plot shortens on shorter windows. On wide windows the calculator keeps its results beside the inputs.
- Overview polish: the holdings summary is a card of three figures above the trend and still fits one screen on wide windows; each holding card shows its own P&L in the card header; benchmark tiles line up their prices and changes; on medium windows the price ranking is a strip of bank tiles right below the holdings.
- Menu bar: a monochrome gold-bar icon that follows light, dark and tinted menu bars; the title adds today's change with an arrow (工行 938.42 ▲0.21%); each market row in the menu shows a red or green direction mark, following your rise/fall colours, and a gold check for the pinned market.
- Price alert notifications name the market in the title and say how far below the target the price went, with its unit.
- The detail page header puts the name and price on one row and the source timing beside the menu-bar and alert buttons, so nothing is cut off on narrower windows.
