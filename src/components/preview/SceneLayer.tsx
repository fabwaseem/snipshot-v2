import type { SceneType } from "@/types";

/** Decorative overlay between the background and the mockup. */
export function SceneLayer({
  scene,
  width,
  height,
}: {
  scene: SceneType;
  width: number;
  height: number;
}) {
  if (scene === "none") return null;

  const layer: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
  };

  if (scene === "shadow") {
    // Window-light look: soft corner highlight plus diagonal shade bands.
    return (
      <div style={layer}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.35) 100%)",
          }}
        />
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: "absolute", inset: 0 }}
        >
          <polygon
            points={`${width * 0.55},0 ${width * 0.85},0 ${width * 0.35},${height} ${width * 0.05},${height}`}
            fill="rgba(0,0,0,0.16)"
          />
          <polygon
            points={`${width * 0.95},0 ${width * 1.1},0 ${width * 0.6},${height} ${width * 0.45},${height}`}
            fill="rgba(0,0,0,0.12)"
          />
        </svg>
      </div>
    );
  }

  // shapes: large soft blobs floating behind the mockup
  const r = Math.min(width, height);
  const blob = (
    x: number,
    y: number,
    size: number,
    fill: string,
    extra?: React.CSSProperties,
  ): React.CSSProperties => ({
    position: "absolute",
    left: x - size,
    top: y - size,
    width: size * 2,
    height: size * 2,
    borderRadius: "50%",
    background: fill,
    ...extra,
  });

  return (
    <div style={layer}>
      <div style={blob(width * 0.12, height * 0.15, r * 0.34, "rgba(255,255,255,0.14)")} />
      <div style={blob(width * 0.9, height * 0.82, r * 0.42, "rgba(0,0,0,0.14)")} />
      <div
        style={{
          position: "absolute",
          left: width * 0.72,
          top: height * 0.06,
          width: r * 0.3,
          height: r * 0.3,
          borderRadius: r * 0.08,
          transform: "rotate(18deg)",
          transformOrigin: "top left",
          background: "rgba(255,255,255,0.10)",
        }}
      />
      <div style={blob(width * 0.4, height * 0.95, r * 0.2, "rgba(255,255,255,0.08)")} />
    </div>
  );
}
