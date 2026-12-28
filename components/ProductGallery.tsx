"use client";

import Image from "next/image";
import type { ProductView, ProductViews } from "@/lib/types";

const SIDES: ProductView[] = ["front", "back"];
const SIZES = "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw";

export default function ProductGallery({
  title,
  colorName,
  views,
  view,
  onViewChange,
  badge,
}: {
  title: string;
  colorName?: string;
  views: ProductViews;
  view: ProductView;
  onViewChange: (view: ProductView) => void;
  badge?: string;
}) {
  const available = SIDES.filter((side) => views[side]);
  const colorLabel = colorName ? ` in ${colorName}` : "";

  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-stage">
      {available.map((side) => (
        <Image
          // Keyed by URL so the new colour's mockup replaces the old one instead of morphing.
          key={views[side]}
          src={views[side] as string}
          alt={`${title}${colorLabel}, ${side} view`}
          aria-hidden={side !== view}
          fill
          sizes={SIZES}
          className={`object-contain p-6 mix-blend-multiply transition-opacity duration-300 ${
            side === view ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {badge && (
        <span className="label-mono absolute left-0 top-0 bg-foreground px-3 py-1.5 text-background">{badge}</span>
      )}

      {available.length > 1 && (
        <div
          role="group"
          aria-label="Mockup view"
          className="absolute bottom-3 right-3 flex border border-control bg-background"
        >
          {available.map((side) => (
            <button
              key={side}
              type="button"
              aria-pressed={side === view}
              onClick={() => onViewChange(side)}
              className="label-mono flex min-h-11 min-w-16 items-center justify-center px-3 text-foreground transition-colors duration-200 hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
            >
              {side}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
