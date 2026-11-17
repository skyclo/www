"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useView } from "@/components/view/ViewShell"
import { bulgeScale, makeBulgeMap } from "./fx/bulge"
import { drawScanlines } from "./fx/scanlines"

type Layout = {
    /** supersampled screen size in CSS px */
    w: number
    h: number
    /** text size, top inset and text area height */
    fpx: number
    top: number
    textH: number
    dpr: number
}

/** Text grid sized from the screen; never smaller than the browser's base font */
function measure(root: HTMLElement, dpr0: number, ss: number): Layout {
    const w = root.clientWidth
    const h = root.clientHeight
    const dpr = window.devicePixelRatio || 1
    // browser zoom raises the DPR; scale the text with it
    const zoom = Math.max(1, dpr / dpr0)
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const fpx = Math.max(Math.min(h * 0.0305, w * 0.034) * zoom, rem * ss)
    const lh = fpx * 1.15
    const top = h * 0.03
    const rows = Math.max(10, Math.floor((h - top * 2) / lh))
    return { w, h, fpx, top, textH: rows * lh, dpr }
}

/** The terminal view: a top bar with the way back to plain, then the CRT screen */
export function Terminal() {
    const { setMode } = useView()
    const backRef = useRef<HTMLAnchorElement>(null)
    const boxRef = useRef<HTMLDivElement>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    // standard-density screens render the CRT at 2x and scale it down, which smooths the
    // warp's 1px stair-steps; high-DPI screens already have fine pixels
    const [{ dpr0, ss }] = useState(() => {
        const d = window.devicePixelRatio || 1
        return { dpr0: d, ss: d < 1.5 ? 2 : 1 }
    })
    const [mapUrl] = useState(() => makeBulgeMap())
    const [layout, setLayout] = useState<Layout | null>(null)

    const remeasure = useCallback(() => {
        if (rootRef.current) setLayout(measure(rootRef.current, dpr0, ss))
    }, [dpr0, ss])

    useEffect(() => {
        backRef.current?.focus({ preventScroll: true })
    }, [])

    // follow window resizes and DPR changes (zoom, moving to another monitor)
    useEffect(() => {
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

    useEffect(() => {
        if (layout && canvasRef.current) {
            drawScanlines(canvasRef.current, layout.w, layout.h, Math.min(layout.dpr, 2), ss)
        }
    }, [layout, ss])

    const fw = layout?.w ?? 1440
    const fh = layout?.h ?? 900

    return (
        <div className="fixed inset-0 z-40 flex flex-col bg-black">
            <div className="flex min-h-10 flex-none items-center justify-between gap-4 border-b border-term-rule bg-black px-4 font-plain text-sm leading-[1.4] text-md-dim">
                <span>skyclo.dev</span>
                <a
                    ref={backRef}
                    href="#plain"
                    className="inline-flex min-h-10 items-center px-1 text-[#d0d0d0] underline underline-offset-[0.2em] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md-focus"
                    onClick={e => {
                        e.preventDefault()
                        setMode("plain")
                    }}>
                    Plain view
                </a>
            </div>
            <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
                <div
                    ref={rootRef}
                    className="[container-type:size] absolute top-0 left-0 origin-top-left overflow-hidden bg-black font-term"
                    style={{
                        width: `${ss * 100}%`,
                        height: `${ss * 100}%`,
                        transform: `scale(${1 / ss})`,
                        willChange: ss > 1 ? "transform" : "auto",
                    }}>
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

                    <div className="pon absolute inset-0">
                        <div
                            className="absolute inset-0"
                            style={mapUrl ? { filter: "url(#crt-bulge)" } : undefined}>
                            {/* screen glass */}
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,var(--color-term-screen)_0%,#000_80%)]" />
                            {/* slow bright band rolling down the screen */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 overflow-hidden">
                                <div className="roll h-[18%] bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.03),transparent)]" />
                            </div>
                            {/* text */}
                            <div
                                className="flk glow pointer-events-none absolute inset-x-[3.2cqw] flex flex-col leading-[1.15] text-cga-gray antialiased [text-rendering:geometricPrecision]"
                                style={{
                                    top: layout?.top ?? 27,
                                    height: layout?.textH ?? 840,
                                    fontSize: layout?.fpx ?? 27,
                                }}>
                                <div className="whitespace-pre">
                                    <span className="text-cga-lgreen">C:/skyclo&gt;</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <canvas
                        ref={canvasRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 size-full"
                    />
                    {/* grain */}
                    <svg
                        aria-hidden="true"
                        className="nz pointer-events-none absolute -top-[10%] -left-[10%] h-[120%] w-[120%] opacity-6 mix-blend-screen">
                        <filter id="crt-nz">
                            <feTurbulence
                                type="fractalNoise"
                                baseFrequency="1.1"
                                numOctaves="1"
                                stitchTiles="stitch"
                            />
                        </filter>
                        <rect width="100%" height="100%" filter="url(#crt-nz)" />
                    </svg>
                    {/* vignette, bezel shadow and glare */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_110%_110%_at_50%_50%,transparent_50%,rgba(0,0,0,0.8)_100%)]"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[6cqh/7cqh] shadow-[0_0_0_8cqh_#000,inset_0_0_7cqh_1.5cqh_rgba(0,0,0,0.92)]"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_36%_at_30%_22%,rgba(255,255,255,0.06),transparent_70%),radial-gradient(ellipse_80%_70%_at_50%_50%,rgba(255,255,255,0.025),transparent_70%)]"
                    />
                </div>
            </div>
        </div>
    )
}
