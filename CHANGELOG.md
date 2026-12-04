# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

This file starts with the release after 2.1.1. Notes for 2.1.1 and earlier releases
are on [GitHub Releases](https://github.com/Pixeldooooog/Troy/releases).

## [Unreleased]

### Added

- Bank gold calculator for break-even prices, partial redemptions, fees and estimated profit.

### Changed

- Intraday charts use a 09:10–22:30 Beijing time window. The comparison chart starts with one series and keeps separate selections for each price axis.
- New look: light warm-paper and dark Indigo hour gradients, quiet gold accents and light film grain. Texture sits in the sidebar (hatching) and in a halftone band at the top of the trend, detail chart and calculator result cards. Change badges are tinted instead of filled, chart legends are chips, and the detail page puts the chart and its stats on one card with a larger price.
- The comparison chart labels its % axis as measured from the first sample in the window.
- The calculator shows an example amount instead of a fake value, focuses the amount field, puts the results above the fee rules and leads with the price that recovers the whole cost and how far the current redemption price is from it.
- The price alert popover closes when you click outside it.
- The sidebar explains the menu-bar dot and any delayed or stale status dots on screen.
- The scrolling ticker only appears while the sidebar is collapsed.
- The detail chart fills the window height and draws at its real size, so axis labels no longer grow with wide windows.
- One page layout across the app: the same content width, page header and spacing on every page. On wide windows the overview puts the price ranking beside the trend and shows benchmarks as a strip of tiles, so it fits on one screen; the trend plot shortens on shorter windows. On wide windows the calculator keeps its results beside the inputs.
