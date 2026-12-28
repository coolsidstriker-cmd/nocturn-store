"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { formatPrice } from "@/lib/format";
import { ALL_IMAGES_KEY, type Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import ColorStepper from "./ColorStepper";
import ProductGallery from "./ProductGallery";
import { BagIcon } from "./icons";

export default function ProductCard({ product, index }: { product: Product; index: number }) {
  const uid = useId();
  const { addItem } = useCart();
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);

  const hasColors = product.colors.length > 0;
  const hasSizes = product.sizes.length > 0;

  const [colorIndex, setColorIndex] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeColor = hasColors ? product.colors[colorIndex] : undefined;
  const colorId = activeColor?.id ?? ALL_IMAGES_KEY;
  const images = product.images[colorId] ?? [];
  const primary = images[0];

  const colorVariants = product.variants.filter((v) => !hasColors || v.colorId === colorId);
  const variantForSize = (s: string) => colorVariants.find((v) => v.size === s);

  const selectedVariant = hasSizes
    ? size
      ? variantForSize(size)
      : undefined
    : (colorVariants.find((v) => v.available) ?? colorVariants[0]);

  const allSoldOut = product.variants.every((v) => !v.available);

  const pool = colorVariants.filter((v) => v.available);
  const prices = (pool.length ? pool : colorVariants).map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const priceLabel = selectedVariant
    ? formatPrice(selectedVariant.price)
    : min === max
      ? formatPrice(min)
      : `From ${formatPrice(min)}`;

  const teaser = product.description.split("\n").find((line) => line.trim().length > 0) ?? "";
  const colorSoldOut = hasColors && !colorVariants.some((v) => v.available);

  function stepColor(direction: 1 | -1) {
    const count = product.colors.length;
    const nextIndex = (colorIndex + direction + count) % count;
    const nextId = product.colors[nextIndex].id;
    setColorIndex(nextIndex);
    setError(null);
    if (size) {
      const next = product.variants.find((v) => v.colorId === nextId && v.size === size);
      if (!next?.available) setSize(null);
    }
  }

  function handleAdd() {
    if (allSoldOut) return;
    if (hasSizes && !size) {
      setError("Select a size to add this to your bag.");
      sizeGroupRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return;
    }
    if (!selectedVariant || !selectedVariant.available) {
      setError("That option is sold out. Try another size or colour.");
      return;
    }
    setError(null);
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      title: product.title,
      colorName: activeColor?.name,
      size: selectedVariant.size,
      price: selectedVariant.price,
      image: primary,
    });
  }

  return (
    <article
      className="reveal flex flex-col border border-border bg-card text-card-foreground transition-colors duration-200 hover:border-foreground"
      style={{ "--i": Math.min(index, 5) } as CSSProperties}
    >
      <ProductGallery
        title={product.title}
        colorName={activeColor?.name}
        images={images}
        badge={product.badge}
      />

      {activeColor && (
        <ColorStepper
          colors={product.colors}
          index={colorIndex}
          soldOut={colorSoldOut}
          onStep={stepColor}
        />
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-sans text-xl font-black uppercase leading-[1.08] tracking-[-0.02em]">
            {product.title}
          </h3>
          <p className="whitespace-nowrap pt-0.5 font-mono text-base tabular-nums" aria-live="polite">
            {priceLabel}
          </p>
        </div>

        {teaser && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{teaser}</p>}

        {hasSizes && (
          <fieldset ref={sizeGroupRef} className="mt-5" aria-describedby={error ? `${uid}-error` : undefined}>
            <legend className="label-mono mb-2 flex w-full items-center justify-between text-muted-foreground">
              <span>Size</span>
              {activeColor && <span className="text-foreground">{activeColor.name}</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const ok = !!variantForSize(s)?.available;
                const id = `${uid}-size-${s}`;
                return (
                  <div key={s} className="relative">
                    <input
                      type="radio"
                      id={id}
                      name={`${uid}-size`}
                      value={s}
                      checked={size === s}
                      disabled={!ok}
                      onChange={() => {
                        setSize(s);
                        setError(null);
                      }}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={id}
                      className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center border border-control px-3 font-mono text-sm uppercase transition-colors duration-200 hover:border-foreground peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-not-allowed peer-disabled:border-dashed peer-disabled:text-muted-foreground peer-disabled:line-through peer-disabled:hover:border-control"
                    >
                      {s}
                      {!ok && <span className="sr-only"> (sold out)</span>}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-auto pt-1">
          <p id={`${uid}-error`} role="alert" className="mt-3 min-h-5 text-sm font-medium text-destructive">
            {error}
          </p>

          <button
            type="button"
            onClick={handleAdd}
            disabled={allSoldOut || colorSoldOut}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 bg-foreground px-6 font-mono text-xs font-medium uppercase tracking-[0.18em] text-background transition-opacity duration-200 hover:opacity-85 active:translate-y-px disabled:bg-muted disabled:text-muted-foreground"
          >
            <BagIcon />
            {allSoldOut ? "Sold out" : colorSoldOut ? "Colour sold out" : "Add to bag"}
          </button>

          {product.description && (
            <details className="group mt-4 border-t border-border pt-1">
              <summary className="label-mono flex min-h-11 cursor-pointer items-center justify-between">
                <span>Details</span>
                <span aria-hidden="true" className="text-lg leading-none group-open:hidden">+</span>
                <span aria-hidden="true" className="hidden text-lg leading-none group-open:inline">−</span>
              </summary>
              <p className="whitespace-pre-line pb-3 text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}
"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { formatPrice } from "@/lib/format";
import { ALL_IMAGES_KEY, type Product, type ProductView } from "@/lib/types";
import { useCart } from "./CartProvider";
import ColorStepper from "./ColorStepper";
import ProductGallery from "./ProductGallery";
import { BagIcon } from "./icons";

export default function ProductCard({ product, index }: { product: Product; index: number }) {
  const uid = useId();
  const { addItem } = useCart();
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);

  const hasColors = product.colors.length > 0;
  const hasSizes = product.sizes.length > 0;

  // Default to the first colour exactly as Printify orders it.
  const [colorIndex, setColorIndex] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [view, setView] = useState<ProductView>("front");
  const [error, setError] = useState<string | null>(null);

  const activeColor = hasColors ? product.colors[colorIndex] : undefined;
  const colorId = activeColor?.id ?? ALL_IMAGES_KEY;
  const images = product.images[colorId] ?? [];
  const colorViews = product.views[colorId] ?? { front: images[0], back: images[1] };
  const activeView: ProductView = colorViews[view] ? view : "front";
  const primary = colorViews.front ?? colorViews.back ?? images[0];

  const colorVariants = product.variants.filter((v) => !hasColors || v.colorId === colorId);
  const variantForSize = (s: string) => colorVariants.find((v) => v.size === s);

  const selectedVariant = hasSizes
    ? size
      ? variantForSize(size)
      : undefined
    : (colorVariants.find((v) => v.available) ?? colorVariants[0]);

  const allSoldOut = product.variants.every((v) => !v.available);

  // Price: exact when a variant is chosen, otherwise "From …" if sizes/colours differ in price.
  const pool = colorVariants.filter((v) => v.available);
  const prices = (pool.length ? pool : colorVariants).map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const priceLabel = selectedVariant
    ? formatPrice(selectedVariant.price)
    : min === max
      ? formatPrice(min)
      : `From ${formatPrice(min)}`;

  const teaser = product.description.split("\n").find((line) => line.trim().length > 0) ?? "";

  const colorSoldOut = hasColors && !colorVariants.some((v) => v.available);

  function stepColor(direction: 1 | -1) {
    const count = product.colors.length;
    const nextIndex = (colorIndex + direction + count) % count;
    const nextId = product.colors[nextIndex].id;
    setColorIndex(nextIndex);
    setError(null);
    // Keep the shopper's size when the new colour has it in stock, otherwise clear the stale choice.
    if (size) {
      const next = product.variants.find((v) => v.colorId === nextId && v.size === size);
      if (!next?.available) setSize(null);
    }
  }

  function handleAdd() {
    if (allSoldOut) return;
    if (hasSizes && !size) {
      setError("Select a size to add this to your bag.");
      sizeGroupRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return;
    }
    if (!selectedVariant || !selectedVariant.available) {
      setError("That option is sold out. Try another size or colour.");
      return;
    }
    setError(null);
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      title: product.title,
      colorName: activeColor?.name,
      size: selectedVariant.size,
      price: selectedVariant.price,
      image: primary,
    });
  }

  return (
    <article
      className="reveal flex flex-col border border-border bg-card text-card-foreground transition-colors duration-200 hover:border-accent"
      style={{ "--i": Math.min(index, 5) } as CSSProperties}
    >
      <ProductGallery
        title={product.title}
        colorName={activeColor?.name}
        views={colorViews}
        view={activeView}
        onViewChange={setView}
        badge={product.badge}
      />

      {activeColor && (
        <ColorStepper
          colors={product.colors}
          index={colorIndex}
          soldOut={colorSoldOut}
          onStep={stepColor}
        />
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-2xl font-black leading-[1.05] tracking-[-0.025em]">{product.title}</h3>
          <p className="whitespace-nowrap pt-1 font-mono text-base tabular-nums" aria-live="polite">
            {priceLabel}
          </p>
        </div>

        {teaser && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{teaser}</p>}

        {hasSizes && (
          <fieldset ref={sizeGroupRef} className="mt-5" aria-describedby={error ? `${uid}-error` : undefined}>
            <legend className="label-mono mb-2 flex w-full items-center justify-between text-muted-foreground">
              <span>Size</span>
              {activeColor && <span className="text-foreground">{activeColor.name}</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const ok = !!variantForSize(s)?.available;
                const id = `${uid}-size-${s}`;
                return (
                  <div key={s} className="relative">
                    <input
                      type="radio"
                      id={id}
                      name={`${uid}-size`}
                      value={s}
                      checked={size === s}
                      disabled={!ok}
                      onChange={() => {
                        setSize(s);
                        setError(null);
                      }}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={id}
                      className="flex min-h-11 min-w-11 items-center justify-center border border-control px-3 font-mono text-sm uppercase transition-colors duration-200 hover:border-foreground peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:border-dashed peer-disabled:text-muted-foreground peer-disabled:line-through peer-disabled:hover:border-control"
                    >
                      {s}
                      {!ok && <span className="sr-only"> (sold out)</span>}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-auto pt-1">
        <p id={`${uid}-error`} role="alert" className="mt-3 min-h-5 text-sm font-medium text-destructive">
          {error}
        </p>

        <button
          type="button"
          onClick={handleAdd}
          disabled={allSoldOut || colorSoldOut}
          className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 bg-primary px-6 font-mono text-sm uppercase tracking-[0.14em] text-on-primary transition-colors duration-200 hover:bg-accent hover:text-on-accent active:translate-y-px disabled:bg-muted disabled:text-muted-foreground disabled:hover:bg-muted disabled:hover:text-muted-foreground"
        >
          <BagIcon />
          {allSoldOut ? "Sold out" : colorSoldOut ? "Colour sold out" : "Add to bag"}
        </button>

        {product.description && (
          <details className="group mt-4 border-t border-border pt-1">
            <summary className="label-mono flex min-h-11 items-center justify-between">
              <span>Details</span>
              <span aria-hidden="true" className="text-lg leading-none group-open:hidden">+</span>
              <span aria-hidden="true" className="hidden text-lg leading-none group-open:inline">−</span>
            </summary>
            <p className="whitespace-pre-line pb-3 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </details>
        )}
        </div>
      </div>
    </article>
  );
}
