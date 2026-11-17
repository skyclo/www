"use client"

import { useEffect, useRef, type KeyboardEvent } from "react"
import { btn, btnDim, mute } from "./ui"

/** shown on phones before opening the terminal */
export function DeskNotice({ onStay, onGo }: { onStay: () => void; onGo: () => void }) {
    const stayRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        stayRef.current?.focus()
    }, [])

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Escape") {
            e.preventDefault()
            onStay()
        } else if (e.key === "Tab") {
            // tab and shift+tab swap between the two buttons
            const buttons = [...e.currentTarget.querySelectorAll("button")]
            const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
            e.preventDefault()
            buttons[(i + 1) % buttons.length].focus()
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 font-plain leading-[1.7] text-md-fg">
            <div
                className="w-[min(26rem,100%)] rounded border border-[#333] bg-[#121212] px-5 pt-5 pb-6 max-sm:px-4 max-sm:pt-4 max-sm:pb-5"
                role="dialog"
                aria-modal="true"
                aria-labelledby="md-desk-title"
                aria-describedby="md-desk-text"
                onKeyDown={onKeyDown}>
                <h2 id="md-desk-title" className="mb-2 text-xl leading-[1.35] font-bold text-white">
                    <span className={mute} aria-hidden="true">
                        ##{" "}
                    </span>
                    Best on a desktop
                </h2>
                <p id="md-desk-text" className="mb-4">
                    The terminal view needs a keyboard and a wide screen. Open it on a desktop for
                    the full experience.
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                    <button ref={stayRef} type="button" className={btn} onClick={onStay}>
                        Stay in plain view
                    </button>
                    <button type="button" className={btnDim} onClick={onGo}>
                        Open anyway
                    </button>
                </div>
            </div>
        </div>
    )
}
