/**
 * The workspaces created in the app, kept in memory after one read from workspaceRepository.
 * `lib/products/registry.ts` reads it (getProduct, getMetric, useProducts) so a custom workspace works
 * everywhere a built-in product does. Components should go through the registry, not this store.
 *
 * Not "use client": the registry is also imported by server pages, where this store is simply empty
 * (built-in products are known on the server; custom ones are resolved in the browser by WorkspaceGate).
 */
import { create } from "zustand";
import { workspaceRepository } from "@/lib/repositories/workspace-repository";
import type { Workspace } from "@/lib/schema/workspace";

interface WorkspaceState {
  custom: Workspace[];
  loaded: boolean;
  load(): void;
  save(workspace: Workspace): Promise<Workspace>;
  remove(id: string): Promise<void>;
}

let requested = false;

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  custom: [],
  loaded: false,
  load: () => {
    if (requested || typeof window === "undefined") return;
    requested = true;
    void workspaceRepository
      .list()
      .then((custom) => set({ custom, loaded: true }))
      .catch(() => {
        requested = false;
        set({ loaded: true });
      });
  },
  save: async (workspace) => {
    const stored = await workspaceRepository.save(workspace);
    set((s) => ({
      custom: s.custom.some((w) => w.id === stored.id) ? s.custom.map((w) => (w.id === stored.id ? stored : w)) : [...s.custom, stored],
    }));
    return stored;
  },
  remove: async (id) => {
    await workspaceRepository.remove(id);
    set((s) => ({ custom: s.custom.filter((w) => w.id !== id) }));
  },
}));
