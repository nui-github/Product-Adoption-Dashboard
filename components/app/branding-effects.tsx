"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAsset } from "@/lib/assets/use-asset";
import { cssFamily, loadGoogleFont } from "@/lib/branding/google-fonts";
import { useBranding } from "@/lib/branding/use-branding";

const CREATED = "data-aibox-favicon";

/**
 * Applies the current workspace's favicon and font (from the URL: /p/{productId}/...), and puts the app's own
 * icon and font back when the workspace has none or the page isn't inside a workspace. Only the tab icon
 * is touched: the image is handed to the browser as a URL and is never inlined into the page.
 */
export function BrandingEffects() {
  const pathname = usePathname();
  const productId = /^\/p\/([^/]+)/.exec(pathname)?.[1] ?? "";
  const branding = useBranding(productId);
  const favicon = useAsset(branding?.favicon ?? "");
  const custom = favicon.status === "ready" ? favicon.asset : null;
  const fontFamily = branding?.font?.family;

  // The workspace's font: --app-font on <html> (read by --font-sans in globals.css) and the Google stylesheet.
  // Until the font file arrives the text shows in IBM Plex Sans Thai, the next font in the stack.
  useEffect(() => {
    if (!fontFamily) return;
    document.documentElement.style.setProperty("--app-font", cssFamily(fontFamily));
    void loadGoogleFont(fontFamily);
    return () => {
      document.documentElement.style.removeProperty("--app-font");
    };
  }, [fontFamily]);

  useEffect(() => {
    const iconLinks = () => [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')].filter((l) => !l.hasAttribute(CREATED));

    if (!custom) {
      document.querySelector(`link[${CREATED}]`)?.remove();
      for (const l of iconLinks()) {
        if (l.dataset.origHref !== undefined) l.setAttribute("href", l.dataset.origHref);
        if (l.dataset.origType !== undefined) l.setAttribute("type", l.dataset.origType);
        else if (l.dataset.origHref !== undefined) l.removeAttribute("type");
        delete l.dataset.origHref;
        delete l.dataset.origType;
      }
      return;
    }

    // Point every icon link at the custom image. Next/React may add or re-add icon links (page load,
    // navigation), so watch <head> and apply again; the work is idempotent and only changes attributes.
    const apply = () => {
      const links = iconLinks();
      if (links.length === 0) {
        const own = document.querySelector<HTMLLinkElement>(`link[${CREATED}]`) ?? document.createElement("link");
        own.rel = "icon";
        own.setAttribute(CREATED, "");
        own.href = custom.dataUrl;
        own.type = custom.type;
        if (!own.isConnected) document.head.appendChild(own);
        return;
      }
      document.querySelector(`link[${CREATED}]`)?.remove();
      for (const l of links) {
        if (l.dataset.origHref === undefined) {
          l.dataset.origHref = l.getAttribute("href") ?? "";
          if (l.hasAttribute("type")) l.dataset.origType = l.getAttribute("type") ?? "";
        }
        if (l.getAttribute("href") !== custom.dataUrl) l.setAttribute("href", custom.dataUrl);
        if (l.getAttribute("type") !== custom.type) l.setAttribute("type", custom.type);
        l.removeAttribute("sizes");
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, [custom]);

  return null;
}
