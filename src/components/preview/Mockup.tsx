import type { CSSProperties } from "react";
import type { MockupStyle } from "@/types";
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

/** Screenshot plus its style decoration (glass, card, stack, retro, ...). */
export function Mockup({
  src,
  style,
  x,
  y,
  width,
  height,
  radius,
  shadow,
}: MockupProps) {
  const minDim = Math.min(width, height);
  const g = clamp(minDim * 0.035, 10, 40);
  const rad = Math.min(radius, width / 2, height / 2);

  const img = (withShadow?: boolean) => (
    <img
      src={src}
      alt=""
      draggable={false}
      style={box(x, y, width, height, {
        borderRadius: rad,
        boxShadow: withShadow ? shadow : undefined,
        userSelect: "none",
      })}
    />
  );

  // Padded plate behind the screenshot. Border is drawn with an outline-style
  // box-shadow ring so it doesn't affect layout size.
  const wrapper = (
    fill: string,
    border?: { color: string; width: number },
    pad = g,
    wrapRad = rad + g,
    extra?: CSSProperties,
  ) => {
    const ring = border
      ? `0 0 0 ${border.width}px ${border.color}`
      : undefined;
    const shadows = [ring, shadow].filter(Boolean).join(", ") || undefined;
    return (
      <div
        style={box(x - pad, y - pad, width + pad * 2, height + pad * 2, {
          background: fill,
          borderRadius: wrapRad,
          boxShadow: shadows,
          ...extra,
        })}
      />
    );
  };

  switch (style) {
    case "glass-light":
      return (
        <>
          {wrapper("rgba(255,255,255,0.30)", {
            color: "rgba(255,255,255,0.5)",
            width: 1.5,
          })}
          {img()}
        </>
      );
    case "glass-dark":
      return (
        <>
          {wrapper("rgba(8,10,16,0.45)", {
            color: "rgba(255,255,255,0.18)",
            width: 1.5,
          })}
          {img()}
        </>
      );
    case "liquid-glass": {
      const pad = g * 1.25;
      const lRad = rad + pad * 1.4;
      return (
        <>
          {wrapper(
            "linear-gradient(180deg, rgba(255,255,255,0.38), rgba(255,255,255,0.10))",
            { color: "rgba(255,255,255,0.65)", width: 1.5 },
            pad,
            lRad,
          )}
          <div
            style={box(
              x - pad + 3,
              y - pad + 3,
              width + pad * 2 - 6,
              height + pad * 2 - 6,
              {
                borderRadius: Math.max(0, lRad - 3),
                boxShadow: "0 0 0 1px rgba(255,255,255,0.25)",
              },
            )}
          />
          {img()}
        </>
      );
    }
    case "inset-light":
      return (
        <>
          {wrapper("#f5f5f7", { color: "rgba(0,0,0,0.08)", width: 1 })}
          {img()}
        </>
      );
    case "inset-dark":
      return (
        <>
          {wrapper("#191a20", { color: "rgba(255,255,255,0.10)", width: 1 })}
          {img()}
        </>
      );
    case "outline": {
      const pad = g * 0.6;
      return (
        <>
          <div
            style={box(x - pad, y - pad, width + pad * 2, height + pad * 2, {
              borderRadius: rad + pad,
              boxShadow: "0 0 0 2px rgba(255,255,255,0.75)",
            })}
          />
          {img(true)}
        </>
      );
    }
    case "border": {
      const b = clamp(minDim * 0.015, 4, 12);
      return (
        <img
          src={src}
          alt=""
          draggable={false}
          style={box(x, y, width, height, {
            borderRadius: rad,
            boxShadow: [`0 0 0 ${b}px #ffffff`, shadow]
              .filter(Boolean)
              .join(", "),
            userSelect: "none",
          })}
        />
      );
    }
    case "retro": {
      const off = clamp(minDim * 0.03, 8, 24);
      return (
        <>
          <div
            style={box(x + off, y + off, width, height, {
              borderRadius: rad,
              background: "rgba(0,0,0,0.9)",
            })}
          />
          <img
            src={src}
            alt=""
            draggable={false}
            style={box(x, y, width, height, {
              borderRadius: rad,
              boxShadow: "0 0 0 3px rgba(0,0,0,0.9)",
              userSelect: "none",
            })}
          />
        </>
      );
    }
    case "card":
      return (
        <>
          {wrapper("#ffffff", undefined, g * 1.2, rad + g)}
          {img()}
        </>
      );
    case "stack": {
      const off = clamp(minDim * 0.035, 10, 30);
      return (
        <>
          <div
            style={box(x - off * 2, y + off * 2, width, height, {
              borderRadius: rad,
              background: "rgba(255,255,255,0.16)",
            })}
          />
          <div
            style={box(x - off, y + off, width, height, {
              borderRadius: rad,
              background: "rgba(255,255,255,0.32)",
            })}
          />
          {img(true)}
        </>
      );
    }
    case "stack-2": {
      const off = clamp(minDim * 0.04, 12, 34);
      return (
        <>
          <div
            style={box(x + width * 0.08, y - off * 2, width * 0.84, height, {
              borderRadius: rad,
              background: "rgba(255,255,255,0.16)",
            })}
          />
          <div
            style={box(x + width * 0.04, y - off, width * 0.92, height, {
              borderRadius: rad,
              background: "rgba(255,255,255,0.32)",
            })}
          />
          {img(true)}
        </>
      );
    }
    default:
      return img(true);
  }
}
