//! Window lifecycle that keeps background residency light. Sampling and alerts
//! run in the Rust core, so a hidden window only costs memory: the main window
//! is created on first open (a login-item launch never loads it), and webviews
//! that stay hidden are released and rebuilt on demand.
use std::{
    collections::BTreeMap,
    thread,
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter, Manager, WebviewWindow, WebviewWindowBuilder};

pub const MAIN: &str = "main";

/// How long a hidden window keeps its webview before it is released.
const KEEP: [(&str, Duration); 2] = [
    (MAIN, Duration::from_secs(5 * 60)),
    (crate::panel::LABEL, Duration::from_secs(2 * 60)),
];

/// Shows the main window, creating it if needed; on a market's page when given.
pub fn open_main(app: &AppHandle, market: Option<&str>) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    let window = match app.get_webview_window(MAIN) {
        Some(w) => {
            if let Some(m) = market {
                let _ = app.emit_to(MAIN, "navigate", m);
            }
            w
        }
        None => match create_main(app, market) {
            Ok(w) => w,
            Err(e) => {
                eprintln!("{e}");
                return;
            }
        },
    };
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
}

fn create_main(app: &AppHandle, market: Option<&str>) -> tauri::Result<WebviewWindow> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|w| w.label == MAIN)
        .cloned()
        .ok_or_else(|| tauri::Error::WindowNotFound)?;
    let mut builder = WebviewWindowBuilder::from_config(app, &config)?;
    if let Some(name) = &app.config().product_name {
        builder = builder.title(name);
    }
    // A fresh page cannot hear `navigate` yet, so it reads the market at load.
    if let Some(m) = market {
        builder = builder.initialization_script(format!(
            "window.__TROY_OPEN__ = {};",
            serde_json::to_string(m).unwrap_or_default()
        ));
    }
    builder.build()
}

/// Releases windows that have stayed hidden longer than their keep time. Polls
/// visibility rather than hooking hide events, because macOS Quit hides
/// windows directly in AppKit.
pub fn release_hidden(app: AppHandle) {
    thread::spawn(move || {
        let mut hidden_since: BTreeMap<&str, Instant> = BTreeMap::new();
        loop {
            thread::sleep(Duration::from_secs(30));
            for (label, keep) in KEEP {
                let Some(w) = app.get_webview_window(label) else {
                    hidden_since.remove(label);
                    continue;
                };
                let on_screen = w.is_visible().unwrap_or(true) || w.is_minimized().unwrap_or(false);
                if on_screen {
                    hidden_since.remove(label);
                    continue;
                }
                let since = *hidden_since.entry(label).or_insert_with(Instant::now);
                if since.elapsed() >= keep {
                    hidden_since.remove(label);
                    let _ = w.destroy();
                }
            }
        }
    });
}
