import type Konva from "konva";

interface ExportOptions {
  /** Output multiplier relative to the true canvas size (1 = native). */
  scale?: number;
  format?: "png" | "jpeg";
  jpegQuality?: number;
}

/**
 * Renders the stage at full output resolution regardless of the on-screen
 * zoom, with the selection transformer hidden. Returns raw base64 (no data
 * URL prefix).
 */
export function stageToBase64(
  stage: Konva.Stage,
  { scale = 1, format = "png", jpegQuality = 95 }: ExportOptions = {},
): string {
  const tr = stage.find("Transformer")[0] as Konva.Transformer | undefined;
  const nodes = tr?.nodes() ?? [];
  tr?.nodes([]);
  stage.batchDraw();
  try {
    // The stage is zoomed to fit the viewport; divide it back out so the
    // export is at the true output resolution.
    const pixelRatio = scale / (stage.scaleX() || 1);
    const dataUrl = stage.toDataURL({
      pixelRatio,
      mimeType: format === "jpeg" ? "image/jpeg" : "image/png",
      quality: jpegQuality / 100,
    });
    return dataUrl.split(",")[1];
  } finally {
    tr?.nodes(nodes);
    stage.batchDraw();
  }
}
