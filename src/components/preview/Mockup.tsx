import type { CSSProperties } from "react";
import type { MockupStyle } from "@/types";
import {
  lighten,
  opacityFactor,
  sizeFactor,
  withAlpha,
  type StyleTuning,
} from "@/lib/mockup-style";
import { clamp } from "./shadow";

interface MockupProps {
  src: string;
  style: MockupStyle;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  /** CSS box-shadow value, or undefined for no shadow. */
  shadow: string | undefined;
  tuning: StyleTuning;
}

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  extra?: CSSProperties,
): CSSProperties {
  return {
    position: "absolute",
    left: x,
    top: y,
    width: w,
    height: h,
    pointerEvents: "none",
    ...extra,
  };
}

const joinShadows = (...parts: (string | undefined)[]) =>
  parts.filter(Boolean).join(", ") || undefined;

/** Screenshot plus its style decoration (glass, stack, retro, ...). */
export function Mockup({
  src,
  style,
  x,
  y,
  width,
  height,
  radius,
  shadow,
  tuning,
}: MockupProps) {
  const minDim = Math.min(width, height);
  const sf = sizeFactor(tuning.size);
  const of = opacityFactor(tuning.opacity);
  const color = tuning.color;
  // Sleek base gutter, scaled by size.
  const g = clamp(minDim * 0.02 * sf, 4, 28);
  const rad = Math.min(radius, width / 2, height / 2);

  /**
   * Screenshot box. `overlayShadow` renders inset effects ABOVE the image
   * (an inset box-shadow on an <img> itself is painted behind its pixels).
   */
  const img = (opts?: {
    shadow?: string;
    overlayShadow?: string;
  }) => (
    <div
      style={box(x, y, width, height, {
        borderRadius: rad,
        boxShadow: opts?.shadow,
      })}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          borderRadius: rad,
          userSelect: "none",
        }}
      />
      {opts?.overlayShadow && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: rad,
            boxShadow: opts.overlayShadow,
          }}
        />
      )}
    </div>
  );

  /** Thin decorative plate behind the screenshot. */
  const plate = (
    fill: string,
    opts?: {
      ring?: string;
      pad?: number;
      rad?: number;
      inner?: string;
    },
  ) => {
    const pad = opts?.pad ?? g;
    const wrapRad = opts?.rad ?? rad + pad;
    return (
      <div
        style={box(x - pad, y - pad, width + pad * 2, height + pad * 2, {
          background: fill,
          borderRadius: wrapRad,
          boxShadow: joinShadows(opts?.ring, opts?.inner, shadow),
        })}
      />
    );
  };

  switch (style) {
    case "glass": {
      // One glass: tint + opacity cover light/dark/liquid looks.
      const pad = g * 1.05;
      const lRad = rad + pad * 1.2;
      const a = of;
      return (
        <>
          {plate(
            `linear-gradient(165deg, ${withAlpha(color, 0.58 * a)} 0%, ${withAlpha(color, 0.18 * a)} 45%, ${withAlpha(color, 0.12 * a)} 55%, ${withAlpha(color, 0.36 * a)} 100%)`,
            {
              pad,
              rad: lRad,
              ring: `0 0 0 1px ${withAlpha(color, 0.55 * a)}`,
              inner: `inset 0 1px 1px ${withAlpha("#ffffff", 0.65 * a)}, inset 0 -1px 1px ${withAlpha(color, 0.25 * a)}`,
            },
          )}
          {img({
            overlayShadow: `inset 0 0 0 1px ${withAlpha(color, 0.28 * a)}, 0 1px 5px rgba(0,0,0,${(0.14 * a).toFixed(3)})`,
          })}
        </>
      );
    }
    case "inset": {
      // Depth from size; intensity from opacity. Soft recessed lip.
      const d = 1.4 + 4.2 * sf;
      const blur = 3.5 + 8 * sf;
      return img({
        shadow: `0 1px 0 ${withAlpha("#ffffff", 0.28 * of)}`,
        overlayShadow: [
          `inset 0 ${d.toFixed(1)}px ${blur.toFixed(1)}px ${withAlpha("#000000", 0.55 * of)}`,
          `inset 0 0 0 1px ${withAlpha("#000000", 0.28 * of)}`,
          `inset 0 -1px 0 ${withAlpha("#ffffff", 0.16 * of)}`,
        ].join(", "),
      });
    }
    case "border": {
      // Gap = distance from image; weight = stroke thickness.
      // Gap 0 → stroke sits flush on the image (classic border).
      const gap = clamp(minDim * 0.012 * sizeFactor(tuning.gap), 0, 48);
      const weight = clamp(1 + sizeFactor(tuning.weight) * 5.5, 1, 18);
      const stroke = withAlpha(color, of);
      if (gap < 0.5) {
        return img({
          shadow: joinShadows(`0 0 0 ${weight}px ${stroke}`, shadow),
        });
      }
      return (
        <>
          <div
            style={box(x - gap, y - gap, width + gap * 2, height + gap * 2, {
              borderRadius: rad + gap,
              boxShadow: `0 0 0 ${weight}px ${stroke}`,
            })}
          />
          {img({ shadow })}
        </>
      );
    }
    case "retro": {
      // Hard offset shadow; angle spins it a full 360° around the image.
      const off = clamp(minDim * 0.022 * sf, 4, 22);
      const stroke = clamp(1.5 + sf, 1.5, 4);
      const fill = withAlpha(color, of);
      const radAng = (tuning.angle * Math.PI) / 180;
      const dx = Math.cos(radAng) * off;
      const dy = Math.sin(radAng) * off;
      return (
        <>
          <div
            style={box(x + dx, y + dy, width, height, {
              borderRadius: rad,
              background: fill,
            })}
          />
          {img({
            overlayShadow: `inset 0 0 0 ${stroke}px ${fill}`,
            shadow: `0 0 0 ${stroke}px ${fill}`,
          })}
        </>
      );
    }
    case "stack": {
      // Configurable fan: N layers, any 360° direction, per-layer twist.
      const count = Math.round(clamp(tuning.layers, 1, 6));
      const off = clamp(minDim * 0.028 * sf, 5, 36);
      const radAng = (tuning.angle * Math.PI) / 180;
      const dx = Math.cos(radAng);
      const dy = Math.sin(radAng);
      const twist = tuning.rotation;

      const layers = [];
      for (let i = count; i >= 1; i--) {
        const dist = off * i;
        const t = i / (count + 1);
        // Farther layers: lighter + more transparent.
        const fill = withAlpha(
          lighten(color, 0.15 + 0.55 * t),
          (0.28 + 0.55 * (1 - t)) * of,
        );
        const rot = twist * i;
        layers.push(
          <div
            key={i}
            style={box(x + dx * dist, y + dy * dist, width, height, {
              borderRadius: rad,
              background: fill,
              boxShadow: `0 2px 10px rgba(0,0,0,${(0.1 * of).toFixed(3)})`,
              transform: rot ? `rotate(${rot}deg)` : undefined,
              transformOrigin: "center center",
            })}
          />,
        );
      }
      return (
        <>
          {layers}
          {img({ shadow })}
        </>
      );
    }
    default:
      return img({ shadow });
  }
}
