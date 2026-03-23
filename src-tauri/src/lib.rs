use tauri_plugin_global_shortcut::{
	Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState,
};

mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
	tauri::Builder::default()
		.plugin(tauri_plugin_global_shortcut::Builder::new().build())
		.plugin(tauri_plugin_dialog::init())
		.invoke_handler(tauri::generate_handler![
			commands::get_app_icon,
			commands::launch_app,
			commands::save_config,
			commands::load_config,
			commands::toggle_launcher_window,
		])
		.setup(|app| {
			let shortcut =
				Shortcut::new(Some(Modifiers::CONTROL), Code::Space);
			let app_handle = app.handle().clone();
			app.global_shortcut().on_shortcut(
				shortcut,
				move |_app, _shortcut, event| {
					if event.state == ShortcutState::Pressed {
						let _ = commands::do_toggle_launcher(&app_handle);
					}
				},
			)?;
			Ok(())
		})
		.run(tauri::generate_context!())
		.expect("error while running tauri application");
}
