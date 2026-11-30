/**
 * Width of the docked widget-settings panel, which the user can drag wider.
 * Shared by the panel (its width) and DashboardScreen (the padding that pushes the dashboard).
 */
export const PANEL_DEFAULT = 448;
/** About two thirds of the default: narrower than this the form gets cramped. */
export const PANEL_MIN = 300;
export const PANEL_MAX = 720;
/**
 * The panel can't grow past viewport - this. It is the narrowest grid we keep as 12 columns (GridEditor,
 * `keepDesktopLayout`: 440px) plus the page padding (48px), the scrollbar (up to ~17px) and a little air.
 */
export const PANEL_KEEP_FOR_DASHBOARD = 560;

const KEY = "aibox-adoption:panel-width:v1";

export const clampPanel = (px: number) => Math.round(Math.min(PANEL_MAX, Math.max(PANEL_MIN, px)));

/** Largest width allowed right now (the dashboard must keep room), never below the minimum. */
export const maxPanelFor = (viewportWidth: number) =>
  Math.max(PANEL_MIN, Math.min(PANEL_MAX, viewportWidth - PANEL_KEEP_FOR_DASHBOARD));

export function readPanelWidth(): number {
  try {
    const v = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(v) && v > 0 ? clampPanel(v) : PANEL_DEFAULT;
  } catch {
    return PANEL_DEFAULT;
  }
}

export function savePanelWidth(px: number) {
  try {
    window.localStorage.setItem(KEY, String(px));
  } catch {
    /* private mode: the width just isn't remembered */
  }
}

/**
 * CSS length for the panel: the chosen width, but narrowed on a small window so the dashboard keeps
 * its room (so a width saved on a big monitor still works on a laptop).
 */
export const panelCssWidth = (px: number) =>
  `max(${PANEL_MIN}px, min(${px}px, calc(100vw - ${PANEL_KEEP_FOR_DASHBOARD}px)))`;
