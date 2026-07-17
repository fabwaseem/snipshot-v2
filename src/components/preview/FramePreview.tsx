import { useEffect, useMemo, useRef, useState } from "react";
import { useEditorStore } from "@/stores/editor";
import { calculateOutputDimensions, cn, dataUrlFromCapture } from "@/lib/utils";
import { detectBackgroundType } from "@/lib/background";
import { isShapePack, type ShapePackId } from "@/lib/shape-scenes";
import { AnnotationLayer } from "./AnnotationLayer";
import { Mockup } from "./Mockup";
import { ShapeSceneObjects } from "./ShapeSceneLayer";
import { ShadowSceneOverlay } from "./ShadowSceneOverlay";
import { WatermarkLayer } from "./WatermarkLayer";
import { shadowCss } from "./shadow";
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
  const shadowBlur = useEditorStore((s) => s.shadowBlur);
  const shadowSpread = useEditorStore((s) => s.shadowSpread);
  const lightPos = useEditorStore((s) => s.lightPos);
  const hideMockup = useEditorStore((s) => s.hideMockup);
  const noiseOpacity = useEditorStore((s) => s.noiseOpacity);
  const bgBlur = useEditorStore((s) => s.bgBlur);
  const watermark = useEditorStore((s) => s.watermark);
  const scene = useEditorStore((s) => s.scene);
  const sceneShadowId = useEditorStore((s) => s.sceneShadowId);
  const sceneShadowOpacity = useEditorStore((s) => s.sceneShadowOpacity);
  const shapePack = useEditorStore((s) => s.shapePack);
  const shapes = useEditorStore((s) => s.shapes);
  const setSelectedShapeId = useEditorStore((s) => s.setSelectedShapeId);
  const activeShapePack: ShapePackId = isShapePack(shapePack)
    ? shapePack
    : "glass-blue";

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

  const shadow = shadowCss(
    shadowMode,
    shadowSize,
    shadowOpacity,
    lightPos,
    shadowBlur,
    shadowSpread,
  );
  const radius = Math.min(frameRoundness, totalWidth / 2, totalHeight / 2);
  const blurPx = (bgBlur / 100) * 32;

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
          onPointerDown={
            scene === "shapes"
              ? () => setSelectedShapeId(null)
              : undefined
          }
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
            fontFamily: "Instrument Sans, sans-serif",
          }}
        >
          {/* Background — separate so blur doesn't affect mockup / annotations */}
          {bgType !== "transparent" && (
            <div
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                background: backgroundColor,
                backgroundSize: bgType === "image" ? "cover" : undefined,
                backgroundPosition: bgType === "image" ? "center" : undefined,
                backgroundRepeat: bgType === "image" ? "no-repeat" : undefined,
                filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                transform: blurPx > 0 ? "scale(1.14)" : undefined,
                transformOrigin: "center",
                pointerEvents: "none",
              }}
            />
          )}

          {noiseOpacity > 0 && (
            <div
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: "url(/noise.svg)",
                backgroundRepeat: "repeat",
                backgroundSize: "256px 256px",
                opacity: noiseOpacity / 100,
                mixBlendMode: "overlay",
                pointerEvents: "none",
              }}
            />
          )}

          {/* Mockup + optional shape scene share one stacking context */}
          <div
            style={{
              position: "absolute",
              left: imgX,
              top: imgY,
              width: drawW,
              height: drawH,
              overflow: "visible",
              isolation: "isolate",
            }}
          >
            {!hideMockup && (
              <div
                style={{ position: "relative", zIndex: 1, pointerEvents: "none" }}
              >
                <Mockup
                  src={src}
                  style={mockupStyle}
                  x={0}
                  y={0}
                  width={drawW}
                  height={drawH}
                  radius={cornerRadius}
                  shadow={shadow}
                  tuning={styleTuning[mockupStyle]}
                />
              </div>
            )}
            {scene === "shapes" && (
              <ShapeSceneObjects
                pack={activeShapePack}
                shapes={shapes}
                width={drawW}
                height={drawH}
                interactive
              />
            )}
          </div>

          {scene === "shadow" && (
            <ShadowSceneOverlay
              id={sceneShadowId}
              opacity={sceneShadowOpacity}
              frameWidth={totalWidth}
              frameHeight={totalHeight}
            />
          )}

          <WatermarkLayer
            watermark={watermark}
            frameWidth={totalWidth}
            frameHeight={totalHeight}
          />

          <AnnotationLayer width={totalWidth} height={totalHeight} />
        </div>
      </div>
    </div>
  );
}
