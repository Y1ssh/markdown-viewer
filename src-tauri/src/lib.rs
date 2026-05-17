use serde::Serialize;
use std::path::PathBuf;
use tauri::{Emitter, Manager};

// Prefer the discrete GPU on hybrid-GPU laptops (NVIDIA Optimus / AMD switchable).
// These exported symbols are read by the vendor drivers at process load time.
#[cfg(target_os = "windows")]
#[no_mangle]
#[used]
pub static NvOptimusEnablement: u32 = 1;

#[cfg(target_os = "windows")]
#[no_mangle]
#[used]
pub static AmdPowerXpressRequestHighPerformance: u32 = 1;

#[derive(Serialize, Clone)]
struct OpenFilePayload {
    path: String,
    contents: String,
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_file(path: String, contents: String) -> Result<(), String> {
    std::fs::write(&path, contents).map_err(|e| e.to_string())
}

#[tauri::command]
fn close_window(window: tauri::Window) -> Result<(), String> {
    window.close().map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_maximize(window: tauri::Window) -> Result<(), String> {
    if window.is_maximized().map_err(|e| e.to_string())? {
        window.unmaximize().map_err(|e| e.to_string())?;
    } else {
        window.maximize().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn minimize_window(window: tauri::Window) -> Result<(), String> {
    window.minimize().map_err(|e| e.to_string())
}

fn cli_open_path() -> Option<PathBuf> {
    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        if arg.starts_with("--") {
            continue;
        }
        let p = PathBuf::from(&arg);
        if p.exists() {
            return Some(p);
        }
    }
    None
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_file,
            write_file,
            close_window,
            toggle_maximize,
            minimize_window,
        ])
        .setup(|app| {
            if let Some(path) = cli_open_path() {
                if let Ok(contents) = std::fs::read_to_string(&path) {
                    let payload = OpenFilePayload {
                        path: path.to_string_lossy().to_string(),
                        contents,
                    };
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.emit("open-file", payload);
                    }
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
