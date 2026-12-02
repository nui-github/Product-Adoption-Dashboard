"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/lib/workspaces/store";
import { builtInProducts, withCatalog, workspaceToProduct } from "./registry";
import type { Product } from "./types";

/** All products, updating when workspaces are created, changed or deleted. Starts loading custom ones on first use. */
export function useProducts(): Product[] {
  const custom = useWorkspaceStore((s) => s.custom);
  const catalogs = useWorkspaceStore((s) => s.catalogs);
  const load = useWorkspaceStore((s) => s.load);
  useEffect(() => load(), [load]);
  return [...builtInProducts.map((p) => withCatalog(p, catalogs)), ...custom.map(workspaceToProduct)];
}
