"use client";

import { useCallback, useEffect, useState } from "react";
import { dataProvider, type KpiResult, type SeriesPoint } from "@/lib/data";
import type { DataSource, DateRange } from "@/lib/schema/dashboard";

type State<T> = { status: "loading" } | { status: "error"; error: Error } | { status: "ready"; data: T };

/** Minimal fetch hook. Swap for TanStack Query if the app grows caching needs. */
function useAsync<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    load()
      .then((data) => !cancelled && setState({ status: "ready", data }))
      .catch((error: Error) => !cancelled && setState({ status: "error", error }));
    return () => {
      cancelled = true;
    };
    // `key` captures every input of `load`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}

export function useKpi(source: DataSource, range: DateRange) {
  const key = JSON.stringify([source, range]);
  return useAsync<KpiResult>(key, () =>
    dataProvider.getKpi({
      productId: source.productId,
      metricIds: source.metricIds,
      aggregation: source.aggregation,
      range,
    }),
  );
}

/** One series per metric id, all over the same months. */
export function useSeries(source: DataSource, range: DateRange) {
  const key = JSON.stringify([source.productId, source.metricIds, range]);
  return useAsync<SeriesPoint[][]>(key, () =>
    Promise.all(
      source.metricIds.map((metricId) =>
        dataProvider.getSeries({ productId: source.productId, metricId, range }),
      ),
    ),
  );
}
