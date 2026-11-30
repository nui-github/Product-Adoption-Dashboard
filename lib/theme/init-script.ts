import { APPEARANCE_KEY, STRENGTH_VALUES } from "./themes";

/**
 * Runs in <head> before the first paint (static text, no user content), so the saved accent, effect strength
 * and background are there from the first frame. Mirrors `applyAppearance` in ./apply.ts for the saved theme.
 * Imports only from server-safe modules (a "use client" module would arrive as a reference, not a value).
 * It only reads this browser's own storage and fails silently.
 */
export const APPEARANCE_INIT_SCRIPT = `(function(){try{
var d=document.documentElement,t=localStorage.getItem("theme"),
s=JSON.parse(localStorage.getItem(${JSON.stringify(APPEARANCE_KEY)})||"null"),
o=s&&s.state&&s.state.overrides&&s.state.overrides[t];
if(!o)return;
if(/^[a-z]+$/.test(o.accent||""))d.dataset.accent=o.accent;
if(o.strength===0||o.strength===1||o.strength===2)d.style.setProperty("--fx",${JSON.stringify(STRENGTH_VALUES)}[o.strength]);
var b=o.bg;
if(b){
 if(b.kind==="image"){d.style.setProperty("--app-bg-image","none");d.dataset.bgOn=""}
 else if(/^[a-z-]+$/.test(b.id||"")){d.style.setProperty("--app-bg-image","var(--bgp-"+b.id+")");d.dataset.bgOn=""}
}
}catch(e){}})();`;
