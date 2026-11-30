"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/lib/workspaces/store";
import { builtInProducts, workspaceToProduct } from "./registry";
import type { Product } from "./types";

/** All products, updating when workspaces are created, changed or deleted. Starts loading custom ones on first use. */
export function useProducts(): Product[] {
  const custom = useWorkspaceStore((s) => s.custom);
  const load = useWorkspaceStore((s) => s.load);
  useEffect(() => load(), [load]);
  return [...builtInProducts, ...custom.map(workspaceToProduct)];
}
