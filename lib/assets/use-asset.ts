"use client";

import { useEffect, useState } from "react";
import { assetRepository } from "./repository";
import type { StoredAsset } from "./types";

type State = { status: "loading" } | { status: "missing" } | { status: "ready"; asset: StoredAsset };

/** Assets never change once stored, so remember what was read. */
const cache = new Map<string, StoredAsset>();

/** Remember an asset that was just uploaded so the widget shows it without another read. */
export const rememberAsset = (asset: StoredAsset) => cache.set(asset.id, asset);

/** The image for an asset id: loading, found, or missing (for example uploaded in another browser). */
export function useAsset(assetId: string): State {
  const [state, setState] = useState<State>(() => {
    const hit = cache.get(assetId);
    return hit ? { status: "ready", asset: hit } : { status: "loading" };
  });

  useEffect(() => {
    if (!assetId) {
      setState({ status: "missing" });
      return;
    }
    const hit = cache.get(assetId);
    if (hit) {
      setState({ status: "ready", asset: hit });
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    assetRepository.get(assetId).then((asset) => {
      if (cancelled) return;
      if (asset) {
        cache.set(assetId, asset);
        setState({ status: "ready", asset });
      } else setState({ status: "missing" });
    });
    return () => {
      cancelled = true;
    };
  }, [assetId]);

  return state;
}
