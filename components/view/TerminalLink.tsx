"use client"

import { useView } from "./ViewShell"

export function TerminalLink({ className }: { className: string }) {
    const { requestCrt } = useView()
    return (
        <a
            className={className}
            href="#terminal"
            onClick={e => {
                e.preventDefault()
                requestCrt()
            }}>
            Terminal view
        </a>
    )
}
