/** which view: crt or plain */
export type ViewMode = "crt" | "plain"

/** localStorage key for the visitor's chosen view */
export const VIEW_KEY = "skyclo-view"
/** localStorage key for when the terminal was last shown (skips the boot on quick returns) */
export const SEEN_KEY = "skyclo-crt-seen"

/** phones always get plain, otherwise a saved choice, otherwise crt (unless motion is reduced) */
export function decideMode({
    mobile,
    saved,
    reduced,
}: {
    mobile: boolean
    saved: string | null
    reduced: boolean
}): ViewMode {
    if (mobile) return "plain"
    if (saved === "plain" || saved === "crt") return saved
    return reduced ? "plain" : "crt"
}

/** touch-first or narrower than 700px */
export function isMobile(): boolean {
    const w = Math.min(window.innerWidth || 1e4, document.documentElement.clientWidth || 1e4)
    return window.matchMedia("(pointer: coarse)").matches || w < 700
}

/**
 * Runs in <head> before first paint and sets <html data-view>, so a desktop visitor never
 * sees the plain view flash before the terminal. Same rules as decideMode and isMobile;
 * keep the two in step.
 */
export const PREPAINT = `try{var e=document.documentElement,q=function(s){return window.matchMedia(s).matches},w=Math.min(window.innerWidth||1e4,e.clientWidth||1e4),s=null;try{s=localStorage.getItem(${JSON.stringify(VIEW_KEY)})}catch(_){}e.dataset.view=q("(pointer: coarse)")||w<700?"plain":s==="plain"||s==="crt"?s:q("(prefers-reduced-motion: reduce)")?"plain":"crt"}catch(_){}`
