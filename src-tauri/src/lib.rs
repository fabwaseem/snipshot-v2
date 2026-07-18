mod capture;
mod commands;

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(commands::OverlayState(std::sync::Mutex::new(None)))
        .manage(commands::DisplayPickLock(std::sync::Mutex::new(false)))
        .setup(|app| {
            #[cfg(desktop)]
            {
                app.handle()
                    .plugin(tauri_plugin_global_shortcut::Builder::new().build())?;
            }

            let fullscreen = MenuItem::with_id(app, "fullscreen", "Capture Fullscreen", true, None::<&str>)?;
            let region = MenuItem::with_id(app, "region", "Capture Region", true, None::<&str>)?;
            let window = MenuItem::with_id(app, "window", "Capture Window", true, None::<&str>)?;
            let show = MenuItem::with_id(app, "show", "Show Snipshot", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&fullscreen, &region, &window, &show, &quit])?;

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .tooltip("Snipshot")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "fullscreen" => {
                        let _ = app.emit("hotkey:fullscreen", ());
                    }
                    "region" => {
                        let _ = app.emit("hotkey:region", ());
                    }
                    "window" => {
                        let _ = app.emit("hotkey:window", ());
                    }
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_displays,
            commands::capture_fullscreen,
            commands::capture_display_thumbnail,
            commands::start_display_picker,
            commands::start_region_overlays,
            commands::start_window_overlays,
            commands::get_overlay_display,
            commands::get_window_overlay_session,
            commands::finish_window_capture,
            commands::confirm_display_capture,
            commands::finish_region_capture,
            commands::cancel_overlay,
            commands::list_capture_windows,
            commands::capture_window,
            commands::save_image,
            commands::quick_save_image,
            commands::copy_image_clipboard,
            commands::default_save_folder,
            commands::hide_main_window,
            commands::show_main_window,
            commands::register_hotkeys,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Snipshot");
}
