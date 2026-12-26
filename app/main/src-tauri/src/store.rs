use std::{path::PathBuf, sync::Arc, time::Duration};

use rqs_lib::Visibility;
use tauri::{AppHandle, Emitter, Wry};
use tauri_plugin_store::{Store, StoreExt};

fn _get_store(app_handle: &AppHandle) -> Arc<Store<Wry>> {
    app_handle
        .store_builder(".settings.json")
        .auto_save(Duration::from_millis(100))
        .build()
        .unwrap()
}

pub fn init_default(app_handle: &AppHandle) {
    let store = _get_store(app_handle);

    if !store.has("visibility") {
        store.set("visibility", Visibility::Visible as u8);
    }

    if !store.has("filemanager_menu") {
        store.set("filemanager_menu", true);
    }
}

pub fn get_file_manager_menu(app_handle: &AppHandle) -> bool {
    _get_store(app_handle)
        .get("filemanager_menu")
        .and_then(|json| json.as_bool())
        .unwrap_or(true)
}

pub fn set_file_manager_menu(app_handle: &AppHandle, enabled: bool) {
    _get_store(app_handle).set("filemanager_menu", enabled);
}

/// The port same-network transfers arrive on: the `port` setting, else
/// `OPEN_QUICKSHARE_PORT` (the NixOS module sets it, so that a firewall rule
/// can name the port), else None for a random free one.
pub fn get_port(app_handle: &AppHandle) -> Option<u32> {
    let store = _get_store(app_handle);

    store
        .get("port")
        .and_then(|json| json.as_u64().map(|v| v as u32))
        .or_else(|| std::env::var("OPEN_QUICKSHARE_PORT").ok()?.parse().ok())
}

/// Interface names and/or IPv4 addresses the receiver should listen on
/// (`"bind": ["wlan0"]` or `"bind": "192.168.1.5"`). Empty = every interface.
pub fn get_bind(app_handle: &AppHandle) -> Vec<String> {
    let store = _get_store(app_handle);

    match store.get("bind") {
        Some(serde_json::Value::String(s)) => vec![s],
        Some(serde_json::Value::Array(a)) => a
            .iter()
            .filter_map(|v| v.as_str().map(String::from))
            .collect(),
        _ => Vec::new(),
    }
}

pub fn get_visibility(app_handle: &AppHandle) -> Visibility {
    let store = _get_store(app_handle);

    store
        .get("visibility")
        .and_then(|json| json.as_u64().map(Visibility::from_raw_value))
        .unwrap_or(Visibility::Visible)
}

pub fn set_visibility(app_handle: &AppHandle, v: Visibility) -> Result<(), anyhow::Error> {
    let store = _get_store(app_handle);

    store.set("visibility", v as u8);
    app_handle.emit("visibility_updated", ())?;

    Ok(())
}

pub fn get_device_name(app_handle: &AppHandle) -> Option<String> {
    let store = _get_store(app_handle);

    store
        .get("device_name")
        .and_then(|json| json.as_str().map(String::from))
        .filter(|s| !s.trim().is_empty())
}

pub fn get_download_path(app_handle: &AppHandle) -> Option<PathBuf> {
    let store = _get_store(app_handle);

    store
        .get("download_path")
        .and_then(|json| json.as_str().map(PathBuf::from))
}

/// The language picked in Settings: a tag such as "de", or "system".
pub fn get_language(app_handle: &AppHandle) -> Option<String> {
    _get_store(app_handle)
        .get("language")
        .and_then(|json| json.as_str().map(String::from))
}

pub fn get_logging_level(app_handle: &AppHandle) -> Option<String> {
    let store = _get_store(app_handle);

    store
        .get("debug_level")
        .and_then(|json| json.as_str().map(String::from))
}
