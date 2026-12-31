use tauri::Manager;

/// The user's stylesheet for the window, `open-quickshare/look.css` in the
/// config folder. None when there is no such file.
#[tauri::command]
pub fn get_look(app: tauri::AppHandle) -> Option<String> {
    let config = app.path().config_dir().ok()?;
    std::fs::read_to_string(config.join("open-quickshare/look.css")).ok()
}
