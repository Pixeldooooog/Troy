.DEFAULT_GOAL := help

# Windows runners expose Python as `python`; CI overrides this there.
PYTHON ?= python3

.PHONY: help setup dev app check test build clean

help: ## List local commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  make %-6s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

node_modules/.troy-deps: package.json package-lock.json
	npm ci
	@touch $@

setup: node_modules/.troy-deps ## Install locked dependencies and enable git hooks
	git config core.hooksPath .githooks

dev: node_modules/.troy-deps ## Open the dashboard in the browser with simulated quotes
	npm run dev:mock -- --host 127.0.0.1 --port 1431 --strictPort --open

app: export RUST_BACKTRACE ?= 1
app: node_modules/.troy-deps ## Start the native Troy Dev app with live feeds and hot reload
	npm run tauri -- dev --config src-tauri/tauri.dev.conf.json

check: node_modules/.troy-deps ## Run versions, formatting, lint, tests, build, Rust tests, Clippy and docs checks
	$(PYTHON) scripts/check-docs
	npm run version:check
	npm run format:check
	npm run lint
	npm test
	npm run build
	cargo fmt --all --check
	cargo test --workspace --locked
	cargo clippy --workspace --locked --all-targets -- -D warnings

test: node_modules/.troy-deps ## Run frontend and Rust tests only
	npm test
	cargo test --workspace --locked

build: node_modules/.troy-deps ## Build the frontend and the desktop host (releases are built in CI)
	npm run build
	cargo build -p troy-desktop --features custom-protocol --locked

clean: ## Remove frontend build output and Rust build caches
	rm -rf dist .vite
	cargo clean
