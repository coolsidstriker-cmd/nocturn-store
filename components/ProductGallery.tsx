"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SIZES = "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw";

export default function ProductGallery({
  title,
  colorName,
  images,
  badge,
}: {
  title: string;
  colorName?: string;
  images: string[];
  badge?: string;
}) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  useEffect(() => {
    setPhotoIndex(0);
  }, [colorName, images]);

  const safeIndex = images.length > 0 ? photoIndex % images.length : 0;
  const currentSrc = images[safeIndex];
  const colorLabel = colorName ? ` in ${colorName}` : "";

  function stepPhoto(dir: 1 | -1) {
    if (images.length <= 1) return;
    setPhotoIndex((prev) => (prev + dir + images.length) % images.length);
  }

  useEffect(() => {
    if (!isZoomOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setIsZoomOpen(false);
      if (e.key === "ArrowRight") stepPhoto(1);
      if (e.key === "ArrowLeft") stepPhoto(-1);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isZoomOpen, images.length]);

  return (
    <>
      <div className="group relative aspect-[4/5] overflow-hidden bg-stage">
        {currentSrc ? (
          <button
            type="button"
            onClick={() => setIsZoomOpen(true)}
            aria-label={`Zoom ${title}${colorLabel} photo ${safeIndex + 1} of ${images.length}`}
            className="relative block size-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
          >
            <Image
              key={currentSrc}
              src={currentSrc}
              alt={`${title}${colorLabel}, view ${safeIndex + 1}`}
              fill
              sizes={SIZES}
              className="object-contain p-6 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        ) : (
          <div className="flex size-full items-center justify-center font-mono text-xs uppercase text-muted-foreground">
            No image
          </div>
        )}

        {badge && (
          <span className="label-mono pointer-events-none absolute left-0 top-0 bg-foreground px-3 py-1.5 text-background">
            {badge}
          </span>
        )}

        {currentSrc && (
          <span className="label-mono pointer-events-none absolute right-3 top-3 border border-border bg-background/90 px-2.5 py-1 text-[10px] tracking-[0.16em] text-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            CLICK TO ZOOM
          </span>
        )}

        {images.length > 1 && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <span className="label-mono border border-control bg-background/95 px-2.5 py-1 text-[11px] tabular-nums text-foreground">
              {String(safeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
            </span>

            <div className="flex border border-control bg-background">
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  stepPhoto(-1);
                }}
                className="flex size-9 items-center justify-center font-mono text-sm text-foreground transition-colors hover:bg-foreground hover:text-background"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  stepPhoto(1);
                }}
                className="flex size-9 items-center justify-center border-l border-control font-mono text-sm text-foreground transition-colors hover:bg-foreground hover:text-background"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>

      {isZoomOpen && currentSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title}${colorLabel} zoomed gallery`}
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/95 p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-6xl items-center justify-between border-b border-white/15 pb-4 text-white"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-white/70">
                {title} {colorName ? `— ${colorName}` : ""}
              </span>
              {images.length > 1 && (
                <span className="border border-white/20 px-2 py-0.5 font-mono text-xs tabular-nums">
                  {String(safeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              className="border border-white/25 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.16em] text-white transition-colors hover:bg-white hover:text-black"
            >
              Close [ESC]
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative my-4 flex w-full max-w-5xl flex-1 items-center justify-center"
          >
            {images.length > 1 && (
              <button
                type="button"
                aria-label="Previous zoomed photo"
                onClick={() => stepPhoto(-1)}
                className="absolute left-0 z-10 flex size-12 items-center justify-center border border-white/25 bg-black/80 font-mono text-xl text-white transition-colors hover:bg-white hover:text-black sm:size-14"
              >
                ‹
              </button>
            )}

            <div className="relative h-[70vh] w-full max-w-3xl bg-stage">
              <Image
                key={`zoom-${currentSrc}`}
                src={currentSrc}
                alt={`${title}${colorLabel}, zoomed view ${safeIndex + 1}`}
                fill
                sizes="90vw"
                className="object-contain p-4 mix-blend-multiply sm:p-8"
              />
            </div>

            {images.length > 1 && (
              <button
                type="button"
                aria-label="Next zoomed photo"
                onClick={() => stepPhoto(1)}
                className="absolute right-0 z-10 flex size-12 items-center justify-center border border-white/25 bg-black/80 font-mono text-xl text-white transition-colors hover:bg-white hover:text-black sm:size-14"
              >
                ›
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-w-full gap-2 overflow-x-auto border-t border-white/15 pt-4"
            >
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`relative size-14 shrink-0 overflow-hidden border bg-stage transition-opacity ${
                    idx === safeIndex ? "border-white opacity-100 ring-1 ring-white" : "border-white/20 opacity-50 hover:opacity-90"
                  }`}
                >
                  <Image
                    src={imgUrl}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-contain p-1 mix-blend-multiply"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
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
