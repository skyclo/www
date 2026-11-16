"use client"

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import type { Image } from "@/lib/types"
import { focusRing } from "./ui"

const SLIDE_MS = 7000
const RESUME_MS = 90_000
const CONTROLS_MS = 2500

/** Width of progress bar */
export function fillStyle(
    k: number,
    cur: number,
    seconds: number,
    flip: number,
    paused: boolean,
    reduced: boolean
): CSSProperties {
    if (k < cur) return { width: "100%" }
    if (k > cur) return { width: 0 }
    if (reduced) return { width: "100%" }
    return {
        animation: `${flip % 2 ? "mdfillA" : "mdfillB"} ${seconds}s linear forwards`,
        animationPlayState: paused ? "paused" : "running",
    }
}

/** Stacked slides that cross-fade */
export function Slides({
    images,
    cur,
    decorative = false,
}: {
    images: Image[]
    cur: number
    decorative?: boolean
}) {
    return images.map((im, k) => (
        <span
            key={k}
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-600 motion-reduce:transition-none"
            style={{ opacity: k === cur ? 1 : 0 }}
            aria-hidden={decorative || k !== cur}>
            {im.src ? (
                <img
                    className="block size-full object-cover"
                    src={im.src}
                    alt={decorative ? "" : im.alt}
                />
            ) : decorative ? (
                <span aria-hidden="true">[ no image available ]</span>
            ) : (
                <span role="img" aria-label={im.alt}>
                    [ no image available ]
                </span>
            )}
        </span>
    ))
}

/**
 * Slideshow state. Advances every 7s. Pauses on manual change, resumes
 * after 90s without interaction. Controls fade out after 2.5s idle.
 */
export function useCarousel(n: number) {
    const reduced = useReducedMotion()
    const [img, setImg] = useState(0)
    const [paused, setPaused] = useState(false)
    const [nonce, setNonce] = useState(0)
    const [controls, setControls] = useState(true)
    const autoPaused = useRef(false)
    const resumeT = useRef<number>(undefined)
    const controlsT = useRef<number>(undefined)

    useEffect(() => {
        if (n < 2 || reduced || paused) return
        const t = window.setInterval(() => setImg(i => (i + 1) % n), SLIDE_MS)
        return () => clearInterval(t)
    }, [n, reduced, paused, nonce])

    const showControls = useCallback(() => {
        setControls(true)
        clearTimeout(controlsT.current)
        controlsT.current = window.setTimeout(() => setControls(false), CONTROLS_MS)
    }, [])

    const armResume = useCallback(() => {
        clearTimeout(resumeT.current)
        resumeT.current = window.setTimeout(() => {
            if (!autoPaused.current) return
            autoPaused.current = false
            setPaused(false)
            setNonce(x => x + 1)
        }, RESUME_MS)
    }, [])

    useEffect(() => {
        showControls()
        return () => {
            clearTimeout(controlsT.current)
            clearTimeout(resumeT.current)
        }
    }, [showControls])

    const go = (i: number) => {
        const wasRunning = !paused || autoPaused.current
        setImg(((i % n) + n) % n)
        setPaused(true)
        setNonce(x => x + 1)
        if (wasRunning) {
            autoPaused.current = true
            armResume()
        }
        showControls()
    }

    const toggle = () => {
        autoPaused.current = false
        clearTimeout(resumeT.current)
        showControls()
        if (paused) setNonce(x => x + 1)
        setPaused(!paused)
    }

    const nudge = () => {
        if (autoPaused.current) armResume()
    }

    return { img, paused, nonce, controls, reduced, go, toggle, nudge, showControls }
}

export type CarouselState = ReturnType<typeof useCarousel>

/** Overlay control; hidden while the stage is idle */
const ctl = `absolute z-3 flex cursor-pointer items-center justify-center border border-white/25 bg-[rgb(10_10_10/0.45)] leading-none text-white opacity-55 transition-opacity duration-350 hover:opacity-95 focus-visible:opacity-95 group-data-idle/stage:pointer-events-none group-data-idle/stage:opacity-0 ${focusRing}`
const arrow = `${ctl} top-1/2 size-11 -translate-y-1/2 rounded-full text-[1.05rem]`

export function Carousel({ name, images, c }: { name: string; images: Image[]; c: CarouselState }) {
    const [focused, setFocused] = useState(false)
    const multi = images.length > 1
    const cur = images[c.img]
    const idle = !c.controls && !focused
    return (
        <>
            <figure
                className="mb-2"
                aria-roledescription="carousel"
                aria-label={`${name} screenshots`}>
                <div
                    className="group/stage relative aspect-video w-full overflow-hidden rounded-[3px] border border-md-line bg-md-shot text-[#6a6a6a]"
                    data-idle={idle || undefined}
                    onFocus={() => setFocused(true)}
                    onBlur={e => {
                        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
                    }}>
                    <Slides images={images} cur={c.img} />
                    {multi && (
                        <>
                            <button
                                type="button"
                                className={`${arrow} left-3`}
                                aria-label="Previous screenshot"
                                onClick={() => c.go(c.img - 1)}>
                                &lt;
                            </button>
                            <button
                                type="button"
                                className={`${arrow} right-3`}
                                aria-label="Next screenshot"
                                onClick={() => c.go(c.img + 1)}>
                                &gt;
                            </button>
                            <button
                                type="button"
                                className={`${ctl} right-[0.6rem] bottom-[0.6rem] size-11 rounded-md`}
                                aria-label={c.paused ? "Play slideshow" : "Pause slideshow"}
                                onClick={c.toggle}>
                                <svg
                                    className="size-4 fill-current"
                                    viewBox="0 0 16 16"
                                    aria-hidden="true">
                                    {c.paused ? (
                                        <path d="M4 2.2v11.6c0 .5.5.8.9.5l8.6-5.8c.4-.3.4-.8 0-1.1L4.9 1.7c-.4-.3-.9 0-.9.5z" />
                                    ) : (
                                        <>
                                            <rect x="3" y="2" width="3.5" height="12" rx="0.6" />
                                            <rect x="9.5" y="2" width="3.5" height="12" rx="0.6" />
                                        </>
                                    )}
                                </svg>
                            </button>
                        </>
                    )}
                </div>
                <figcaption className="mt-[0.4rem] text-[0.9rem] text-md-dim">
                    <span aria-live={c.paused || c.reduced ? "polite" : "off"}>
                        {c.img + 1} / {images.length}
                    </span>
                    {"  "}
                    {cur.alt || name}
                </figcaption>
            </figure>
            <ul className="mt-2 mb-5 flex flex-wrap gap-2" aria-label="Screenshots">
                {images.map((im, k) => (
                    <li key={k}>
                        <button
                            type="button"
                            className={`relative aspect-video min-h-11 w-[5.5rem] cursor-pointer overflow-hidden rounded-[3px] border border-[#333] bg-md-shot text-xs text-[#6a6a6a] opacity-70 transition-[border-color,box-shadow,opacity] duration-400 hover:opacity-100 aria-[current=true]:border-md-link aria-[current=true]:opacity-100 aria-[current=true]:shadow-[0_0_0_1px_var(--color-md-link)] max-sm:w-[4.5rem] ${focusRing}`}
                            aria-label={`Show screenshot ${k + 1}: ${im.alt}`}
                            aria-current={k === c.img}
                            onClick={() => c.go(k)}>
                            {im.src ? (
                                <img className="block size-full object-cover" src={im.src} alt="" />
                            ) : (
                                <span aria-hidden="true">{k + 1}</span>
                            )}
                            <span
                                className="absolute inset-x-0 bottom-0 h-[3px] bg-black/55 transition-opacity duration-400"
                                aria-hidden="true"
                                style={{ opacity: k === c.img && multi ? 1 : 0 }}>
                                <i
                                    className="absolute inset-y-0 left-0 w-0 bg-md-link"
                                    style={
                                        k === c.img
                                            ? fillStyle(
                                                  k,
                                                  c.img,
                                                  SLIDE_MS / 1000,
                                                  c.nonce + c.img,
                                                  c.paused,
                                                  c.reduced
                                              )
                                            : undefined
                                    }
                                />
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </>
    )
}
