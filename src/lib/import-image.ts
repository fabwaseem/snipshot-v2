import { open } from "@tauri-apps/plugin-dialog";
import { readFile } from "@tauri-apps/plugin-fs";
import type { CaptureResult } from "@/types";

function base64FromBytes(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function imageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = dataUrl;
  });
}

export async function captureResultFromDataUrl(
  dataUrl: string,
): Promise<CaptureResult> {
  const { width, height } = await imageDimensions(dataUrl);
  return { width, height, data: dataUrl.split(",")[1] };
}

export async function captureResultFromBlob(blob: Blob): Promise<CaptureResult> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(blob);
  });
  return captureResultFromDataUrl(dataUrl);
}

/** Opens a file dialog and returns the chosen image, or null if cancelled. */
export async function importImageFromDialog(): Promise<CaptureResult | null> {
  const path = await open({
    multiple: false,
    filters: [
      { name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] },
    ],
  });
  if (!path) return null;

  const bytes = await readFile(path as string);
  const ext = (path as string).split(".").pop()?.toLowerCase() ?? "png";
  const mime =
    ext === "jpg" || ext === "jpeg"
      ? "image/jpeg"
      : ext === "webp"
        ? "image/webp"
        : ext === "gif"
          ? "image/gif"
          : ext === "bmp"
            ? "image/bmp"
            : "image/png";
  const dataUrl = `data:${mime};base64,${base64FromBytes(bytes)}`;
  return captureResultFromDataUrl(dataUrl);
}
