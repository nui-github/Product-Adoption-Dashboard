/**
 * Where workspaces created in the app are saved (built-in products are code, not stored).
 * - local (default): this browser's localStorage
 * - api: GET/POST /workspaces, PUT/DELETE /workspaces/{id} on the backend (TODO, docs/API-CONTRACT.md "Workspaces")
 * Same switch as dashboards: NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 */
import { Workspace, WorkspaceList } from "@/lib/schema/workspace";

export interface WorkspaceRepository {
  list(): Promise<Workspace[]>;
  /** Insert or replace by id. */
  save(workspace: Workspace): Promise<Workspace>;
  remove(id: string): Promise<void>;
}

const KEY = "aibox-adoption:workspaces:v1";

function readAll(): Workspace[] {
  try {
    const parsed = WorkspaceList.safeParse(JSON.parse(window.localStorage.getItem(KEY) ?? "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const localWorkspaces: WorkspaceRepository = {
  async list() {
    return readAll();
  },
  async save(workspace) {
    const next = { ...workspace, updatedAt: new Date().toISOString() };
    const all = readAll();
    const i = all.findIndex((w) => w.id === next.id);
    if (i >= 0) all[i] = next;
    else all.push(next);
    window.localStorage.setItem(KEY, JSON.stringify(all));
    return next;
  },
  async remove(id) {
    window.localStorage.setItem(KEY, JSON.stringify(readAll().filter((w) => w.id !== id)));
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/** TODO(backend): store workspaces server-side. Only authorised managers may create, change or delete them. */
const apiWorkspaces: WorkspaceRepository = {
  async list() {
    const res = await fetch(`${BASE}/workspaces`, { credentials: "include" });
    if (!res.ok) throw new Error(`GET workspaces failed: ${res.status}`);
    return WorkspaceList.parse(await res.json());
  },
  async save(workspace) {
    const res = await fetch(`${BASE}/workspaces/${encodeURIComponent(workspace.id)}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(workspace),
    });
    if (!res.ok) throw new Error(`PUT workspace failed: ${res.status}`);
    return Workspace.parse(await res.json());
  },
  async remove(id) {
    const res = await fetch(`${BASE}/workspaces/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" });
    if (!res.ok && res.status !== 404) throw new Error(`DELETE workspace failed: ${res.status}`);
  },
};

export const workspaceRepository: WorkspaceRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiWorkspaces : localWorkspaces;
