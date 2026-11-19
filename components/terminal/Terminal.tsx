"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useView } from "@/components/view/ViewShell"
import { pathToPage } from "@/lib/routes"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import type { TerminalData } from "@/lib/types"
import { bulgeScale, makeBulgeMap } from "./fx/bulge"
import { makeNoiseTile } from "./fx/noise"
import { drawScanlines } from "./fx/scanlines"
import { MousePointer, TermRow } from "./TermRow"
import { useTerminal } from "./useTerminal"

type Layout = {
    // Supersampled screen size in CSS px
    w: number
    h: number
    // Text size, top inset and text area height
    fpx: number
    top: number
    textH: number
    dpr: number
}

// Sizes the text grid from the screen, never smaller than the browser's base font
function measure(root: HTMLElement, dpr0: number, ss: number): Layout {
    const w = root.clientWidth
    const h = root.clientHeight
    const dpr = window.devicePixelRatio || 1
    // Browser zoom raises the DPR so scale the text with it
    const zoom = Math.max(1, dpr / dpr0)
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const fpx = Math.max(Math.min(h * 0.0305, w * 0.034) * zoom, rem * ss)
    const lh = fpx * 1.15
    const top = h * 0.03
    const rows = Math.max(10, Math.floor((h - top * 2) / lh))
    return { w, h, fpx, top, textH: rows * lh, dpr }
}

// Blinks from a timer instead of CSS since any animation inside the bent layer makes
// Firefox redo the whole bend on every tick
function Caret({ ch, reduced }: { ch: string; reduced: boolean }) {
    const [on, setOn] = useState(true)
    useEffect(() => {
        if (reduced) return setOn(true)
        const t = window.setInterval(() => setOn(v => !v), 500)
        return () => clearInterval(t)
    }, [reduced])
    return (
        <span aria-hidden="true" className={on ? "bg-cga-gray text-cga-black" : "text-cga-white"}>
            {ch}
        </span>
    )
}

// Biggest window that still renders at 2x (about 1600x940)
const SUPERSAMPLE_MAX_AREA = 1_500_000

function pickSupersample() {
    const small = window.innerWidth * window.innerHeight <= SUPERSAMPLE_MAX_AREA
    return (window.devicePixelRatio || 1) < 1.5 && small ? 2 : 1
}

// Firefox takes about 300ms to draw the warp on a big window, any sooner and the line gets skipped
const WARP_DRAW_MS = 400

const FONT_WAIT_MS = 2500

function TopBar() {
    const { setMode } = useView()
    return (
        <div className="flex min-h-10 flex-none items-center justify-between gap-4 border-b border-term-rule bg-black px-4 font-plain text-sm leading-[1.4] text-md-dim">
            <span>skyclo.dev</span>
            <a
                href="#plain"
                className="inline-flex min-h-10 items-center px-1 text-[#d0d0d0] underline underline-offset-[0.2em] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md-focus"
                onClick={e => {
                    e.preventDefault()
                    setMode("plain")
                }}>
                Plain view
            </a>
        </div>
    )
}

// Stays off until VT323 loads since the fallback font is proportional and breaks the grid
export function Terminal({ data }: { data: TerminalData }) {
    const [fontReady, setFontReady] = useState(false)
    useEffect(() => {
        let live = true
        const done = () => {
            if (live) setFontReady(true)
        }
        const cap = window.setTimeout(done, FONT_WAIT_MS)
        const family = getComputedStyle(document.documentElement)
            .getPropertyValue("--font-vt323")
            .trim()
        if (document.fonts && family) document.fonts.load(`1em ${family}`).then(done, done)
        else done()
        return () => {
            live = false
            clearTimeout(cap)
        }
    }, [])

    return (
        <div className="fixed inset-0 z-40 flex flex-col bg-black">
            <TopBar />
            <Screen data={data} fontReady={fontReady} />
        </div>
    )
}

function Screen({ data, fontReady }: { data: TerminalData; fontReady: boolean }) {
    const boxRef = useRef<HTMLDivElement>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const txtRef = useRef<HTMLDivElement>(null)
    const measRef = useRef<HTMLSpanElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const reduced = useReducedMotion()
    const [coarse] = useState(() => window.matchMedia("(pointer: coarse)").matches)

    // 2x smooths out the warp's stair-steps on low DPI screens. Big windows skip it because
    // Firefox chokes on the draw. Gets picked again on resize so maximizing drops it
    const [dpr0] = useState(() => window.devicePixelRatio || 1)
    const [ss, setSs] = useState(pickSupersample)
    const [mapUrl] = useState(() => makeBulgeMap())
    const [noiseUrl] = useState(() => makeNoiseTile())
    const [layout, setLayout] = useState<Layout | null>(null)
    const [cell, setCell] = useState({ cw: 10, cols: 120 })

    const remeasure = useCallback(() => {
        const next = pickSupersample()
        // The resize observer fires again once the root has changed size
        if (next !== ss) return setSs(next)
        if (rootRef.current) setLayout(measure(rootRef.current, dpr0, ss))
    }, [dpr0, ss])

    const [powerAt, setPowerAt] = useState<number | null>(null)

    // Watch for resizes and DPR changes (zoom, moving to another monitor)
    useLayoutEffect(() => {
        remeasure()
        const ro = new ResizeObserver(remeasure)
        if (boxRef.current) ro.observe(boxRef.current)
        let mq: MediaQueryList | undefined
        const watchDpr = () => {
            mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
            mq.addEventListener("change", onDpr, { once: true })
        }
        const onDpr = () => {
            remeasure()
            watchDpr()
        }
        watchDpr()
        return () => {
            ro.disconnect()
            mq?.removeEventListener("change", onDpr)
        }
    }, [remeasure])

    const countCols = useCallback(() => {
        const meas = measRef.current
        const txt = txtRef.current
        if (meas && txt && meas.offsetWidth) {
            const cw = meas.offsetWidth / 10
            setCell({ cw, cols: Math.floor(txt.clientWidth / cw) })
        }
    }, [])

    useLayoutEffect(() => {
        if (layout && canvasRef.current) {
            drawScanlines(canvasRef.current, layout.w, layout.h, Math.min(layout.dpr, 2), ss)
        }
        countCols()
    }, [layout, ss, countCols])

    const laidOutAt = useRef(0)
    useEffect(() => {
        if (layout && !laidOutAt.current) laidOutAt.current = performance.now()
    }, [layout])

    // Recount with VT323 loaded, let it paint, wait for the warp to draw, then power on
    useEffect(() => {
        if (!layout || !fontReady || powerAt !== null) return
        countCols()
        let f2 = 0
        let tm = 0
        const f1 = requestAnimationFrame(() => {
            f2 = requestAnimationFrame(() => {
                const wait = laidOutAt.current + WARP_DRAW_MS - performance.now()
                tm = window.setTimeout(() => setPowerAt(Date.now()), Math.max(0, wait))
            })
        })
        return () => {
            cancelAnimationFrame(f1)
            cancelAnimationFrame(f2)
            clearTimeout(tm)
        }
    }, [layout, fontReady, powerAt, countCols])

    useEffect(() => {
        if (powerAt !== null) inputRef.current?.focus({ preventScroll: true })
    }, [powerAt])

    const fpx = layout?.fpx ?? 27
    const textH = layout?.textH ?? 840
    const [initialPage] = useState(() => pathToPage(location.pathname, location.search))
    const t = useTerminal(
        data,
        initialPage,
        { cols: cell.cols, textH, fpx, coarse, reduced, powerAt },
        { root: rootRef, txt: txtRef, input: inputRef }
    )
    const ch = fpx * 1.15

    const glass =
        powerAt === null
            ? "opacity-0"
            : t.off
              ? "glass-off"
              : t.boots % 2
                ? "glass-on2"
                : "glass-on"

    const fw = layout?.w ?? 1440
    const fh = layout?.h ?? 900

    return (
        <>
            <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
                <div
                    ref={rootRef}
                    className={`[container-type:size] absolute top-0 left-0 origin-top-left overflow-hidden bg-black font-term ${coarse ? "touch" : ""}`}
                    {...t.screenHandlers}
                    style={{
                        cursor: t.pointer ? "none" : "default",
                        width: `${ss * 100}%`,
                        height: `${ss * 100}%`,
                        transform: `scale(${1 / ss})`,
                        willChange: ss > 1 ? "transform" : "auto",
                    }}>
                    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                        {t.announce}
                    </div>
                    <svg aria-hidden="true" width="0" height="0" className="absolute">
                        <filter
                            id="crt-bulge"
                            filterUnits="userSpaceOnUse"
                            x="0"
                            y="0"
                            width={fw}
                            height={fh}
                            colorInterpolationFilters="sRGB">
                            <feImage
                                href={mapUrl}
                                x="0"
                                y="0"
                                width={fw}
                                height={fh}
                                preserveAspectRatio="none"
                                result="map"
                            />
                            <feDisplacementMap
                                in="SourceGraphic"
                                in2="map"
                                scale={bulgeScale(fw)}
                                xChannelSelector="R"
                                yChannelSelector="G"
                                result="warp"
                            />
                            <feGaussianBlur in="warp" stdDeviation="0.45" />
                        </filter>
                    </svg>

                    {/* Paused on the first frame so Firefox has the warp drawn before it plays */}
                    <div
                        className={`${powerAt === null ? "pon" : t.off ? "poff" : t.boots % 2 ? "pon2" : "pon"} absolute inset-0 will-change-transform`}
                        style={powerAt === null ? { animationPlayState: "paused" } : undefined}>
                        <div
                            className="absolute inset-0"
                            style={mapUrl ? { filter: "url(#crt-bulge)" } : undefined}>
                            {/* Screen glass */}
                            <div
                                className={`absolute inset-0 ${t.bsod ? "bg-cga-red" : "bg-[radial-gradient(ellipse_at_50%_50%,var(--color-term-screen)_0%,#000_80%)]"}`}
                            />
                            {/* Text */}
                            <div
                                ref={txtRef}
                                className="glow pointer-events-none absolute inset-x-[3.2cqw] flex flex-col leading-[1.15] text-cga-gray antialiased [text-rendering:geometricPrecision]"
                                style={{
                                    top: layout?.top ?? 27,
                                    height: textH,
                                    fontSize: fpx,
                                    visibility: layout ? undefined : "hidden",
                                }}>
                                <div
                                    aria-hidden="true"
                                    className="relative min-h-0 flex-1 overflow-hidden">
                                    {t.rows.map((v, i) => (
                                        <TermRow
                                            key={i}
                                            view={v}
                                            sel={t.sel}
                                            reduced={reduced}
                                            phase={t.phase}
                                            activate={t.activate}
                                        />
                                    ))}
                                    {t.beam !== null && (
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-x-0 bg-term-beam"
                                            style={{
                                                height: 2 * ss,
                                                boxShadow: `0 0 ${14 * ss}px ${3 * ss}px rgba(170,255,220,0.6)`,
                                                top: `calc(${t.beam} * 1.15em)`,
                                            }}
                                        />
                                    )}
                                    {t.scrollbar && t.lit && (
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-y-0 right-0 w-[0.5ch] bg-term-rule">
                                            <div
                                                className="absolute right-0 w-[0.5ch] bg-cga-cyan"
                                                style={{
                                                    top: `${t.scrollbar.top.toFixed(2)}%`,
                                                    height: `${t.scrollbar.height.toFixed(2)}%`,
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Command line */}
                                <div
                                    data-prompt
                                    className="relative block h-[1.15em] min-h-[1.15em] overflow-hidden whitespace-pre"
                                    // Opacity instead of visibility so the input can still take focus.
                                    // While booting it takes no space but still catches key presses
                                    style={
                                        t.booting || t.bsod
                                            ? {
                                                  position: "absolute",
                                                  height: 0,
                                                  minHeight: 0,
                                                  opacity: 0,
                                              }
                                            : t.lit
                                              ? undefined
                                              : { opacity: 0 }
                                    }>
                                    {t.mega ? (
                                        // mega's status line: message in the middle, cursor position on the right
                                        <>
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-x-0 top-0 text-center">
                                                <span className="bg-cga-gray text-cga-black">
                                                    {t.mega.note}
                                                </span>
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className="absolute top-0 right-0 text-cga-dgray">
                                                {t.mega.pos}
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <span aria-hidden="true" className="text-cga-lgreen">
                                                {t.prompt.path}&gt;
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className="bg-cga-dgray text-cga-black">
                                                {t.prompt.left}
                                            </span>
                                            <span aria-hidden="true" className="text-cga-white">
                                                {t.prompt.before}
                                            </span>
                                            <Caret ch={t.prompt.at} reduced={reduced} />
                                            <span aria-hidden="true" className="text-cga-white">
                                                {t.prompt.after}
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className="bg-cga-dgray text-cga-black">
                                                {t.prompt.right}
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className={`absolute top-0 right-0 whitespace-pre ${t.prompt.msgErr ? "text-cga-lred" : "text-cga-lgreen"}`}>
                                                {t.prompt.msg}
                                            </span>
                                        </>
                                    )}
                                    <label htmlFor="crt-in" className="sr-only">
                                        {t.off
                                            ? "Logged off. Press any key to start again."
                                            : t.shutting
                                              ? "Logging off."
                                              : t.confirm
                                                ? "Log off? Press Y for yes or N for no."
                                                : t.bsod
                                                  ? "The terminal crashed. Press any key to go back."
                                                  : t.mega
                                                    ? "Read-only file viewer. Arrow keys move the cursor, Page Up and Page Down move by a screen, Escape exits."
                                                    : t.waiting
                                                      ? "Press any key to boot from disk."
                                                      : t.booting
                                                        ? "Starting up. Press any key to skip."
                                                        : "Terminal command line. Type a command and press Enter, or use the arrow keys and Enter to open items. Type help for commands, or plain for the plain view."}
                                    </label>
                                    <input
                                        ref={inputRef}
                                        id="crt-in"
                                        type="text"
                                        autoComplete="off"
                                        autoCapitalize="off"
                                        spellCheck={false}
                                        value={t.input}
                                        onChange={t.handlers.onInput}
                                        onKeyDown={t.handlers.onKey}
                                        onKeyUp={t.handlers.onCaret}
                                        onSelect={t.handlers.onCaret}
                                        className="absolute inset-0 w-full cursor-none border-0 p-0 opacity-0 [font:inherit]"
                                    />
                                </div>

                                {/* Function key bar */}
                                <div
                                    aria-hidden="true"
                                    className="flex min-h-[1.15em] flex-wrap whitespace-pre"
                                    style={
                                        t.booting || t.bsod
                                            ? { display: "none" }
                                            : t.lit
                                              ? undefined
                                              : { visibility: "hidden" }
                                    }>
                                    {t.fkeys.map((k, i) =>
                                        "gap" in k ? (
                                            <span key={i} className="flex-none">
                                                {k.gap}
                                            </span>
                                        ) : (
                                            <button
                                                key={i}
                                                type="button"
                                                tabIndex={-1}
                                                className="kb flex-none"
                                                onClick={e => {
                                                    e.stopPropagation()
                                                    t.focusInput()
                                                    t.runKey(k.action)
                                                }}>
                                                <span className="bg-cga-black text-cga-white">
                                                    {k.key}
                                                </span>
                                                <span
                                                    className={`kl text-cga-black ${t.keyLit(k.action) ? "bg-cga-lcyan" : "bg-cga-cyan"}`}>
                                                    {k.label}
                                                </span>
                                            </button>
                                        )
                                    )}
                                    <span className="min-w-0 flex-1 bg-cga-cyan" />
                                </div>

                                {/* Ten cells wide, used to measure the grid */}
                                <span
                                    ref={measRef}
                                    data-meas
                                    aria-hidden="true"
                                    className="invisible absolute top-0 left-0 inline-block whitespace-pre">
                                    MMMMMMMMMM
                                </span>
                                {t.selBoxes.map(b => (
                                    <div
                                        key={b.r}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute z-9 bg-cga-blue mix-blend-screen"
                                        style={{
                                            left: b.c0 * cell.cw,
                                            top: b.r * ch,
                                            width: (b.c1 - b.c0 + 1) * cell.cw,
                                            height: ch,
                                        }}
                                    />
                                ))}
                                {t.confirm && (
                                    <div
                                        role="dialog"
                                        aria-label="Log off"
                                        className="absolute z-5 w-[44ch] bg-cga-black text-cga-gray shadow-[0_0_0_1px_var(--color-cga-cyan)]"
                                        style={{
                                            left: `${t.confirm.left}ch`,
                                            top: `${t.confirm.top * 1.15}em`,
                                        }}>
                                        <div className="min-h-[1.15em] bg-cga-lgreen whitespace-pre text-cga-black [text-shadow:none]">
                                            {"  LOG OFF"}
                                        </div>
                                        <div className="min-h-[1.15em]" />
                                        <div className="min-h-[1.15em] whitespace-pre text-cga-white">
                                            {"  Are you sure you want to log off?"}
                                        </div>
                                        <div className="min-h-[1.15em]" />
                                        <div className="flex min-h-[1.15em] gap-[2ch] whitespace-pre">
                                            <span>{"  "}</span>
                                            {(["Yes", "No"] as const).map((l, i) => (
                                                <button
                                                    key={l}
                                                    type="button"
                                                    tabIndex={-1}
                                                    className="kb text-cga-black [text-shadow:none]"
                                                    // Inline since .kb clears the background
                                                    style={{
                                                        background:
                                                            t.confirm?.sel === i
                                                                ? "var(--color-cga-white)"
                                                                : "var(--color-cga-cyan)",
                                                    }}
                                                    onClick={() => t.answer(i === 0)}>
                                                    {` ${l} `}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="min-h-[1.15em]" />
                                    </div>
                                )}
                                {t.pointer && <MousePointer p={t.pointer} />}
                            </div>
                        </div>
                        {/* Kept out of the bent layer for the same Firefox reason as the caret */}
                        {/* Power-on flash, rounded to fake the tube shape since it can't be bent */}
                        <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-0 rounded-[6cqh/7cqh] bg-[radial-gradient(ellipse_75%_90%_at_50%_50%,#f4fff8_0%,#d8f0e2_45%,#5f7a6c_100%)] ${powerAt === null || t.off ? "opacity-0" : t.boots % 2 ? "pflash2" : "pflash"}`}
                        />
                        {/* Brightens the picture as it collapses to a line and a dot */}
                        {t.off && (
                            <div
                                aria-hidden="true"
                                className="poff-flash pointer-events-none absolute inset-0 bg-[#f4fff8]"
                            />
                        )}
                        <div
                            aria-hidden="true"
                            className="flk pointer-events-none absolute inset-0 bg-black opacity-0"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-hidden">
                            <div className="roll h-[18%] bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.03),transparent)]" />
                        </div>
                    </div>

                    {/* Lit glass fades in with the picture, the vignette and bezel stay on */}
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 ${glass}`}>
                        <canvas
                            ref={canvasRef}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 size-full"
                        />
                        {/* Grain */}
                        <div
                            aria-hidden="true"
                            className="nz pointer-events-none absolute -top-[10%] -left-[10%] h-[120%] w-[120%] opacity-6 mix-blend-screen"
                            style={noiseUrl ? { backgroundImage: `url(${noiseUrl})` } : undefined}
                        />
                    </div>
                    {/* Vignette and bezel shadow */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_110%_110%_at_50%_50%,transparent_50%,rgba(0,0,0,0.8)_100%)]"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[6cqh/7cqh] shadow-[0_0_0_8cqh_#000,inset_0_0_7cqh_1.5cqh_rgba(0,0,0,0.92)]"
                    />
                    {/* Glare */}
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 ${glass}`}>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_36%_at_30%_22%,rgba(255,255,255,0.06),transparent_70%),radial-gradient(ellipse_80%_70%_at_50%_50%,rgba(255,255,255,0.025),transparent_70%)]"
                        />
                    </div>
                </div>
            </div>
        </>
    )
}
