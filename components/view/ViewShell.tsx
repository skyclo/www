"use client"

import dynamic from "next/dynamic"
import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
} from "react"
import { DeskNotice } from "@/components/plain/DeskNotice"
import type { TerminalData } from "@/lib/types"
import { isMobile, VIEW_KEY, type ViewMode } from "@/lib/view-mode"

const Terminal = dynamic(() => import("@/components/terminal/Terminal").then(m => m.Terminal), {
    ssr: false,
})

// pre-paint script sets <html data-view> while CCS hides it from plain view.
const EVENT = "skyclo-view"
const subscribe = (cb: () => void) => {
    window.addEventListener(EVENT, cb)
    return () => window.removeEventListener(EVENT, cb)
}
const readMode = (): ViewMode => (document.documentElement.dataset.view === "crt" ? "crt" : "plain")

type View = {
    mode: ViewMode
    // Switch views and remember the choice
    setMode: (m: ViewMode) => void
    // Open the terminal, or on a phone ask first
    requestCrt: () => void
}

const ViewContext = createContext<View | null>(null)

export function useView(): View {
    const v = useContext(ViewContext)
    if (!v) throw new Error("useView must be used inside <ViewShell>")
    return v
}

export function ViewShell({ data, children }: { data: TerminalData; children: React.ReactNode }) {
    const mode = useSyncExternalStore(subscribe, readMode, () => "plain" as const)
    const [notice, setNotice] = useState(false)
    const returnTo = useRef<HTMLElement | null>(null)

    const setMode = useCallback((m: ViewMode) => {
        try {
            localStorage.setItem(VIEW_KEY, m)
        } catch {}
        document.documentElement.dataset.view = m
        window.dispatchEvent(new Event(EVENT))
        if (m === "plain") {
            // land on the page heading as if the page had just loaded
            requestAnimationFrame(() => {
                window.scrollTo(0, 0)
                document.querySelector<HTMLElement>("#md-main h1")?.focus({ preventScroll: true })
            })
        }
    }, [])

    const requestCrt = useCallback(() => {
        if (!isMobile()) return setMode("crt")
        returnTo.current = document.activeElement as HTMLElement | null
        setNotice(true)
    }, [setMode])

    const value = useMemo(() => ({ mode, setMode, requestCrt }), [mode, setMode, requestCrt])

    return (
        <ViewContext value={value}>
            {children}
            {mode === "crt" && <Terminal data={data} />}
            {notice && (
                <DeskNotice
                    onStay={() => {
                        setNotice(false)
                        returnTo.current?.focus()
                    }}
                    onGo={() => {
                        setNotice(false)
                        setMode("crt")
                    }}
                />
            )}
        </ViewContext>
    )
}
