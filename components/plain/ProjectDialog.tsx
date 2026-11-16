"use client"

import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react"
import { useRouter } from "next/navigation"
import type { Project } from "@/lib/types"
import { Carousel, useCarousel } from "./Carousel"
import { btn, Facts, Item, List, mute } from "./ui"

export function ProjectDialog({ project }: { project: Project }) {
    const router = useRouter()
    const images = project.images.length ? project.images : [{ src: "", alt: project.name }]
    const c = useCarousel(images.length)
    const closeRef = useRef<HTMLButtonElement>(null)

    const onClose = () => router.push("/projects", { scroll: false })

    // focus close and lock the page... on close (button, esc, backdrop or back) return focus to the card
    useEffect(() => {
        closeRef.current?.focus()
        const { overflow } = document.body.style
        document.body.style.overflow = "hidden"
        return () => {
            document.body.style.overflow = overflow
            document.getElementById(`card-${project.id}`)?.focus({ preventScroll: true })
        }
    }, [project.id])

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        c.nudge()
        c.showControls()
        if (e.key === "Escape") {
            e.preventDefault()
            onClose()
        } else if (e.key === "ArrowLeft") c.go(c.img - 1)
        else if (e.key === "ArrowRight") c.go(c.img + 1)
        else if (e.key === "Tab") {
            // keep focus inside the dialog
            const focusable = [
                ...e.currentTarget.querySelectorAll<HTMLElement>("button, a[href]"),
            ].filter(x => x.offsetParent !== null)
            if (!focusable.length) return
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault()
                last.focus()
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault()
                first.focus()
            }
        }
    }

    const onVeilClick = (e: MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose()
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
            onClick={onVeilClick}>
            <div
                className="max-h-[calc(100vh-2rem)] w-[min(52rem,100%)] overflow-y-auto rounded border border-[#333] bg-[#121212] px-5 pt-5 pb-6 max-sm:px-4 max-sm:pt-4 max-sm:pb-5"
                role="dialog"
                aria-modal="true"
                aria-labelledby="md-dlg-title"
                onKeyDown={onKeyDown}
                onMouseMove={() => {
                    c.showControls()
                    c.nudge()
                }}
                onClick={c.nudge}>
                <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="md-dlg-title"
                            className="text-xl leading-[1.35] font-bold text-white">
                            <span className={mute} aria-hidden="true">
                                ##{" "}
                            </span>
                            {project.name}
                        </h2>
                        <span className={project.live ? "text-md-live" : "text-md-dim"}>
                            {project.status}
                        </span>
                    </div>
                    <button
                        ref={closeRef}
                        type="button"
                        className={btn}
                        aria-label="Close"
                        onClick={onClose}>
                        x
                    </button>
                </div>
                <Carousel name={project.name} images={images} c={c} />
                <p className="mb-4">{project.summary}</p>
                <List>
                    {project.points.map((t, i) => (
                        <Item key={i}>{t}</Item>
                    ))}
                </List>
                <Facts rows={project.facts} />
                <div className="mt-2 flex flex-wrap gap-3">
                    {project.links.map(l => (
                        <a key={l.url + l.label} className={btn} href={l.url}>
                            {l.label} -&gt;
                        </a>
                    ))}
                </div>
            </div>
        </div>
    )
}
