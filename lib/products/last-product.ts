"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PRODUCT_ID } from "./default";
import { useProducts } from "./use-products";

const KEY = "aibox-adoption:last-product";

/** Remember the workspace the person is in, so pages that sit outside a workspace (the docs) can lead back to it. */
export function rememberProduct(id: string) {
  try {
    sessionStorage.setItem(KEY, id);
  } catch {
    /* private mode: the docs fall back to the first workspace */
  }
}

/** The workspace the person was last in, if it still exists; otherwise the first one. Same value on server and first paint. */
export function useLastProductId(): string {
  const products = useProducts();
  const [id, setId] = useState(DEFAULT_PRODUCT_ID);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setId(saved);
    } catch {
      /* ignore */
    }
  }, []);
  return products.some((p) => p.id === id) ? id : DEFAULT_PRODUCT_ID;
}
