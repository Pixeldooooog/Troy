//! Menu bar panel: a small borderless window under the tray icon (above it on a
//! bottom taskbar), opened by a left click and hidden when it loses focus.
//! The native menu stays on right click. The window is created on first use and
//! then only shown and hidden.
#[cfg(target_os = "macos")]
use std::sync::OnceLock;
use std::{
    sync::Mutex,
    time::{Duration, Instant},
};
use tauri::{
    AppHandle, Manager, PhysicalPosition, Rect, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
use troy_core::market::Instrument;

pub const LABEL: &str = "panel";
const WIDTH: f64 = 340.0;
const HEIGHT: f64 = 548.0;
const GAP: f64 = 6.0;
const MARGIN: f64 = 8.0;

/// When the panel last hid. The click on the tray icon that took focus away
/// from the panel arrives after the blur, and must not reopen it.
#[derive(Default)]
pub struct LastHidden(Mutex<Option<Instant>>);

/// A rectangle in physical pixels: x, y, width, height.
type Area = (f64, f64, f64, f64);

/// Top-left corner for the panel: centred under the icon when the icon is in
/// the top half of the screen (macOS menu bar), above it otherwise (Windows
/// taskbar), and kept inside the work area.
fn placement(icon: Area, work: Area, panel: (f64, f64), scale: f64) -> (f64, f64) {
    let (ix, iy, iw, ih) = icon;
    let (wx, wy, ww, wh) = work;
    let (pw, ph) = panel;
    let margin = MARGIN * scale;
    let x = (ix + iw / 2.0 - pw / 2.0).clamp(wx + margin, (wx + ww - pw - margin).max(wx + margin));
    let y = if iy + ih / 2.0 < wy + wh / 2.0 {
        (iy + ih).max(wy) + GAP * scale
    } else {
        iy.min(wy + wh) - ph - GAP * scale
    };
    (x, y)
}

fn window(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    if let Some(w) = app.get_webview_window(LABEL) {
        return Ok(w);
    }
    let builder = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("index.html".into()))
        .title("Troy")
        .inner_size(WIDTH, HEIGHT)
        .resizable(false)
        .decorations(false)
        .transparent(true)
        // macOS draws the shadow around the rounded card; on Windows a native
        // shadow would outline the transparent square corners.
        .shadow(cfg!(target_os = "macos"))
        .always_on_top(true)
        .skip_taskbar(true)
        .visible(false)
        .initialization_script("window.__TROY_VIEW__ = 'panel';");
    #[cfg(target_os = "macos")]
    let builder = builder.visible_on_all_workspaces(true);
    builder.build()
}

/// Left click on the tray icon: show the panel under it, or hide it.
pub fn toggle(app: &AppHandle, icon: Rect) {
    let w = match window(app) {
        Ok(w) => w,
        Err(e) => {
            eprintln!("{e}");
            return;
        }
    };
    if w.is_visible().unwrap_or(false) {
        hide(app);
        return;
    }
    let just_hidden = app
        .state::<LastHidden>()
        .0
        .lock()
        .unwrap()
        .is_some_and(|t| t.elapsed() < Duration::from_millis(300));
    if just_hidden {
        return;
    }
    place(&w, icon);
    let _ = w.show();
    let _ = w.set_focus();
}

fn place(w: &WebviewWindow, icon: Rect) {
    let monitor = w
        .monitor_from_point(
            icon.position.to_physical::<f64>(1.0).x,
            icon.position.to_physical::<f64>(1.0).y,
        )
        .ok()
        .flatten()
        .or_else(|| w.primary_monitor().ok().flatten());
    let Some(monitor) = monitor else { return };
    let scale = monitor.scale_factor();
    let pos = icon.position.to_physical::<f64>(scale);
    let size = icon.size.to_physical::<f64>(scale);
    let work = monitor.work_area();
    let (x, y) = placement(
        (pos.x, pos.y, size.width, size.height),
        (
            work.position.x as f64,
            work.position.y as f64,
            work.size.width as f64,
            work.size.height as f64,
        ),
        (WIDTH * scale, HEIGHT * scale),
        scale,
    );
    let _ = w.set_position(PhysicalPosition::new(x.round() as i32, y.round() as i32));
}

#[cfg(target_os = "macos")]
extern "C" {
    fn install_troy_outside_click_monitor(callback: extern "C" fn());
}

#[cfg(target_os = "macos")]
static APP: OnceLock<AppHandle> = OnceLock::new();

#[cfg(target_os = "macos")]
extern "C" fn clicked_elsewhere() {
    if let Some(app) = APP.get() {
        hide(app);
    }
}

/// Hides the panel when the user clicks in another app (macOS). Focus loss
/// alone misses the cases where macOS never made the panel key.
pub fn watch_outside_clicks(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        let _ = APP.set(app.clone());
        // AppKit monitors are installed from the main thread; setup runs there.
        unsafe { install_troy_outside_click_monitor(clicked_elsewhere) };
    }
    #[cfg(not(target_os = "macos"))]
    let _ = app;
}

pub fn hide(app: &AppHandle) {
    if let Some(w) = app.get_webview_window(LABEL) {
        if w.is_visible().unwrap_or(false) {
            let _ = w.hide();
            *app.state::<LastHidden>().0.lock().unwrap() = Some(Instant::now());
        }
    }
}

#[tauri::command]
pub fn hide_panel(app: AppHandle) {
    hide(&app);
}

/// Opens the main window, on a market's detail page when one is given.
#[tauri::command]
pub fn open_main(app: AppHandle, market: Option<Instrument>) {
    hide(&app);
    crate::windows::open_main(&app, market.map(Instrument::id));
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[cfg(test)]
mod tests {
    use super::placement;

    #[test]
    fn opens_under_a_menu_bar_icon_and_above_a_taskbar_icon() {
        // macOS, 2× display: icon in the menu bar, work area below it.
        let mac = placement(
            (2400.0, 0.0, 60.0, 48.0),
            (0.0, 48.0, 3024.0, 1916.0),
            (680.0, 1096.0),
            2.0,
        );
        assert_eq!(mac, (2090.0, 60.0));
        // Windows, 1×: icon in a bottom taskbar, work area above it.
        let win = placement(
            (1800.0, 1050.0, 24.0, 30.0),
            (0.0, 0.0, 1920.0, 1040.0),
            (340.0, 548.0),
            1.0,
        );
        assert_eq!(win, (1572.0, 486.0));
    }

    #[test]
    fn stays_inside_the_work_area_near_the_screen_edge() {
        let (x, _) = placement(
            (1890.0, 0.0, 24.0, 24.0),
            (0.0, 24.0, 1920.0, 1056.0),
            (340.0, 548.0),
            1.0,
        );
        assert_eq!(x, 1920.0 - 340.0 - 8.0);
    }
}
