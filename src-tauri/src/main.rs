// Muse Multi Account Launcher - Rust backend (Tauri v2)
// Plain and small on purpose: no Electron, no extra plugins.
// Each Muse account opens in its own WebView window with its own
// data directory, so cookies and logins never mix between accounts.
// The user logs in once per account inside that window. No password
// is ever asked for or stored by this app.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const MUSE_URL: &str = "https://muse.ai";
const IP_CHECK_URL: &str = "https://www.whatismyip.com/";

#[derive(Serialize)]
struct VpnInfo {
    server_ip: String,
    endpoint: String,
    city: String,
    country: String,
    tunnel: String,
    note: String,
}

#[tauri::command]
fn get_vpn_info() -> VpnInfo {
    VpnInfo {
        server_ip: "3.25.170.197".to_string(),
        endpoint: "3.25.170.197:51820".to_string(),
        city: "Sydney".to_string(),
        country: "Australia".to_string(),
        tunnel: "windows-laptop".to_string(),
        note: "Ye IP Sydney, Australia ka hai, Canada ka nahi. Muse kholne se pehle WireGuard app me tunnel Active check kar lein.".to_string(),
    }
}

/// Base folder that holds one subfolder per account profile.
#[tauri::command]
fn get_profiles_dir(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("profiles");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.to_string_lossy().to_string())
}

/// Resolve the profile folder for one account. Rejects any id that
/// tries to escape the profiles folder.
fn profile_path(app: &AppHandle, account_id: &str) -> Result<PathBuf, String> {
    if account_id.is_empty()
        || account_id.contains('/')
        || account_id.contains('\\')
        || account_id.contains("..")
    {
        return Err("Invalid account id".into());
    }
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("profiles")
        .join(account_id))
}

fn dir_size(path: &PathBuf) -> u64 {
    let mut total: u64 = 0;
    let mut stack: Vec<PathBuf> = vec![path.clone()];
    while let Some(dir) = stack.pop() {
        if let Ok(entries) = fs::read_dir(&dir) {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.is_dir() {
                    stack.push(p);
                } else if let Ok(meta) = entry.metadata() {
                    total = total.saturating_add(meta.len());
                }
            }
        }
    }
    total
}

#[tauri::command]
fn profile_size(app: AppHandle, account_id: String) -> u64 {
    match profile_path(&app, &account_id) {
        Ok(p) => dir_size(&p),
        Err(_) => 0,
    }
}

/// Delete a profile folder and recreate it empty. This logs that
/// account out, the frontend warns the user before calling this.
#[tauri::command]
fn clear_profile(app: AppHandle, account_id: String) -> Result<u64, String> {
    let window_label = format!("muse-{}", account_id);
    if let Some(win) = app.get_webview_window(&window_label) {
        let _ = win.close();
    }
    let path = profile_path(&app, &account_id)?;
    let freed = dir_size(&path);
    if path.exists() {
        fs::remove_dir_all(&path).map_err(|e| e.to_string())?;
    }
    fs::create_dir_all(&path).map_err(|e| e.to_string())?;
    Ok(freed)
}

/// Open muse.ai for one account in its own isolated WebView window.
/// If the window is already open, bring it to the front instead.
#[tauri::command]
fn open_account(app: AppHandle, account_id: String, label: String) -> Result<(), String> {
    let window_label = format!("muse-{}", account_id);
    if let Some(win) = app.get_webview_window(&window_label) {
        win.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    let data_dir = profile_path(&app, &account_id)?;
    fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;
    let title = format!("Muse - {}", label);
    WebviewWindowBuilder::new(
        &app,
        window_label,
        WebviewUrl::External(MUSE_URL.parse().unwrap()),
    )
    .title(title)
    .inner_size(1100.0, 750.0)
    .data_directory(data_dir)
    .build()
    .map_err(|e| e.to_string())?;
    Ok(())
}

/// Open an IP check page in its own window.
#[tauri::command]
fn open_ip_check(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("ip-check") {
        win.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    WebviewWindowBuilder::new(
        &app,
        "ip-check",
        WebviewUrl::External(IP_CHECK_URL.parse().unwrap()),
    )
    .title("IP Check - whatismyip.com")
    .inner_size(900.0, 650.0)
    .build()
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_vpn_info,
            get_profiles_dir,
            profile_size,
            clear_profile,
            open_account,
            open_ip_check
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
