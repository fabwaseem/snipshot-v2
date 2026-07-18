import type { MockupStyle } from "@/types";
import { cn } from "@/lib/utils";

/**
 * CSS-only style thumbnail — zoomed corner of a white mockup card on a
 * grey wash, matching each Mockup decoration.
 */
export function StyleThumb({
  style,
  className,
}: {
  style: MockupStyle;
  className?: string;
}) {
  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      style={{
        background: "linear-gradient(145deg, #ececec 0%, #b8b8b8 100%)",
      }}
    >
      {renderCard(style)}
    </div>
  );
}

/** Shared white plate — positioned to show the top-left rounded corner. */
function Card({
  shadow,
  overlay,
}: {
  shadow?: string;
  overlay?: string;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: "18%",
        top: "22%",
        width: "92%",
        height: "92%",
        borderRadius: 14,
        background: "#ffffff",
        boxShadow: shadow,
      }}
    >
      {overlay && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            boxShadow: overlay,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}

function renderCard(style: MockupStyle) {
  switch (style) {
    case "glass":
      return (
        <>
          {/* Frosted plate behind the card */}
          <div
            style={{
              position: "absolute",
              left: "12%",
              top: "16%",
              width: "98%",
              height: "98%",
              borderRadius: 18,
              background:
                "linear-gradient(165deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.22) 45%, rgba(255,255,255,0.14) 55%, rgba(255,255,255,0.42) 100%)",
              boxShadow:
                "0 0 0 1px rgba(255,255,255,0.55), inset 0 1px 1px rgba(255,255,255,0.7), inset 0 -1px 1px rgba(180,180,190,0.25)",
            }}
          />
          <Card
            overlay="inset 0 0 0 1px rgba(200,200,210,0.35), 0 1px 4px rgba(0,0,0,0.12)"
            shadow="0 2px 8px rgba(0,0,0,0.1)"
          />
        </>
      );

    case "inset":
      return (
        <Card
          shadow="0 1px 0 rgba(255,255,255,0.35)"
          overlay={[
            "inset 0 3px 7px rgba(0,0,0,0.45)",
            "inset 0 0 0 1px rgba(0,0,0,0.22)",
            "inset 0 -1px 0 rgba(255,255,255,0.2)",
          ].join(", ")}
        />
      );

    case "border":
      return (
        <Card shadow="0 0 0 3px #111111, 0 2px 6px rgba(0,0,0,0.12)" />
      );

    case "retro":
      return (
        <>
          {/* Hard offset block */}
          <div
            style={{
              position: "absolute",
              left: "calc(18% + 5px)",
              top: "calc(22% + 5px)",
              width: "92%",
              height: "92%",
              borderRadius: 14,
              background: "#111111",
            }}
          />
          <Card
            shadow="0 0 0 2px #111111"
            overlay="inset 0 0 0 2px #111111"
          />
        </>
      );

    case "stack":
      return (
        <>
          {[3, 2, 1].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `calc(18% + ${i * 5}px)`,
                top: `calc(22% + ${i * 5}px)`,
                width: "92%",
                height: "92%",
                borderRadius: 14,
                background: `rgba(255,255,255,${0.35 + (1 - i / 4) * 0.35})`,
                boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
              }}
            />
          ))}
          <Card shadow="0 2px 8px rgba(0,0,0,0.14)" />
        </>
      );

    case "default":
    default:
      return <Card shadow="0 4px 14px rgba(0,0,0,0.18)" />;
  }
}
