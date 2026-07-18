import type { ShadowMode } from "@/types";
import { cn } from "@/lib/utils";

/**
 * CSS-only shadow thumbnail — same visual language as StyleThumb
 * (grey wash + white card), showing none vs cast shadow.
 */
export function ShadowThumb({
  mode,
  className,
}: {
  mode: ShadowMode;
  className?: string;
}) {
  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      style={{
        background: "linear-gradient(145deg, #ececec 0%, #b8b8b8 100%)",
      }}
    >
      {mode === "shadow" ? (
        <div
          style={{
            position: "absolute",
            left: "18%",
            top: "18%",
            width: "64%",
            height: "58%",
            borderRadius: 10,
            background: "#ffffff",
            boxShadow:
              "6px 10px 22px rgba(0,0,0,0.38), 2px 3px 6px rgba(0,0,0,0.18)",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: "18%",
            top: "22%",
            width: "64%",
            height: "58%",
            borderRadius: 10,
            background: "#ffffff",
            boxShadow: "0 0 0 1px rgba(0,0,0,0.06)",
          }}
        />
      )}
    </div>
  );
}
