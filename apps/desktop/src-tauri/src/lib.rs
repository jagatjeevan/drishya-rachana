use std::{
    collections::HashMap,
    env, fs,
    fs::OpenOptions,
    io::Write,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    thread,
    time::Duration,
};

use tauri::{AppHandle, Manager, State};

const MAX_PREVIEW_CHUNK_BYTES: usize = 512 * 1024;
const MAX_PREVIEW_FILE_BYTES: u64 = 512 * 1024 * 1024;

#[derive(Default)]
struct PreviewJobs {
    cancellations: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
}

fn validate_job_id(job_id: &str) -> Result<(), String> {
    if job_id.len() != 32 || !job_id.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err("Invalid video preview job identifier.".to_string());
    }

    Ok(())
}

fn preview_directory(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_cache_dir()
        .map(|path| path.join("video-previews"))
        .map_err(|error| format!("Could not access the local preview cache: {error}"))
}

fn preview_paths(app: &AppHandle, job_id: &str) -> Result<(PathBuf, PathBuf, PathBuf), String> {
    validate_job_id(job_id)?;
    let directory = preview_directory(app)?;
    Ok((
        directory.join(format!("{job_id}.input")),
        directory.join(format!("{job_id}.mp4")),
        directory.join(format!("{job_id}.log")),
    ))
}

fn remove_if_present(path: &Path) -> Result<(), String> {
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(format!("Could not remove a temporary preview file: {error}")),
    }
}

#[tauri::command(rename_all = "camelCase")]
fn begin_video_preview(job_id: String, app: AppHandle) -> Result<(), String> {
    let (input_path, _, _) = preview_paths(&app, &job_id)?;
    let directory = preview_directory(&app)?;
    fs::create_dir_all(&directory)
        .map_err(|error| format!("Could not create the local preview cache: {error}"))?;

    OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(input_path)
        .map(|_| ())
        .map_err(|error| format!("Could not start the local video preview: {error}"))
}

#[tauri::command(rename_all = "camelCase")]
fn append_video_preview_chunk(
    job_id: String,
    chunk: Vec<u8>,
    app: AppHandle,
) -> Result<(), String> {
    if chunk.is_empty() || chunk.len() > MAX_PREVIEW_CHUNK_BYTES {
        return Err("Video preview data must be provided in chunks up to 512 KB.".to_string());
    }

    let (input_path, _, _) = preview_paths(&app, &job_id)?;
    let current_size = fs::metadata(&input_path)
        .map_err(|error| format!("Could not access temporary video data: {error}"))?
        .len();
    if current_size.saturating_add(chunk.len() as u64) > MAX_PREVIEW_FILE_BYTES {
        return Err("This video exceeds the 512 MB local preview conversion limit.".to_string());
    }

    OpenOptions::new()
        .append(true)
        .open(input_path)
        .and_then(|mut file| file.write_all(&chunk))
        .map_err(|error| format!("Could not write temporary video data: {error}"))
}

fn find_ffmpeg() -> Option<PathBuf> {
    let executable = if cfg!(windows) {
        "ffmpeg.exe"
    } else {
        "ffmpeg"
    };
    let mut directories = env::split_paths(&env::var_os("PATH").unwrap_or_default())
        .collect::<Vec<_>>();

    #[cfg(target_os = "macos")]
    directories.extend([
        PathBuf::from("/opt/homebrew/bin"),
        PathBuf::from("/usr/local/bin"),
    ]);

    directories
        .into_iter()
        .map(|directory| directory.join(executable))
        .find(|path| path.is_file())
}

fn run_ffmpeg(
    input_path: &Path,
    output_path: &Path,
    log_path: &Path,
    cancelled: &AtomicBool,
) -> Result<(), String> {
    let ffmpeg = find_ffmpeg().ok_or_else(|| {
        "FFmpeg was not found. Install FFmpeg with H.264 (libx264) encoding support to preview this video in the desktop app.".to_string()
    })?;
    let log_file = fs::File::create(log_path)
        .map_err(|error| format!("Could not create the preview log: {error}"))?;
    let mut child = Command::new(ffmpeg)
        .args([
            "-hide_banner",
            "-loglevel",
            "error",
            "-nostdin",
            "-y",
            "-i",
        ])
        .arg(input_path)
        .args([
            "-map",
            "0:v:0",
            "-map",
            "0:a:0?",
            "-vf",
            "scale=w='min(1280,iw)':h=-2",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "28",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "96k",
            "-movflags",
            "+faststart",
            "-f",
            "mp4",
        ])
        .arg(output_path)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::from(log_file))
        .spawn()
        .map_err(|error| format!("Could not start FFmpeg: {error}"))?;

    let status = loop {
        if cancelled.load(Ordering::Relaxed) {
            let _ = child.kill();
            let _ = child.wait();
            return Err("Video preview conversion was cancelled.".to_string());
        }

        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) => thread::sleep(Duration::from_millis(100)),
            Err(error) => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(format!("Could not monitor FFmpeg: {error}"));
            }
        }
    };

    if status.success() {
        return Ok(());
    }

    let details = fs::read_to_string(log_path).map_err(|error| {
        format!("FFmpeg failed and its error details could not be read: {error}")
    })?;
    let detail = details.lines().last().unwrap_or_default().trim();
    if detail.is_empty() {
        return Err(
            "FFmpeg could not convert this clip. Check that it supports the source codec and H.264 encoding."
                .to_string(),
        );
    }

    let detail = detail.chars().take(240).collect::<String>();
    Err(format!("FFmpeg could not convert this clip: {detail}"))
}

fn run_video_preview_conversion(
    app: AppHandle,
    job_id: String,
    cancellations: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
) -> Result<String, String> {
    let (input_path, output_path, log_path) = preview_paths(&app, &job_id)?;
    let input_size = fs::metadata(&input_path)
        .map_err(|error| format!("Could not access temporary video data: {error}"))?
        .len();
    if input_size == 0 {
        return Err("The selected video is empty.".to_string());
    }

    let cancelled = Arc::new(AtomicBool::new(false));
    {
        let mut jobs = cancellations
            .lock()
            .map_err(|_| "Video preview job state is unavailable.".to_string())?;
        if jobs.contains_key(&job_id) {
            return Err("This video preview is already being converted.".to_string());
        }
        jobs.insert(job_id.clone(), cancelled.clone());
    }

    let conversion = run_ffmpeg(&input_path, &output_path, &log_path, &cancelled);
    let input_cleanup = remove_if_present(&input_path);
    let log_cleanup = remove_if_present(&log_path);
    let output_cleanup = if conversion.is_err() {
        remove_if_present(&output_path)
    } else {
        Ok(())
    };
    cancellations
        .lock()
        .map_err(|_| "Video preview job state is unavailable.".to_string())?
        .remove(&job_id);

    conversion?;
    input_cleanup?;
    log_cleanup?;
    output_cleanup?;
    output_path
        .to_str()
        .map(|path| path.to_owned())
        .ok_or_else(|| "The local preview path is not valid UTF-8.".to_string())
}

#[tauri::command(rename_all = "camelCase")]
async fn transcode_video_preview(
    job_id: String,
    app: AppHandle,
    jobs: State<'_, PreviewJobs>,
) -> Result<String, String> {
    validate_job_id(&job_id)?;
    let cancellations = jobs.cancellations.clone();
    tauri::async_runtime::spawn_blocking(move || {
        run_video_preview_conversion(app, job_id, cancellations)
    })
    .await
    .map_err(|error| format!("Video preview conversion task failed: {error}"))?
}

#[tauri::command(rename_all = "camelCase")]
fn cancel_video_preview(job_id: String, jobs: State<'_, PreviewJobs>) -> Result<(), String> {
    validate_job_id(&job_id)?;
    if let Some(cancelled) = jobs
        .cancellations
        .lock()
        .map_err(|_| "Video preview job state is unavailable.".to_string())?
        .get(&job_id)
    {
        cancelled.store(true, Ordering::Relaxed);
    }

    Ok(())
}

#[tauri::command(rename_all = "camelCase")]
fn cleanup_video_preview(
    job_id: String,
    app: AppHandle,
    jobs: State<'_, PreviewJobs>,
) -> Result<(), String> {
    let (input_path, output_path, log_path) = preview_paths(&app, &job_id)?;
    let cancellations = jobs
        .cancellations
        .lock()
        .map_err(|_| "Video preview job state is unavailable.".to_string())?;
    if let Some(cancelled) = cancellations.get(&job_id) {
        cancelled.store(true, Ordering::Relaxed);
        return Ok(());
    }
    drop(cancellations);

    remove_if_present(&input_path)?;
    remove_if_present(&output_path)?;
    remove_if_present(&log_path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(PreviewJobs::default())
        .invoke_handler(tauri::generate_handler![
            begin_video_preview,
            append_video_preview_chunk,
            transcode_video_preview,
            cancel_video_preview,
            cleanup_video_preview
        ])
        .run(tauri::generate_context!())
        .expect("error while running Drishya Rachana");
}

#[cfg(test)]
mod tests {
    use super::validate_job_id;

    #[test]
    fn preview_job_ids_must_be_fixed_length_hex() {
        assert!(validate_job_id("a4c521a2c3d44da1a1b2c3d4e5f67890").is_ok());
        assert!(validate_job_id("../outside").is_err());
        assert!(validate_job_id("a4c521a2").is_err());
    }
}
