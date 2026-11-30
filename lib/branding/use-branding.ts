"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { brandingRepository } from "@/lib/repositories/branding-repository";
import type { ProductBranding } from "@/lib/schema/branding";

interface BrandingState {
  /** Loaded branding per product id. A missing key means "not read yet". */
  byProduct: Record<string, ProductBranding>;
  load(productId: string): void;
  /** Called after a save, so the header logo, pages and favicon change at once. */
  set(branding: ProductBranding): void;
}

const requested = new Set<string>();

export const useBrandingStore = create<BrandingState>((set) => ({
  byProduct: {},
  load: (productId) => {
    if (requested.has(productId)) return;
    requested.add(productId);
    void brandingRepository
      .get(productId)
      .then((b) => set((s) => ({ byProduct: { ...s.byProduct, [productId]: b } })))
      .catch(() => requested.delete(productId));
  },
  set: (branding) => set((s) => ({ byProduct: { ...s.byProduct, [branding.productId]: branding } })),
}));

/** The branding of a product: `undefined` until it has been read (so callers don't flash the wrong logo). */
export function useBranding(productId: string): ProductBranding | undefined {
  const branding = useBrandingStore((s) => s.byProduct[productId]);
  const load = useBrandingStore((s) => s.load);
  useEffect(() => {
    if (productId) load(productId);
  }, [productId, load]);
  return branding;
}
