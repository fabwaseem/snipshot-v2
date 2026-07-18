use crate::capture::{
    self, CaptureError, CaptureResult, DisplayCapture, DisplayFrame, DisplayInfo, OverlayWindow,
    WindowInfo,
};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Position, Size, WebviewUrl,
    WebviewWindowBuilder,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum OverlayMode {
    Region,
    Pick,
    Window,
}

#[derive(Debug, Clone)]
pub struct OverlaySession {
    pub frames: Vec<DisplayFrame>,
    pub windows: Vec<OverlayWindow>,
    pub displays: Vec<DisplayInfo>,
}

/// Payload for the transparent window-pick overlay (no screenshot involved).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowOverlaySession {
    pub info: DisplayInfo,
    pub windows: Vec<OverlayWindow>,
}

pub struct OverlayState(pub Mutex<Option<OverlaySession>>);

pub struct DisplayPickLock(pub Mutex<bool>);

#[tauri::command]
pub fn list_displays() -> Result<Vec<DisplayInfo>, CaptureError> {
    capture::list_displays()
}

#[tauri::command]
pub fn capture_fullscreen(display_index: Option<i32>) -> Result<CaptureResult, CaptureError> {
    let (result, _) = capture::capture_display(display_index.unwrap_or(-1))?;
    Ok(result)
}

#[tauri::command]
pub fn capture_display_thumbnail(
    index: usize,
    max_width: Option<u32>,
    max_height: Option<u32>,
) -> Result<CaptureResult, CaptureError> {
    capture::capture_display_thumbnail(index, max_width.unwrap_or(480), max_height.unwrap_or(270))
}

fn close_overlay_windows(app: &AppHandle) {
    let labels: Vec<String> = app
        .webview_windows()
        .keys()
        .filter(|l| l.starts_with("overlay-") || l.as_str() == "capture-ui")
        .cloned()
        .collect();
    for label in labels {
        if let Some(w) = app.get_webview_window(&label) {
            let _ = w.destroy();
        }
    }
}

fn clear_pending(app: &AppHandle) {
    if let Some(state) = app.try_state::<OverlayState>() {
        *state.0.lock().unwrap() = None;
    }
}

fn restore_main_window(app: &AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.set_fullscreen(false);
        let _ = main.set_always_on_top(false);
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
    }
}

fn finish_overlay(app: &AppHandle, result: &CaptureResult) {
    close_overlay_windows(app);
    clear_pending(app);
    restore_main_window(app);
    let _ = app.emit_to("main", "capture-ready", result);
}

/// Hide the main window on the UI thread and wait until it's done.
/// Calling `hide()` from an async worker can race the screen capture —
/// DWM still composites the window for a few frames.
fn hide_main_for_capture(app: &AppHandle) {
    let (tx, rx) = std::sync::mpsc::channel();
    let app2 = app.clone();
    let _ = app.run_on_main_thread(move || {
        if let Some(main) = app2.get_webview_window("main") {
            let _ = main.set_always_on_top(false);
            let _ = main.hide();
            let _ = main.minimize();
        }
        let _ = tx.send(());
    });
    // Block only until the UI thread has applied hide — no artificial delay.
    let _ = rx.recv_timeout(std::time::Duration::from_millis(500));
}

/// One fullscreen overlay window per monitor. Avoids the Windows multi-DPI
/// problems of a single window spanning the whole virtual desktop.
///
/// For speed, the (hidden) overlay windows are created WHILE the monitors are
/// being captured on a background thread — webview init and screen capture are
/// the two slow parts, so overlapping them roughly halves the wait.
fn start_overlay(app: &AppHandle, mode: OverlayMode) -> Result<(), CaptureError> {
    let t0 = std::time::Instant::now();
    close_overlay_windows(app);
    clear_pending(app);
    hide_main_for_capture(app);

    let displays = capture::list_displays()?;
    if displays.is_empty() {
        restore_main_window(app);
        return Err(CaptureError::Message("No displays found".into()));
    }

    // Capture in the background; main window is already hidden above.
    // Window mode is transparent/live: no screen capture at all, just the
    // z-ordered window rects.
    let is_window_mode = mode == OverlayMode::Window;
    let capture_thread = std::thread::spawn(move || {
        if is_window_mode {
            let windows = capture::list_overlay_windows()?;
            Ok((Vec::new(), windows))
        } else {
            capture::capture_all_displays().map(|frames| (frames, Vec::new()))
        }
    });

    let mode_str = match mode {
        OverlayMode::Region => "region",
        OverlayMode::Pick => "pick",
        OverlayMode::Window => "window",
    };

    let mut created = Vec::new();
    for d in &displays {
        let label = format!("overlay-{}", d.index);
        let url = WebviewUrl::App(
            format!("index.html?mode={mode_str}&display={}", d.index).into(),
        );

        let win = WebviewWindowBuilder::new(app, &label, url)
            .title("Snipshot Capture")
            .decorations(false)
            .shadow(false)
            .transparent(is_window_mode)
            .always_on_top(true)
            .skip_taskbar(true)
            .resizable(false)
            .maximizable(false)
            .minimizable(false)
            .closable(false)
            .focused(false)
            .visible(false)
            .build()
            .map_err(|e| {
                CaptureError::Message(format!("Failed to create capture overlay: {e}"))
            });

        let win = match win {
            Ok(w) => w,
            Err(e) => {
                let _ = capture_thread.join();
                close_overlay_windows(app);
                clear_pending(app);
                restore_main_window(app);
                return Err(e);
            }
        };

        // Move to the monitor first (this applies its DPI), then size it in
        // physical pixels so it covers the monitor exactly.
        let _ = win.set_position(Position::Physical(PhysicalPosition::new(d.x, d.y)));
        let _ = win.set_size(Size::Physical(PhysicalSize::new(d.width, d.height)));
        let _ = win.set_position(Position::Physical(PhysicalPosition::new(d.x, d.y)));
        created.push(win);
    }

    let (frames, windows) = match capture_thread.join().unwrap_or_else(|_| {
        Err(CaptureError::Message("Capture thread panicked".into()))
    }) {
        Ok(f) => f,
        Err(e) => {
            close_overlay_windows(app);
            clear_pending(app);
            restore_main_window(app);
            return Err(e);
        }
    };

    if let Some(state) = app.try_state::<OverlayState>() {
        *state.0.lock().unwrap() = Some(OverlaySession {
            frames,
            windows,
            displays: displays.clone(),
        });
    }

    for win in &created {
        let _ = win.show();
        let _ = win.set_always_on_top(true);
    }
    // Focus the primary display's overlay so Esc works immediately.
    if let Some(primary_idx) = displays.iter().position(|d| d.is_primary) {
        if let Some(win) = created.get(primary_idx) {
            let _ = win.set_focus();
        }
    } else if let Some(win) = created.first() {
        let _ = win.set_focus();
    }

    eprintln!(
        "overlay ready: {} display(s), mode={:?}, {}ms",
        displays.len(),
        mode,
        t0.elapsed().as_millis()
    );

    Ok(())
}

// IMPORTANT: these must be async. Sync commands run on the main thread on
// Windows, and creating a WebviewWindow there deadlocks the event loop.
#[tauri::command]
pub async fn start_display_picker(app: AppHandle) -> Result<(), CaptureError> {
    start_overlay(&app, OverlayMode::Pick)
}

#[tauri::command]
pub async fn start_region_overlays(app: AppHandle) -> Result<(), CaptureError> {
    start_overlay(&app, OverlayMode::Region)
}

#[tauri::command]
pub async fn start_window_overlays(app: AppHandle) -> Result<(), CaptureError> {
    start_overlay(&app, OverlayMode::Window)
}

/// Display info + z-ordered (topmost first) window rects for one overlay
/// window of the transparent window-pick mode.
#[tauri::command]
pub fn get_window_overlay_session(
    app: AppHandle,
    display_index: usize,
) -> Result<Option<WindowOverlaySession>, CaptureError> {
    let state = app
        .try_state::<OverlayState>()
        .ok_or_else(|| CaptureError::Message("Overlay state unavailable".into()))?;
    let session = state.0.lock().unwrap();
    let Some(session) = session.as_ref() else {
        return Ok(None);
    };
    let Some(info) = session
        .displays
        .iter()
        .find(|d| d.index == display_index)
        .cloned()
    else {
        return Ok(None);
    };
    Ok(Some(WindowOverlaySession {
        info,
        windows: session.windows.clone(),
    }))
}

/// Capture ONLY the picked window's own content (PrintWindow-based), so
/// anything overlapping it — including our overlays — is never included.
#[tauri::command]
pub async fn finish_window_capture(
    app: AppHandle,
    window_id: u32,
) -> Result<CaptureResult, CaptureError> {
    {
        let state = app
            .try_state::<OverlayState>()
            .ok_or_else(|| CaptureError::Message("Overlay state unavailable".into()))?;
        let guard = state.0.lock().unwrap();
        let session = guard
            .as_ref()
            .ok_or_else(|| CaptureError::Message("No overlay session".into()))?;
        if !session.windows.iter().any(|w| w.id == window_id) {
            return Err(CaptureError::Message("Window not in session".into()));
        }
    }

    let result = capture::capture_window(window_id)?;
    finish_overlay(&app, &result);
    Ok(result)
}

/// Returns the preview + info for one display in the current overlay session.
/// The preview is encoded lazily (fast JPEG) so overlays appear sooner.
#[tauri::command]
pub async fn get_overlay_display(
    app: AppHandle,
    display_index: usize,
) -> Result<Option<DisplayCapture>, CaptureError> {
    let frame = {
        let state = app
            .try_state::<OverlayState>()
            .ok_or_else(|| CaptureError::Message("Overlay state unavailable".into()))?;
        let guard = state.0.lock().unwrap();
        guard
            .as_ref()
            .and_then(|s| s.frames.iter().find(|f| f.info.index == display_index))
            .cloned()
    };
    let Some(frame) = frame else {
        return Ok(None);
    };
    let preview = capture::encode_jpeg_preview(&frame.image, 82)?;
    Ok(Some(DisplayCapture {
        info: frame.info,
        screenshot: preview,
    }))
}

#[tauri::command]
pub async fn confirm_display_capture(
    app: AppHandle,
    display_index: usize,
) -> Result<CaptureResult, CaptureError> {
    if let Some(lock) = app.try_state::<DisplayPickLock>() {
        let mut busy = lock.0.lock().unwrap();
        if *busy {
            return Err(CaptureError::Message("Capture already in progress".into()));
        }
        *busy = true;
    }

    let result = (|| {
        let frame = {
            let state = app
                .try_state::<OverlayState>()
                .ok_or_else(|| CaptureError::Message("Overlay state unavailable".into()))?;
            let guard = state.0.lock().unwrap();
            let session = guard
                .as_ref()
                .ok_or_else(|| CaptureError::Message("No overlay session".into()))?;
            session
                .frames
                .iter()
                .find(|f| f.info.index == display_index)
                .cloned()
                .ok_or_else(|| CaptureError::Message("Display not in session".into()))?
        };

        let shot = capture::encode_frame_png(&frame.image)?;
        finish_overlay(&app, &shot);
        Ok(shot)
    })();

    if let Some(lock) = app.try_state::<DisplayPickLock>() {
        *lock.0.lock().unwrap() = false;
    }
    if result.is_err() {
        restore_main_window(&app);
    }
    result
}

#[tauri::command]
pub async fn finish_region_capture(
    app: AppHandle,
    display_index: usize,
    x: u32,
    y: u32,
    width: u32,
    height: u32,
) -> Result<CaptureResult, CaptureError> {
    let frame = {
        let state = app
            .try_state::<OverlayState>()
            .ok_or_else(|| CaptureError::Message("Overlay state unavailable".into()))?;
        let guard = state.0.lock().unwrap();
        let session = guard
            .as_ref()
            .ok_or_else(|| CaptureError::Message("No overlay session".into()))?;
        session
            .frames
            .iter()
            .find(|f| f.info.index == display_index)
            .cloned()
            .ok_or_else(|| CaptureError::Message("Display not in session".into()))?
    };

    let result = capture::crop_frame(&frame.image, x, y, width, height)?;
    finish_overlay(&app, &result);
    Ok(result)
}

#[tauri::command]
pub async fn cancel_overlay(app: AppHandle) -> Result<(), CaptureError> {
    close_overlay_windows(&app);
    clear_pending(&app);
    restore_main_window(&app);
    Ok(())
}

#[tauri::command]
pub fn list_capture_windows() -> Result<Vec<WindowInfo>, CaptureError> {
    capture::list_windows()
}

#[tauri::command]
pub fn capture_window(id: u32) -> Result<CaptureResult, CaptureError> {
    capture::capture_window(id)
}

#[tauri::command]
pub fn save_image(
    data_b64: String,
    path: String,
    format: Option<String>,
    jpeg_quality: Option<u8>,
) -> Result<(), CaptureError> {
    let fmt = format.unwrap_or_else(|| "png".into());
    let q = jpeg_quality.unwrap_or(95);
    capture::save_image_bytes(&data_b64, &path, &fmt, q)
}

#[tauri::command]
pub fn quick_save_image(
    data_b64: String,
    folder: Option<String>,
    pattern: Option<String>,
    format: Option<String>,
    jpeg_quality: Option<u8>,
) -> Result<String, CaptureError> {
    let folder = folder.unwrap_or_else(capture::default_quick_save_folder);
    let pattern = pattern.unwrap_or_else(|| "timestamp".into());
    let fmt = format.unwrap_or_else(|| "png".into());
    let ext = if fmt.eq_ignore_ascii_case("jpeg") || fmt.eq_ignore_ascii_case("jpg") {
        "jpg"
    } else if fmt.eq_ignore_ascii_case("webp") {
        "webp"
    } else {
        "png"
    };
    let path = capture::quick_save_path(&folder, &pattern, ext)?;
    capture::save_image_bytes(&data_b64, &path, &fmt, jpeg_quality.unwrap_or(95))?;
    Ok(path)
}

#[tauri::command]
pub fn copy_image_clipboard(data_b64: String) -> Result<(), CaptureError> {
    capture::copy_image_to_clipboard(&data_b64)
}

#[tauri::command]
pub fn default_save_folder() -> String {
    capture::default_quick_save_folder()
}

#[tauri::command]
pub fn hide_main_window(app: AppHandle) -> Result<(), CaptureError> {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.set_always_on_top(false);
        let _ = main.hide();
        let _ = main.minimize();
    }
    Ok(())
}

#[tauri::command]
pub fn show_main_window(app: AppHandle) -> Result<(), CaptureError> {
    restore_main_window(&app);
    Ok(())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HotkeyBindings {
    pub fullscreen: String,
    pub region: String,
    pub window: String,
}

#[tauri::command]
pub fn register_hotkeys(app: AppHandle, bindings: HotkeyBindings) -> Result<(), String> {
    #[cfg(desktop)]
    {
        use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};

        let _ = app.global_shortcut().unregister_all();

        let parse = |s: &str| -> Result<Shortcut, String> {
            s.parse::<Shortcut>()
                .map_err(|e| format!("Invalid shortcut '{s}': {e}"))
        };

        for (label, raw) in [
            ("fullscreen", bindings.fullscreen.as_str()),
            ("region", bindings.region.as_str()),
            ("window", bindings.window.as_str()),
        ] {
            let shortcut = match parse(raw) {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("Skipping hotkey {label}: {e}");
                    continue;
                }
            };
            let event_name = format!("hotkey:{label}");
            if let Err(e) = app.global_shortcut().on_shortcut(
                shortcut,
                move |app, _shortcut, event| {
                    use tauri_plugin_global_shortcut::ShortcutState;
                    if event.state() == ShortcutState::Pressed {
                        let _ = app.emit(event_name.as_str(), ());
                    }
                },
            ) {
                eprintln!("Failed to register {label}: {e}");
            }
        }
    }
    let _ = (&app, &bindings);
    Ok(())
}
