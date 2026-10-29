use tauri::Manager;

mod market;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // 应用启动时的初始化逻辑
            if let Some(window) = app.get_webview_window("main") {
                // 监听窗口事件
                window.on_window_event(|event| {
                    if let tauri::WindowEvent::CloseRequested { .. } = event {
                        // 窗口关闭前的清理逻辑
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            market::fetch_quote,
            market::fetch_chart,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
