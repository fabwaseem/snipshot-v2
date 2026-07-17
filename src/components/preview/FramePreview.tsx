import { useEffect, useMemo, useRef, useState } from "react";
import { useEditorStore } from "@/stores/editor";
import { calculateOutputDimensions, cn, dataUrlFromCapture } from "@/lib/utils";
import { detectBackgroundType } from "@/lib/background";
import { getNoiseTile } from "@/lib/magic";
import { AnnotationLayer } from "./AnnotationLayer";
import { Mockup } from "./Mockup";
import { SceneLayer } from "./SceneLayer";
import { clamp, shadowCss } from "./shadow";
import type { CaptureResult } from "@/types";

interface FramePreviewProps {
  screenshot: CaptureResult;
  /** Ref to the export node: laid out at native output pixels. */
  frameRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * DOM-based frame preview. The frame node is laid out at the true output
 * resolution and scaled down with a CSS transform to fit the viewport, so
 * exports rasterize the exact same tree at native pixels.
 */
export function FramePreview({ screenshot, frameRef }: FramePreviewProps) {
  const padding = useEditorStore((s) => s.padding);
  const cornerRadius = useEditorStore((s) => s.cornerRadius);
  const frameRoundness = useEditorStore((s) => s.frameRoundness);
  const shadowSize = useEditorStore((s) => s.shadowSize);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const mockupStyle = useEditorStore((s) => s.mockupStyle);
  const styleTuning = useEditorStore((s) => s.styleTuning);
  const shadowMode = useEditorStore((s) => s.shadowMode);
  const shadowOpacity = useEditorStore((s) => s.shadowOpacity);
  const lightPos = useEditorStore((s) => s.lightPos);
  const hideMockup = useEditorStore((s) => s.hideMockup);
  const noiseOpacity = useEditorStore((s) => s.noiseOpacity);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const scene = useEditorStore((s) => s.scene);

  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ w: 800, h: 600 });

  const src = useMemo(
    () => dataUrlFromCapture(screenshot.data),
    [screenshot.data],
  );
  const bgType = detectBackgroundType(backgroundColor);

  const { totalWidth, totalHeight } = useMemo(
    () =>
      calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      ),
    [screenshot, padding, outputRatio, customDimensions],
  );

  // Fit the screenshot inside the padded area, centered.
  const innerW = Math.max(1, totalWidth - padding * 2);
  const innerH = Math.max(1, totalHeight - padding * 2);
  const imgScale = Math.min(
    innerW / screenshot.width,
    innerH / screenshot.height,
  );
  const drawW = screenshot.width * imgScale;
  const drawH = screenshot.height * imgScale;
  const imgX = padding + (innerW - drawW) / 2;
  const imgY = padding + (innerH - drawH) / 2;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setViewport({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    setViewport({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Fit the frame to the panel — scale up or down so small shots fill the view.
  const scale = Math.min(
    (viewport.w - 48) / totalWidth,
    (viewport.h - 48) / totalHeight,
  );

  const shadow = shadowCss(shadowMode, shadowSize, shadowOpacity, lightPos);
  const radius = Math.min(frameRoundness, totalWidth / 2, totalHeight / 2);
  const noiseUrl = useMemo(
    () => (noiseOpacity > 0 ? getNoiseTile().toDataURL() : null),
    [noiseOpacity],
  );
  const watermarkSize = clamp(Math.min(totalWidth, totalHeight) * 0.028, 14, 48);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      {/* sized wrapper: reserves the scaled footprint in layout */}
      <div
        className={cn(
          "relative shadow-[0_18px_60px_-18px_rgba(0,0,0,0.8)]",
          bgType === "transparent" && "checkerboard",
        )}
        style={{
          width: Math.max(1, totalWidth * scale),
          height: Math.max(1, totalHeight * scale),
          borderRadius: radius * scale,
        }}
      >
        {/* export node: native pixels, scaled with a transform */}
        <div
          ref={frameRef}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: totalWidth,
            height: totalHeight,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            borderRadius: radius,
            overflow: "hidden",
            background: bgType === "transparent" ? undefined : backgroundColor,
            backgroundSize: bgType === "image" ? "cover" : undefined,
            backgroundPosition: bgType === "image" ? "center" : undefined,
            fontFamily: "Instrument Sans, sans-serif",
          }}
        >
          <SceneLayer scene={scene} width={totalWidth} height={totalHeight} />

          {noiseUrl && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url(${noiseUrl})`,
                backgroundRepeat: "repeat",
                opacity: noiseOpacity / 100,
                mixBlendMode: "overlay",
                pointerEvents: "none",
              }}
            />
          )}

          {!hideMockup && (
            <Mockup
              src={src}
              style={mockupStyle}
              x={imgX}
              y={imgY}
              width={drawW}
              height={drawH}
              radius={cornerRadius}
              shadow={shadow}
              tuning={styleTuning[mockupStyle]}
            />
          )}

          {watermarkEnabled && watermarkText.trim() && (
            <div
              style={{
                position: "absolute",
                right: watermarkSize * 1.2,
                bottom: watermarkSize * 0.9,
                fontSize: watermarkSize,
                fontWeight: 500,
                color: "rgba(255,255,255,0.75)",
                textShadow: "0 1px 6px rgba(0,0,0,0.45)",
                pointerEvents: "none",
                whiteSpace: "nowrap",
              }}
            >
              {watermarkText}
            </div>
          )}

          <AnnotationLayer width={totalWidth} height={totalHeight} />
        </div>
      </div>
    </div>
  );
}
