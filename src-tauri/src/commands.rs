use std::process::Command;
use tauri::AppHandle;
use tauri::Manager;

#[tauri::command]
pub fn launch_app(exe_path: String) -> Result<(), String> {
	Command::new(&exe_path)
		.spawn()
		.map_err(|e| format!("Failed to launch {}: {}", exe_path, e))?;
	Ok(())
}

#[tauri::command]
pub fn save_config(app: AppHandle, config: String) -> Result<(), String> {
	let config_dir = app
		.path()
		.app_data_dir()
		.map_err(|e| e.to_string())?;
	std::fs::create_dir_all(&config_dir).map_err(|e| e.to_string())?;
	std::fs::write(config_dir.join("config.json"), config)
		.map_err(|e| e.to_string())?;
	Ok(())
}

#[tauri::command]
pub fn load_config(app: AppHandle) -> Result<String, String> {
	let config_dir = app
		.path()
		.app_data_dir()
		.map_err(|e| e.to_string())?;
	let path = config_dir.join("config.json");
	if path.exists() {
		std::fs::read_to_string(path).map_err(|e| e.to_string())
	} else {
		Ok(String::new())
	}
}

pub fn do_toggle_launcher(app: &AppHandle) -> Result<(), String> {
	let launcher = app
		.get_webview_window("launcher")
		.ok_or_else(|| "launcher window not found".to_string())?;
	let visible = launcher.is_visible().map_err(|e| e.to_string())?;
	if visible {
		launcher.hide().map_err(|e| e.to_string())?;
	} else {
		launcher.show().map_err(|e| e.to_string())?;
		launcher.set_focus().map_err(|e| e.to_string())?;
	}
	Ok(())
}

#[tauri::command]
pub fn toggle_launcher_window(app: AppHandle) -> Result<(), String> {
	do_toggle_launcher(&app)
}

#[cfg(windows)]
#[tauri::command]
pub fn get_app_icon(exe_path: String) -> Result<String, String> {
	use std::mem;
	use std::os::windows::ffi::OsStrExt;
	use winapi::um::shellapi::{
		SHGetFileInfoW, SHFILEINFOW, SHGFI_ICON, SHGFI_LARGEICON,
	};
	use winapi::um::wingdi::{
		CreateCompatibleDC, DeleteDC, DeleteObject, GetDIBits,
		BITMAPINFO, BITMAPINFOHEADER, BI_RGB,
	};
	use winapi::um::winuser::{DestroyIcon, GetIconInfo, ICONINFO};

	let wide_path: Vec<u16> = std::ffi::OsStr::new(&exe_path)
		.encode_wide()
		.chain(std::iter::once(0))
		.collect();

	unsafe {
		let mut shfi: SHFILEINFOW = mem::zeroed();
		let result = SHGetFileInfoW(
			wide_path.as_ptr(),
			0,
			&mut shfi,
			mem::size_of::<SHFILEINFOW>() as u32,
			SHGFI_ICON | SHGFI_LARGEICON,
		);

		if result == 0 || shfi.hIcon.is_null() {
			return Err("Failed to extract icon".to_string());
		}

		let hicon = shfi.hIcon;

		let mut icon_info: ICONINFO = mem::zeroed();
		if GetIconInfo(hicon, &mut icon_info) == 0 {
			DestroyIcon(hicon);
			return Err("Failed to get icon info".to_string());
		}

		// Get bitmap dimensions via GetObject
		use winapi::um::wingdi::GetObjectW;
		#[repr(C)]
		struct Bitmap {
			bm_type: i32,
			bm_width: i32,
			bm_height: i32,
			bm_width_bytes: i32,
			bm_planes: u16,
			bm_bits_pixel: u16,
			bm_bits: *mut std::ffi::c_void,
		}
		let mut bm: Bitmap = mem::zeroed();
		GetObjectW(
			icon_info.hbmColor as _,
			mem::size_of::<Bitmap>() as i32,
			&mut bm as *mut _ as _,
		);

		let width = bm.bm_width;
		let height = bm.bm_height;

		if width <= 0 || height <= 0 {
			DeleteObject(icon_info.hbmColor as _);
			DeleteObject(icon_info.hbmMask as _);
			DestroyIcon(hicon);
			return Err("Invalid icon dimensions".to_string());
		}

		let hdc = CreateCompatibleDC(std::ptr::null_mut());

		let mut bmi = BITMAPINFO {
			bmiHeader: BITMAPINFOHEADER {
				biSize: mem::size_of::<BITMAPINFOHEADER>() as u32,
				biWidth: width,
				biHeight: -height,
				biPlanes: 1,
				biBitCount: 32,
				biCompression: BI_RGB,
				biSizeImage: 0,
				biXPelsPerMeter: 0,
				biYPelsPerMeter: 0,
				biClrUsed: 0,
				biClrImportant: 0,
			},
			bmiColors: [mem::zeroed()],
		};

		let pixel_count = (width * height) as usize;
		let mut pixels: Vec<u8> = vec![0u8; pixel_count * 4];

		let scan_lines = GetDIBits(
			hdc,
			icon_info.hbmColor,
			0,
			height as u32,
			pixels.as_mut_ptr() as _,
			&mut bmi,
			0, // DIB_RGB_COLORS
		);

		DeleteDC(hdc);
		DeleteObject(icon_info.hbmColor as _);
		DeleteObject(icon_info.hbmMask as _);
		DestroyIcon(hicon);

		if scan_lines == 0 {
			return Err("Failed to get DIB bits".to_string());
		}

		// Windows returns BGRA, convert to RGBA
		for chunk in pixels.chunks_exact_mut(4) {
			chunk.swap(0, 2);
		}

		// Encode as PNG
		let img =
			image::RgbaImage::from_raw(width as u32, height as u32, pixels)
				.ok_or("Failed to create image from pixel data")?;

		let mut cursor = std::io::Cursor::new(Vec::new());
		image::DynamicImage::ImageRgba8(img)
			.write_to(&mut cursor, image::ImageFormat::Png)
			.map_err(|e| e.to_string())?;

		let png_data = cursor.into_inner();

		use base64::Engine as _;
		Ok(base64::engine::general_purpose::STANDARD.encode(&png_data))
	}
}

#[cfg(not(windows))]
#[tauri::command]
pub fn get_app_icon(_exe_path: String) -> Result<String, String> {
	Ok(String::new())
}
