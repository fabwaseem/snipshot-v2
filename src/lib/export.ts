import { toCanvas } from "html-to-image";
import type { ExportFormat } from "@/types";

interface ExportOptions {
  /** Output multiplier relative to the true frame size (1 = native). */
  scale?: number;
  format?: ExportFormat;
  jpegQuality?: number;
}

/** Selection handles, outlines and edit fields are excluded from exports. */
function exportFilter(node: Node): boolean {
  return !(node instanceof Element && node.hasAttribute("data-noexport"));
}

/**
 * Rasterizes the DOM frame node at full output resolution regardless of the
 * on-screen zoom (the node is laid out at native pixels and scaled with a CSS
 * transform, which is reset on the export clone). Returns raw base64.
 */
export async function frameToBase64(
  node: HTMLElement,
  { scale = 1, format = "png", jpegQuality = 95 }: ExportOptions = {},
): Promise<string> {
  const opaque = format === "jpeg" || format === "webp";
  const canvas = await toCanvas(node, {
    pixelRatio: scale,
    filter: exportFilter,
    includeQueryParams: true,
    backgroundColor: opaque ? "#ffffff" : undefined,
    style: { transform: "none" },
  });
  const q = jpegQuality / 100;
  const dataUrl =
    format === "jpeg"
      ? canvas.toDataURL("image/jpeg", q)
      : format === "webp"
        ? canvas.toDataURL("image/webp", q)
        : canvas.toDataURL("image/png");
  return dataUrl.split(",")[1];
}
