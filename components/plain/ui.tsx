import { Fragment } from "react"

/** Shared class lists and small building blocks for the plain view */

export const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md-focus"

export const link = `text-md-link underline underline-offset-[0.2em] hover:text-white ${focusRing}`

export const mute = "text-md-mute"

const btnBase = `inline-flex min-h-11 cursor-pointer items-center rounded-[3px] border px-[0.9rem] hover:border-md-link hover:text-white ${focusRing}`

export const btn = `${btnBase} border-[#444] text-md-fg`

export const btnDim = `${btnBase} border-md-line text-md-dim`

/** Label/value rows; stacks on small phones */
export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
    return (
        <dl className="mb-4 grid grid-cols-[max-content_1fr] gap-x-[2ch] gap-y-[0.2rem] max-xs:grid-cols-1 max-xs:gap-0">
            {rows.map(([k, v], i) => (
                <Fragment key={i}>
                    <dt className="text-md-dim">{k}</dt>
                    <dd className="max-xs:mb-2">{v}</dd>
                </Fragment>
            ))}
        </dl>
    )
}

export function List({ children }: { children: React.ReactNode }) {
    return <ul className="mb-4">{children}</ul>
}

/** A list item with a dimmed "-" marker */
export function Item({ children }: { children: React.ReactNode }) {
    return (
        <li className="relative my-[0.2rem] pl-[1.5ch] before:absolute before:left-0 before:text-md-mute before:content-['-']">
            {children}
        </li>
    )
}

export function Rule() {
    return <hr className="my-5 border-md-line" />
}
