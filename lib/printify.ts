import "server-only";

import {
  ALL_IMAGES_KEY,
  type CatalogResult,
  type Product,
  type ProductColor,
  type ProductVariant,
  type ProductView,
  type ProductViews,
} from "./types";
import { MOCK_PRODUCTS } from "./mock-products";

const API = "https://printify.com";
const PAGE_SIZE = 50;
const MAX_PAGES = 10;
const REVALIDATE_SECONDS = 30;

const ALLOWED_SIZES = new Set(["XS", "S", "M", "L", "XL"]);

type PrintifyShop = { id: number; title: string; sales_channel?: string };

type PrintifyOptionValue = { id: number; title: string; colors?: string[] };
type PrintifyOption = { name: string; type: string; values: PrintifyOptionValue[] };

type PrintifyVariant = {
  id: number;
  title: string;
  price: number;
  is_enabled: boolean;
  is_available?: boolean;
  options?: number[];
};

type PrintifyImage = {
  src: string;
  variant_ids?: number[];
  position?: string;
  is_default?: boolean;
  is_selected_for_publishing?: boolean;
};

type PrintifyProduct = {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  options?: PrintifyOption[];
  variants?: PrintifyVariant[];
  images?: PrintifyImage[];
  created_at?: string;
  visible?: boolean;
};

type PrintifyPage = {
  current_page: number;
  last_page: number;
  data: PrintifyProduct[];
};

export class PrintifyError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "PrintifyError";
  }
}

export function readToken(): string | null {
  let token = process.env.PRINTIFY_API_TOKEN?.trim() ?? "";
  token = token.replace(/^["']|["']$/g, "").replace(/^Bearer\s+/i, "").trim();
  return token.length > 0 ? token : null;
}

async function printifyGet<T>(path: string, token: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "User-Agent": "streetwear-storefront",
      },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PrintifyError("Couldn't reach Printify. Check your internet connection and try again.");
  }

  if (res.status === 401 || res.status === 403) {
    throw new PrintifyError(
      "Printify rejected the API token. Re-copy the full token, and make sure it has the shops.read and products.read permissions.",
      res.status,
    );
  }
  if (res.status === 429) {
    throw new PrintifyError("Printify is rate-limiting requests. Wait a minute and refresh.", 429);
  }
  if (!res.ok) {
    throw new PrintifyError(`Printify returned an unexpected error (HTTP ${res.status}).`, res.status);
  }
  return (await res.json()) as T;
}

async function fetchFirstShopProducts(token: string) {
  const shops = await printifyGet<PrintifyShop[]>("/v1/shops.json", token);
  const shop = Array.isArray(shops) ? shops[0] : undefined;
  const shopId = shop?.id ?? 29828897;

  const products: PrintifyProduct[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const data = await printifyGet<PrintifyPage>(
      `/v1/shops/${shopId}/products.json?limit=${PAGE_SIZE}&page=${page}`,
      token,
    );
    products.push(...(data.data ?? []));
    lastPage = data.last_page ?? 1;
    page += 1;
  } while (page <= lastPage && page <= MAX_PAGES);

  return { shop: shop ?? { id: shopId, title: "NOCTURN" }, products };
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL", "5XL"];

function sizeRank(size: string): number {
  const i = SIZE_ORDER.indexOf(size.toUpperCase());
  return i === -1 ? 999 : i;
}

const POSITION_RANK: Record<string, number> = { front: 0, back: 1 };

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function imageSide(img: PrintifyImage): ProductView | null {
  const position = (img.position ?? "").toLowerCase();
  if (position === "front" || position === "back") return position;
  let camera = "";
  try {
    camera = (new URL(img.src).searchParams.get("camera_label") ?? "").toLowerCase();
  } catch {
    /* ignore */
  }
  if (/(^|-)back($|-)/.test(camera)) return "back";
  if (/(^|-)front($|-)/.test(camera)) return "front";
  return null;
}

function pickViews(list: PrintifyImage[]): ProductViews {
  const score = (img: PrintifyImage) => {
    let s = 0;
    if (img.is_default) s -= 2;
    if (/camera_label=(front|back)(&|$)/i.test(img.src)) s -= 1;
    return s;
  };
  const best = (side: ProductView) =>
    list
      .map((img, i) => ({ img, i }))
      .filter(({ img }) => imageSide(img) === side)
      .sort((a, b) => score(a.img) - score(b.img) || a.i - b.i)[0]?.img.src;

  const views: ProductViews = { front: best("front"), back: best("back") };
  if (!views.front && list[0] && list[0].src !== views.back) views.front = list[0].src;
  return views;
}

function isRecent(createdAt?: string): boolean {
  if (!createdAt) return false;
  const t = Date.parse(createdAt.replace(" ", "T"));
  return Number.isFinite(t) && Date.now() - t < 14 * 24 * 60 * 60 * 1000;
}

export function normalizeProduct(p: PrintifyProduct): Product | null {
  const allVars = p.variants ?? [];
  const enabledOnly = allVars.filter((v) => v.is_enabled);
  const activeVars = enabledOnly.length > 0 ? enabledOnly : allVars;
  if (activeVars.length === 0) return null;

  const lookup = new Map<number, { type: string; value: PrintifyOptionValue }>();
  for (const opt of p.options ?? []) {
    for (const value of opt.values ?? []) lookup.set(value.id, { type: opt.type, value });
  }

  const mapped: ProductVariant[] = activeVars.map((v) => {
    let size: string | undefined;
    let colorId: string | undefined;
    for (const id of v.options ?? []) {
      const hit = lookup.get(id);
      if (!hit) continue;
      if (hit.type === "size") size = hit.value.title;
      else if (hit.type === "color") colorId = String(hit.value.id);
    }
    return {
      id: v.id,
      title: v.title,
      price: v.price,
      size,
      colorId,
      available: v.is_available !== false,
    };
  });

  const sizeFiltered = mapped.filter((v) => !v.size || ALLOWED_SIZES.has(v.size.trim().toUpperCase()));
  const variants = sizeFiltered.length > 0 ? sizeFiltered : mapped;

  const usedColorIds = new Set(variants.map((v) => v.colorId).filter(Boolean) as string[]);
  const colors: ProductColor[] = [];
  for (const opt of p.options ?? []) {
    if (opt.type !== "color") continue;
    for (const value of opt.values ?? []) {
      const id = String(value.id);
      if (!usedColorIds.has(id)) continue;
      const hex = (value.colors ?? []).filter(Boolean).slice(0, 2);
      colors.push({ id, name: value.title, hex: hex.length ? hex : ["#9ca3af"] });
    }
  }

  const sizes = Array.from(new Set(variants.map((v) => v.size).filter(Boolean) as string[])).sort(
    (a, b) => sizeRank(a) - sizeRank(b),
  );

  const allImages = (p.images ?? []).filter((img) => Boolean(img.src));
  const rank = (img: PrintifyImage) =>
    img.is_default ? -1 : (POSITION_RANK[(img.position ?? "").toLowerCase()] ?? 2);
  const sortImages = (list: PrintifyImage[]) =>
    list
      .map((img, i) => ({ img, i }))
      .sort((a, b) => rank(a.img) - rank(b.img) || a.i - b.i)
      .map((x) => x.img.src)
      .filter((src, i, arr) => arr.indexOf(src) === i);

  const images: Record<string, string[]> = {};
  const views: Record<string, ProductViews> = {};
  const fallback = sortImages(allImages);
  const fallbackViews = pickViews(allImages);
  if (colors.length === 0) {
    images[ALL_IMAGES_KEY] = fallback;
    views[ALL_IMAGES_KEY] = fallbackViews;
  } else {
    for (const color of colors) {
      const ids = new Set(variants.filter((v) => v.colorId === color.id).map((v) => v.id));
      const ownImages = allImages.filter((img) => img.variant_ids?.some((id) => ids.has(id)));
      const own = sortImages(ownImages);
      images[color.id] = own.length ? own : fallback;
      views[color.id] = ownImages.length ? pickViews(ownImages) : fallbackViews;
    }
  }

  const available = variants.some((v) => v.available);
  return {
    id: p.id,
    title: p.title,
    description: htmlToText(p.description ?? ""),
    tags: p.tags ?? [],
    colors,
    sizes,
    variants,
    images,
    views,
    badge: !available ? "Sold out" : isRecent(p.created_at) ? "New" : undefined,
  };
}

export async function getCatalog(): Promise<CatalogResult> {
  const token = readToken();

  if (!token) {
    return { source: "mock", products: MOCK_PRODUCTS, missingToken: true };
  }

  try {
    const { shop, products } = await fetchFirstShopProducts(token);

    const normalized = products
      .map(normalizeProduct)
      .filter((p): p is Product => p !== null);

    return { source: "printify", products: normalized, shopTitle: shop.title };
  } catch (err) {
    const message =
      err instanceof PrintifyError ? err.message : "Something went wrong while loading products from Printify.";
    console.error(`[printify] ${message}`);

    if (process.env.NODE_ENV !== "production") {
      return { source: "mock", products: MOCK_PRODUCTS, error: message };
    }
    return { source: "error", products: [], error: message };
  }
}
