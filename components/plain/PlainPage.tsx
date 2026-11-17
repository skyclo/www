import { PlainFooter } from "./PlainFooter"
import { PlainHeader, type PageId } from "./PlainHeader"
import { mute } from "./ui"

/** The plain view's page frame */
export function PlainPage({ current, children }: { current?: PageId; children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-md-bg font-plain text-base leading-[1.7] text-md-fg in-data-[view=crt]:hidden max-sm:text-[0.9375rem] max-sm:leading-[1.6]">
            <a
                className="absolute -left-[9999px] focus:top-4 focus:left-4 focus:z-20 focus:bg-md-focus focus:px-[0.8rem] focus:py-2 focus:text-black"
                href="#md-main">
                Skip to content
            </a>
            <div className="mx-auto max-w-[44rem] px-5 pt-10 pb-16 max-sm:px-4 max-sm:pt-5 max-sm:pb-12">
                <PlainHeader current={current} />
                <main id="md-main">{children}</main>
                <PlainFooter />
            </div>
        </div>
    )
}

const HEADING = {
    1: "mb-[0.4rem] text-[1.6rem] focus:outline-none max-sm:text-[1.4rem]",
    2: "mt-8 mb-3 text-xl",
    3: "text-[1.05rem]",
}

/** A heading with its markdown marker */
export function Heading({
    level,
    id,
    className = "",
    children,
}: {
    level: 1 | 2 | 3
    id?: string
    className?: string
    children: React.ReactNode
}) {
    const Tag = `h${level}` as const
    return (
        <Tag
            id={id}
            tabIndex={level === 1 ? -1 : undefined}
            className={`leading-[1.35] font-bold text-white ${HEADING[level]} ${className}`}>
            <span className={mute} aria-hidden="true">
                {"#".repeat(level)}{" "}
            </span>
            {children}
        </Tag>
    )
}
