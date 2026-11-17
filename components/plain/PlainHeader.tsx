import Link from "next/link"
import { TerminalLink } from "@/components/view/TerminalLink"
import { getSite } from "@/lib/content"
import { focusRing, link, mute, Rule } from "./ui"

export type PageId = "about" | "projects" | "blog" | "resume" | "contact"

export const NAV: { id: PageId; label: string; href: string }[] = [
    { id: "about", label: "About", href: "/" },
    { id: "projects", label: "Projects", href: "/projects" },
    { id: "blog", label: "Blog", href: "/blog" },
    { id: "resume", label: "Resume", href: "/resume" },
    { id: "contact", label: "Contact", href: "/contact" },
]

const navLink = `inline-flex min-h-11 items-center text-md-fg hover:text-white aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:underline-offset-[0.3em] max-sm:whitespace-nowrap ${focusRing}`

/** Hidden on phones so the nav fits on one line */
const bracket = `${mute} max-sm:hidden`

export function PlainHeader({ current }: { current?: PageId }) {
    const { handle } = getSite()
    return (
        <header>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <p>
                    <span className={mute} aria-hidden="true">
                        @
                    </span>
                    {handle}
                </p>
                <TerminalLink className={link} />
            </div>
            <nav aria-label="Pages">
                <div className="flex flex-wrap items-center gap-x-[1.25ch] max-sm:flex-nowrap max-sm:justify-between max-sm:gap-x-[0.5ch] max-sm:text-sm max-2xs:flex-wrap max-2xs:justify-start max-2xs:gap-x-[1.25ch]">
                    {NAV.map(n => (
                        <Link
                            key={n.id}
                            href={n.href}
                            className={navLink}
                            aria-current={n.id === current ? "page" : undefined}>
                            <span className={bracket} aria-hidden="true">
                                [
                            </span>
                            {n.label}
                            <span className={bracket} aria-hidden="true">
                                ]
                            </span>
                        </Link>
                    ))}
                </div>
            </nav>
            <Rule />
        </header>
    )
}
