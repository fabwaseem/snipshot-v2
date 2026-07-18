use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{imageops, ImageBuffer, ImageFormat, Rgba, RgbaImage};
use serde::Serialize;
use std::io::Cursor;
use xcap::{Monitor, Window};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureResult {
    pub width: u32,
    pub height: u32,
    pub data: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayInfo {
    pub index: usize,
    pub id: u32,
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub scale_factor: f32,
    pub is_primary: bool,
}

/// One display plus its freshly captured screenshot (sent to the frontend).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayCapture {
    pub info: DisplayInfo,
    pub screenshot: CaptureResult,
}

/// One display plus its raw pixels, kept in memory during an overlay session.
#[derive(Debug, Clone)]
pub struct DisplayFrame {
    pub info: DisplayInfo,
    pub image: RgbaImage,
}

/// A visible top-level window in z-order (topmost first), with its on-screen
/// frame bounds in global physical pixels. Used for window-pick overlays.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlayWindow {
    pub id: u32,
    pub title: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowInfo {
    pub id: u32,
    pub title: String,
    pub app_name: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub is_minimized: bool,
}

#[derive(Debug, thiserror::Error)]
pub enum CaptureError {
    #[error("{0}")]
    Message(String),
}

impl serde::Serialize for CaptureError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

fn encode_png(img: &RgbaImage) -> Result<CaptureResult, CaptureError> {
    let mut buf = Cursor::new(Vec::new());
    img.write_to(&mut buf, ImageFormat::Png)
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    Ok(CaptureResult {
        width: img.width(),
        height: img.height(),
        data: STANDARD.encode(buf.into_inner()),
    })
}

/// Fast lossy encode used only for the overlay preview image.
pub fn encode_jpeg_preview(img: &RgbaImage, quality: u8) -> Result<CaptureResult, CaptureError> {
    let rgb = image::DynamicImage::ImageRgba8(img.clone()).to_rgb8();
    let mut buf = Cursor::new(Vec::new());
    let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut buf, quality);
    encoder
        .encode(
            rgb.as_raw(),
            rgb.width(),
            rgb.height(),
            image::ExtendedColorType::Rgb8,
        )
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    Ok(CaptureResult {
        width: img.width(),
        height: img.height(),
        data: STANDARD.encode(buf.into_inner()),
    })
}

/// Lossless encode of raw pixels (used for the final capture result).
pub fn encode_frame_png(img: &RgbaImage) -> Result<CaptureResult, CaptureError> {
    encode_png(img)
}

/// Crop raw pixels and encode the (much smaller) result as PNG.
pub fn crop_frame(
    img: &RgbaImage,
    x: u32,
    y: u32,
    width: u32,
    height: u32,
) -> Result<CaptureResult, CaptureError> {
    if width == 0 || height == 0 {
        return Err(CaptureError::Message("Region must be non-empty".into()));
    }
    let max_w = img.width().saturating_sub(x);
    let max_h = img.height().saturating_sub(y);
    let w = width.min(max_w);
    let h = height.min(max_h);
    if w == 0 || h == 0 {
        return Err(CaptureError::Message("Region is outside the display".into()));
    }
    let cropped = imageops::crop_imm(img, x, y, w, h).to_image();
    encode_png(&cropped)
}

fn monitors() -> Result<Vec<Monitor>, CaptureError> {
    Monitor::all().map_err(|e| CaptureError::Message(e.to_string()))
}

pub fn list_displays() -> Result<Vec<DisplayInfo>, CaptureError> {
    monitors()?.into_iter().enumerate().map(|(index, m)| {
        Ok(DisplayInfo {
            index,
            id: m.id().unwrap_or(0),
            name: m
                .name()
                .unwrap_or_else(|_| format!("Display {}", index + 1)),
            x: m.x().unwrap_or(0),
            y: m.y().unwrap_or(0),
            width: m.width().unwrap_or(0),
            height: m.height().unwrap_or(0),
            scale_factor: m.scale_factor().unwrap_or(1.0),
            is_primary: m.is_primary().unwrap_or(false),
        })
    }).collect()
}

pub fn capture_display(index: i32) -> Result<(CaptureResult, DisplayInfo), CaptureError> {
    let list = monitors()?;
    let (idx, monitor) = if index < 0 {
        // Prefer primary; fall back to first
        list.iter()
            .enumerate()
            .find(|(_, m)| m.is_primary().unwrap_or(false))
            .map(|(i, m)| (i, m.clone()))
            .or_else(|| list.first().map(|m| (0usize, m.clone())))
            .ok_or_else(|| CaptureError::Message("No displays found".into()))?
    } else {
        let i = index as usize;
        list.get(i)
            .cloned()
            .map(|m| (i, m))
            .ok_or_else(|| CaptureError::Message(format!("Display {index} not found")))?
    };

    let img = monitor
        .capture_image()
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    let result = encode_png(&img)?;
    let info = DisplayInfo {
        index: idx,
        id: monitor.id().unwrap_or(0),
        name: monitor
            .name()
            .unwrap_or_else(|_| format!("Display {}", idx + 1)),
        x: monitor.x().unwrap_or(0),
        y: monitor.y().unwrap_or(0),
        width: monitor.width().unwrap_or(0),
        height: monitor.height().unwrap_or(0),
        scale_factor: monitor.scale_factor().unwrap_or(1.0),
        is_primary: monitor.is_primary().unwrap_or(false),
    };
    Ok((result, info))
}

pub fn capture_display_thumbnail(
    index: usize,
    max_w: u32,
    max_h: u32,
) -> Result<CaptureResult, CaptureError> {
    let list = monitors()?;
    let monitor = list
        .get(index)
        .ok_or_else(|| CaptureError::Message(format!("Display {index} not found")))?;
    let img = monitor
        .capture_image()
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    let thumb = scale_thumbnail(&img, max_w.max(1), max_h.max(1));
    encode_png(&thumb)
}

/// Capture every monitor in parallel, keeping raw pixels (no encoding here —
/// previews are encoded lazily per overlay window).
pub fn capture_all_displays() -> Result<Vec<DisplayFrame>, CaptureError> {
    let displays = list_displays()?;
    if displays.is_empty() {
        return Err(CaptureError::Message("No displays found".into()));
    }
    // xcap::Monitor is not Send on Windows (wraps HMONITOR), so each thread
    // re-enumerates monitors (cheap) and picks its own by index.
    let results: Vec<Result<DisplayFrame, CaptureError>> = std::thread::scope(|scope| {
        let handles: Vec<_> = displays
            .into_iter()
            .map(|d| {
                scope.spawn(move || {
                    let list = monitors()?;
                    let monitor = list.get(d.index).ok_or_else(|| {
                        CaptureError::Message(format!("Display {} missing", d.index))
                    })?;
                    let img = monitor
                        .capture_image()
                        .map_err(|e| CaptureError::Message(e.to_string()))?;
                    Ok(DisplayFrame { info: d, image: img })
                })
            })
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).collect()
    });

    results.into_iter().collect()
}

/// Visible on-screen frame bounds (excludes drop shadow). The values from
/// xcap's x()/y() are the client rect, which misses the title bar.
#[cfg(windows)]
fn window_frame_bounds(id: u32) -> Option<(i32, i32, u32, u32)> {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_EXTENDED_FRAME_BOUNDS};

    let hwnd = windows::Win32::Foundation::HWND(id as usize as *mut core::ffi::c_void);
    let mut rect = RECT::default();
    unsafe {
        DwmGetWindowAttribute(
            hwnd,
            DWMWA_EXTENDED_FRAME_BOUNDS,
            &mut rect as *mut RECT as *mut core::ffi::c_void,
            std::mem::size_of::<RECT>() as u32,
        )
        .ok()?;
    }
    let w = (rect.right - rect.left).max(0) as u32;
    let h = (rect.bottom - rect.top).max(0) as u32;
    if w == 0 || h == 0 {
        return None;
    }
    Some((rect.left, rect.top, w, h))
}

#[cfg(not(windows))]
fn window_frame_bounds(_id: u32) -> Option<(i32, i32, u32, u32)> {
    None
}

/// Visible top-level windows in z-order (topmost first) for the window-pick
/// overlay. Our own process windows are already excluded by xcap.
pub fn list_overlay_windows() -> Result<Vec<OverlayWindow>, CaptureError> {
    let windows = Window::all().map_err(|e| CaptureError::Message(e.to_string()))?;
    let mut out = Vec::new();
    for w in windows {
        if w.is_minimized().unwrap_or(false) {
            continue;
        }
        let title = w.title().unwrap_or_default();
        if title.trim().is_empty() {
            continue;
        }
        let id = w.id().unwrap_or(0);
        let (x, y, width, height) = match window_frame_bounds(id) {
            Some(b) => b,
            None => {
                let width = w.width().unwrap_or(0);
                let height = w.height().unwrap_or(0);
                if width == 0 || height == 0 {
                    continue;
                }
                (w.x().unwrap_or(0), w.y().unwrap_or(0), width, height)
            }
        };
        out.push(OverlayWindow {
            id,
            title,
            x,
            y,
            width,
            height,
        });
    }
    Ok(out)
}

pub fn list_windows() -> Result<Vec<WindowInfo>, CaptureError> {
    let windows = Window::all().map_err(|e| CaptureError::Message(e.to_string()))?;
    let mut out = Vec::new();
    for w in windows {
        let title = w.title().unwrap_or_default();
        if title.trim().is_empty() {
            continue;
        }
        let minimized = w.is_minimized().unwrap_or(false);
        out.push(WindowInfo {
            id: w.id().unwrap_or(0),
            title,
            app_name: w.app_name().unwrap_or_default(),
            x: w.x().unwrap_or(0),
            y: w.y().unwrap_or(0),
            width: w.width().unwrap_or(0),
            height: w.height().unwrap_or(0),
            is_minimized: minimized,
        });
    }
    Ok(out)
}

pub fn capture_window(id: u32) -> Result<CaptureResult, CaptureError> {
    let windows = Window::all().map_err(|e| CaptureError::Message(e.to_string()))?;
    let window = windows
        .into_iter()
        .find(|w| w.id().unwrap_or(0) == id)
        .ok_or_else(|| CaptureError::Message("Window not found".into()))?;
    if window.is_minimized().unwrap_or(false) {
        return Err(CaptureError::Message("Cannot capture minimized window".into()));
    }
    let img = window
        .capture_image()
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    encode_png(&img)
}

pub fn save_image_bytes(
    data_b64: &str,
    path: &str,
    format: &str,
    jpeg_quality: u8,
) -> Result<(), CaptureError> {
    let bytes = STANDARD
        .decode(data_b64)
        .map_err(|e| CaptureError::Message(e.to_string()))?;

    if format.eq_ignore_ascii_case("jpeg") || format.eq_ignore_ascii_case("jpg") {
        let img = image::load_from_memory(&bytes)
            .map_err(|e| CaptureError::Message(e.to_string()))?;
        let rgb = img.to_rgb8();
        let file = std::fs::File::create(path)
            .map_err(|e| CaptureError::Message(e.to_string()))?;
        let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(file, jpeg_quality);
        encoder
            .encode(
                rgb.as_raw(),
                rgb.width(),
                rgb.height(),
                image::ExtendedColorType::Rgb8,
            )
            .map_err(|e| CaptureError::Message(e.to_string()))?;
    } else {
        // PNG / WebP — frontend already encoded; write bytes as-is.
        std::fs::write(path, &bytes).map_err(|e| CaptureError::Message(e.to_string()))?;
    }
    Ok(())
}

pub fn copy_image_to_clipboard(data_b64: &str) -> Result<(), CaptureError> {
    let bytes = STANDARD
        .decode(data_b64)
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    let img = image::load_from_memory(&bytes)
        .map_err(|e| CaptureError::Message(e.to_string()))?
        .to_rgba8();
    let (w, h) = img.dimensions();
    let mut clipboard = arboard::Clipboard::new()
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    clipboard
        .set_image(arboard::ImageData {
            width: w as usize,
            height: h as usize,
            bytes: std::borrow::Cow::Owned(img.into_raw()),
        })
        .map_err(|e| CaptureError::Message(e.to_string()))?;
    Ok(())
}

pub fn default_quick_save_folder() -> String {
    dirs::picture_dir()
        .or_else(dirs::home_dir)
        .map(|p| p.join("Snipshot").to_string_lossy().to_string())
        .unwrap_or_else(|| "Snipshot".into())
}

pub fn quick_save_path(folder: &str, pattern: &str, ext: &str) -> Result<String, CaptureError> {
    std::fs::create_dir_all(folder).map_err(|e| CaptureError::Message(e.to_string()))?;
    let name = match pattern {
        "date" => chrono::Local::now().format("snipshot-%Y-%m-%d").to_string(),
        "increment" => {
            let mut n = 1u32;
            loop {
                let candidate = format!("snipshot-{n:04}.{ext}");
                let path = std::path::Path::new(folder).join(&candidate);
                if !path.exists() {
                    break format!("snipshot-{n:04}");
                }
                n += 1;
                if n > 9999 {
                    break chrono::Local::now()
                        .format("snipshot-%Y%m%d-%H%M%S")
                        .to_string();
                }
            }
        }
        _ => chrono::Local::now()
            .format("snipshot-%Y%m%d-%H%M%S")
            .to_string(),
    };
    Ok(std::path::Path::new(folder)
        .join(format!("{name}.{ext}"))
        .to_string_lossy()
        .to_string())
}

pub fn scale_thumbnail(img: &RgbaImage, max_w: u32, max_h: u32) -> RgbaImage {
    let (w, h) = img.dimensions();
    let scale = (max_w as f32 / w as f32).min(max_h as f32 / h as f32).min(1.0);
    let nw = ((w as f32) * scale).round().max(1.0) as u32;
    let nh = ((h as f32) * scale).round().max(1.0) as u32;
    imageops::resize(img, nw, nh, imageops::FilterType::Triangle)
}

#[allow(dead_code)]
pub fn blank_rgba(w: u32, h: u32) -> ImageBuffer<Rgba<u8>, Vec<u8>> {
    ImageBuffer::from_pixel(w, h, Rgba([0, 0, 0, 0]))
}
