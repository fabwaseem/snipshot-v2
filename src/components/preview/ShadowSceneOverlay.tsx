import { shadowSceneFull } from "@/lib/shadow-scenes";

interface ShadowSceneOverlayProps {
  id: string;
  opacity: number;
  frameWidth: number;
  frameHeight: number;
}

/**
 * Full-frame shadow overlay — sits above the mockup so light/shade covers
 * the whole composition (matching shots.so shadow-scene-layer).
 */
export function ShadowSceneOverlay({
  id,
  opacity,
  frameWidth,
  frameHeight,
}: ShadowSceneOverlayProps) {
  if (!id || opacity <= 0) return null;

  // Approximate shots.so `blur(0.4em)` + `-1.2em` overflow at frame scale.
  const em = Math.max(10, Math.min(frameWidth, frameHeight) * 0.028);
  const pad = em * 1.2;
  const blur = em * 0.4;

  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 15,
        opacity: Math.min(1, Math.max(0, opacity / 100)),
        filter: `blur(${blur}px)`,
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      <img
        src={shadowSceneFull(id)}
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          top: -pad,
          left: -pad,
          width: frameWidth + pad * 2,
          height: frameHeight + pad * 2,
          maxWidth: "none",
          objectFit: "cover",
          zIndex: 15,
        }}
      />
    </div>
  );
}
