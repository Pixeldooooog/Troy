#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]
mod commands;
mod glyph;
mod migrate;
mod panel;
mod text;
mod tray;
mod updates;
mod windows;

use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_notification::NotificationExt;
use troy_core::{feeds::Feeds, monitor::Monitor, storage::Store};

const PRODUCT_ID: &str = "com.pixeldooooog.troy";

/// Passed by the login item so Troy starts in the menu bar / tray only.
const HIDDEN_ARG: &str = "--hidden";

#[cfg(target_os = "macos")]
extern "C" {
    fn install_troy_quit_handler() -> bool;
}

pub fn show(app: &AppHandle) {
    windows::open_main(app, None);
}

fn open_store(app: &tauri::App) -> Result<Store, Box<dyn std::error::Error>> {
    let override_dir = std::env::var_os("TROY_DATA_DIR").map(PathBuf::from);
    let base = app.path().app_data_dir()?;
    let dir = override_dir.clone().unwrap_or_else(|| base.join("v2"));
    std::fs::create_dir_all(&dir)?;
    let legacy = migrate::legacy_base(&base)
        .filter(|_| override_dir.is_none() && app.config().identifier == PRODUCT_ID);
    if let Some(legacy) = &legacy {
        if migrate::adopt_v2(legacy, &dir)? {
            eprintln!("adopted data from {}", legacy.display());
        }
    }
    #[allow(unused_mut)]
    let mut store = Store::open(&dir.join("quotes.sqlite3"))?;
    #[cfg(target_os = "macos")]
    if let Some(legacy) = &legacy {
        migrate::import_swift(&mut store, legacy)?;
    }
    Ok(store)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![HIDDEN_ARG]),
        ))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            commands::snapshot,
            commands::overview,
            commands::history,
            commands::calendar,
            commands::pin,
            commands::set_limit,
            commands::set_chart,
            commands::settings,
            commands::save_settings,
            commands::autostart,
            commands::set_autostart,
            updates::check_update,
            updates::open_update_page,
            updates::install_update,
            panel::open_main,
            panel::hide_panel,
            panel::quit_app,
        ])
        .on_window_event(|w, event| {
            if w.label() == panel::LABEL {
                match event {
                    tauri::WindowEvent::Focused(false) => panel::hide(w.app_handle()),
                    tauri::WindowEvent::CloseRequested { api, .. } => {
                        api.prevent_close();
                        panel::hide(w.app_handle());
                    }
                    _ => {}
                }
                return;
            }
            // Clicking into the main window also dismisses the panel.
            if let tauri::WindowEvent::Focused(true) = event {
                panel::hide(w.app_handle());
            }
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = w.hide();
                #[cfg(target_os = "macos")]
                let _ = w
                    .app_handle()
                    .set_activation_policy(tauri::ActivationPolicy::Accessory);
            }
        })
        .setup(|app| {
            #[cfg(target_os = "macos")]
            // Tauri runs setup on the AppKit main thread after installing its delegate.
            if !unsafe { install_troy_quit_handler() } {
                return Err("无法配置 macOS 菜单栏驻留".into());
            }
            let core = Monitor::new(open_store(app)?)?;
            app.manage(panel::LastHidden::default());
            panel::watch_outside_clicks(app.handle());
            tray::install(app, core.clone())?;
            app.manage(core.clone());

            let handle = app.handle().clone();
            let notifier = core.clone();
            app.manage(core.start(Feeds::new()?, move |alert| {
                let lang = notifier.snapshot().map(|s| s.lang).unwrap_or_default();
                let (title, body) = text::alert_message(&alert, lang);
                if let Err(e) = handle
                    .notification()
                    .builder()
                    .title(title)
                    .body(body)
                    .show()
                {
                    eprintln!("{e}");
                    if let Some(w) = handle.get_webview_window("main") {
                        let _ =
                            w.request_user_attention(Some(tauri::UserAttentionType::Informational));
                    }
                }
            }));

            let hidden = std::env::args().any(|a| a == HIDDEN_ARG);
            #[cfg(target_os = "macos")]
            if hidden {
                app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            }
            if !hidden {
                show(app.handle());
            }
            windows::release_hidden(app.handle().clone());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Troy 桌面宿主启动失败")
        // `app` is only needed on macOS, where the Dock can reopen a released window.
        .run(
            |#[cfg_attr(not(target_os = "macos"), allow(unused_variables))] app, event| match event
            {
                // Released windows must not end the app; explicit quits pass an exit code.
                tauri::RunEvent::ExitRequested {
                    code: None, api, ..
                } => api.prevent_exit(),
                #[cfg(target_os = "macos")]
                tauri::RunEvent::Reopen {
                    has_visible_windows: false,
                    ..
                } => show(app),
                _ => {}
            },
        );
}
