/** Shared class lists and small building blocks for the plain view */

export const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md-focus"

export const link = `text-md-link underline underline-offset-[0.2em] hover:text-white ${focusRing}`

export const mute = "text-md-mute"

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
