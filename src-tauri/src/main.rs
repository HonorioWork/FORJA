#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Abrir FORJA", true, Some("Ctrl+Shift+F"))?;
            let startup = CheckMenuItem::with_id(
                app, "startup", "Iniciar com o Windows", true,
                app.autolaunch().is_enabled().unwrap_or(false), None::<&str>,
            )?;
            let quit = MenuItem::with_id(app, "quit", "Sair do FORJA", true, Some("Ctrl+Q"))?;
            let menu = Menu::with_items(app, &[&open, &startup, &quit])?;
            let tray = TrayIconBuilder::new().tooltip("FORJA").menu(&menu)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "open" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.unminimize();
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "startup" => {
                        let launch = app.autolaunch();
                        match startup.is_checked() {
                            Ok(true) => { let _ = launch.enable(); }
                            Ok(false) => { let _ = launch.disable(); }
                            Err(error) => eprintln!("FORJA: {error}"),
                        }
                        let _ = startup.set_checked(launch.is_enabled().unwrap_or(false));
                    }
                    "quit" => app.exit(0),
                    _ => {}
                });
            if let Some(icon) = app.default_window_icon() {
                tray.icon(icon.clone()).build(app)?;
            } else {
                tray.build(app)?;
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.hide().is_ok() { api.prevent_close(); }
            }
        })
        .run(tauri::generate_context!())
        .expect("Não foi possível iniciar o FORJA");
}
