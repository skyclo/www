"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import type { Project } from "@/lib/types"
import { Slides, fillStyle } from "./Carousel"
import { focusRing, mute } from "./ui"

const HOVER_MS = 3500

export function ProjectCard({ project }: { project: Project }) {
    const reduced = useReducedMotion()
    const [hover, setHover] = useState(false)
    const [cur, setCur] = useState(0)
    const images = project.images.length ? project.images : [{ src: "", alt: project.name }]
    const n = images.length

    // while hovered or focused, the card cycles through its screenshots
    useEffect(() => {
        if (!hover || n < 2 || reduced) return
        const t = window.setInterval(() => setCur(i => (i + 1) % n), HOVER_MS)
        return () => clearInterval(t)
    }, [hover, n, reduced])

    const enter = () => {
        setCur(0)
        setHover(true)
    }
    const leave = () => {
        setHover(false)
        setCur(0)
    }

    return (
        <Link
            href={`/projects/${encodeURIComponent(project.id)}`}
            scroll={false}
            id={`card-${project.id}`}
            aria-haspopup="dialog"
            className={`group flex h-full w-full flex-col overflow-hidden rounded border border-md-line bg-md-card text-left hover:border-[#555] max-sm:min-h-[7.5rem] max-sm:flex-row max-sm:items-stretch ${focusRing}`}
            onClick={leave}
            onMouseEnter={enter}
            onMouseLeave={leave}
            onFocus={enter}
            onBlur={leave}>
            <span className="relative flex aspect-video w-full items-center justify-center overflow-hidden border-b border-md-line bg-md-shot text-[0.85rem] text-[#6a6a6a] max-sm:aspect-auto max-sm:w-[7.5rem] max-sm:flex-none max-sm:border-r max-sm:border-b-0 max-sm:px-[0.4rem] max-sm:text-center max-sm:text-[0.7rem] max-2xs:w-[5.5rem]">
                <Slides images={images} cur={cur} decorative />
                {hover && n > 1 && (
                    <span
                        className="absolute inset-x-[0.6rem] top-[0.6rem] z-2 flex gap-1 max-sm:inset-x-[0.4rem] max-sm:top-[0.4rem]"
                        aria-hidden="true">
                        {images.map((_, k) => (
                            <span
                                key={k}
                                className="relative h-[3px] flex-1 overflow-hidden rounded-[2px] bg-white/28">
                                <i
                                    className="absolute inset-y-0 left-0 w-0 bg-white"
                                    style={fillStyle(k, cur, HOVER_MS / 1000, cur, false, reduced)}
                                />
                            </span>
                        ))}
                    </span>
                )}
            </span>
            <span className="flex flex-col gap-[0.35rem] px-4 pt-[0.9rem] pb-4 max-sm:min-w-0 max-sm:flex-1 max-sm:gap-[0.2rem] max-sm:px-[0.8rem] max-sm:pt-[0.7rem] max-sm:pb-[0.8rem]">
                <span className="font-bold text-white">
                    <span className={mute} aria-hidden="true">
                        ##{" "}
                    </span>
                    {project.name}
                </span>
                <span className={project.live ? "text-md-live" : "text-md-dim"}>
                    {project.status}
                </span>
                <span className="max-sm:line-clamp-3">{project.summary}</span>
                <span
                    className="mt-1 text-[0.9rem] text-md-link group-hover:text-white"
                    aria-hidden="true">
                    Details ▶
                </span>
            </span>
        </Link>
    )
}
