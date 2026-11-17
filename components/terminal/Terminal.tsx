"use client"

import { useEffect, useRef } from "react"
import { useView } from "@/components/view/ViewShell"

/** terminal view with a bar at the top for switching views */
export function Terminal() {
    const { setMode } = useView()
    const backRef = useRef<HTMLAnchorElement>(null)

    useEffect(() => {
        backRef.current?.focus({ preventScroll: true })
    }, [])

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
            <div className="relative min-h-0 flex-1 overflow-hidden" />
        </div>
    )
}
