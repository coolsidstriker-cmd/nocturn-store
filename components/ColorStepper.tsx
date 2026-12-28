"use client";

import type { ProductColor } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

function swatchBackground(color: ProductColor): string {
  const [a, b] = color.hex;
  return b ? `linear-gradient(135deg, ${a} 50%, ${b} 50%)` : a;
}

export default function ColorStepper({
  colors,
  index,
  soldOut,
  onStep,
}: {
  colors: ProductColor[];
  index: number;
  soldOut: boolean;
  onStep: (direction: 1 | -1) => void;
}) {
  const color = colors[index];
  const single = colors.length < 2;

  const arrowClass =
    "grid size-11 shrink-0 place-items-center text-foreground transition-colors duration-200 hover:bg-foreground hover:text-background disabled:invisible focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

  return (
    <div
      role="group"
      aria-label="Colour"
      className="flex items-center justify-between border-b border-border"
      onKeyDown={(e) => {
        if (single) return;
        if (e.key === "ArrowLeft") onStep(-1);
        else if (e.key === "ArrowRight") onStep(1);
      }}
    >
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={single}
        aria-label="Previous colour"
        className={arrowClass}
      >
        <ChevronLeftIcon />
      </button>

      <p aria-live="polite" className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 text-center">
        <span
          aria-hidden="true"
          className="size-3.5 shrink-0 rounded-full border border-control"
          style={{ background: swatchBackground(color) }}
        />
        <span className="label-mono truncate text-foreground">{color.name}</span>
        {soldOut && <span className="label-mono shrink-0 text-muted-foreground">· Sold out</span>}
        {!single && (
          <span className="label-mono shrink-0 tabular-nums text-muted-foreground">
            <span className="sr-only">, colour </span>
            {index + 1}/{colors.length}
          </span>
        )}
      </p>

      <button
        type="button"
        onClick={() => onStep(1)}
        disabled={single}
        aria-label="Next colour"
        className={arrowClass}
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}
