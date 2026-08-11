"use client";

import { cn } from "@/lib/utils";

interface EqualizerProps {
  active: boolean;
  bars?: number;
  className?: string;
  barClassName?: string;
}

const DURATIONS = [0.62, 0.48, 0.7, 0.53, 0.65, 0.44, 0.58, 0.51, 0.68, 0.46, 0.6, 0.55];

export default function Equalizer({
  active,
  bars = 12,
  className,
  barClassName,
}: EqualizerProps) {
  return (
    <div className={cn("flex items-end gap-[3px]", className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] rounded-full bg-mustard origin-bottom",
            active ? "animate-[eq-bar_ease-in-out_infinite]" : "opacity-40",
            barClassName
          )}
          style={{
            height: `${10 + (i % 5) * 4}px`,
            animationDuration: active ? `${DURATIONS[i % DURATIONS.length]}s` : undefined,
            animationDelay: active ? `${(i % 6) * 0.06}s` : undefined,
            transform: active ? undefined : "scaleY(0.3)",
          }}
        />
      ))}
    </div>
  );
}
