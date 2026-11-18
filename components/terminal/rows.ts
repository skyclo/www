import type { CSSProperties } from "react"

// Pages are made of rows, rows are made of coloured segments

// The 16 CGA colours as hex
export const CGA = {
    black: "#000000",
    blue: "#0000AA",
    green: "#00AA00",
    cyan: "#00AAAA",
    red: "#AA0000",
    magenta: "#AA00AA",
    brown: "#AA5500",
    gray: "#AAAAAA",
    dgray: "#555555",
    lblue: "#5555FF",
    lgreen: "#55FF55",
    lcyan: "#55FFFF",
    lred: "#FF5555",
    lmagenta: "#FF55FF",
    yellow: "#FFFF55",
    white: "#FFFFFF",
} as const

export type PageId =
    | "home"
    | "projects"
    | "blog"
    | "about"
    | "resume"
    | "contact"
    | "help"
    | "mhelp"
    | "e404"
    | "e500"
    | `p:${string}`
    | `post:${string}`

export type Action =
    | { go: PageId }
    | { href: string }
    | { back: true }
    | { plain: true }
    | { status: number }
    | { deny: true }

export type Seg = {
    t: string
    // Text colour
    c?: string
    // Background colour
    b?: string
    lang?: string
    // Glitch text, flicks through the alternates between pre and post
    gl?: string[]
    pre?: string
    post?: string
    // Let long text wrap instead of fixing it to its width
    free?: boolean
    // Extra inline styles (makes the segment an inline block)
    extra?: CSSProperties
    // Blink between this colour and the background
    blink?: string
}

export type Item = { t: string; bg: string; act: Action }

// Pixel run bitmap (the boot wordmark)
export type Bitmap = {
    w: number
    h: number
    // Height in text rows
    rows: number
    px: { x: number; y: number; w: number; c: string }[]
}

export type Row = {
    segs: Seg[]
    act?: Action
    items?: Item[]
    bg?: string
    center?: boolean
    // Drop shadowed title text (boot screen)
    shadow?: boolean
    bmp?: Bitmap
    // What a screen reader reads for this row
    label?: string
}

export type Page = {
    path: string
    title: string
    rows: Row[]
    // Blue screen style page with no prompt
    bsod?: boolean
}

// What page builders get besides the site data
export type Ctx = {
    cols: number
    // Seconds since the terminal opened
    up: number
    // Fake server load, 0 to 100
    load: number
    // Glitch alternates that stay the same until the page draws again
    gv: (key: string, n: number) => string[]
}

export const S = (t: string, c?: string, b?: string): Seg => ({ t, c, b })

export const blank: Row = { segs: [S("")] }

// Full width green header bar
export const bar = (t: string): Row => ({
    segs: [S(t + " ".repeat(240), CGA.black)],
    bg: CGA.lgreen,
})

// Row of buttons: [label, background, action]
export const btns = (...its: [string, string, Action][]): Row => ({
    segs: [],
    items: its.map(([t, bg, act]) => ({ t, bg, act })),
})

export const pad = (s: string, n: number) => (s + " ".repeat(n)).slice(0, n)

// Tree branch for the i-th of n children
export const tree = (i: number, n: number) => (i === n - 1 ? "└─ " : "├─ ")

export const urlName = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "") + ".url"

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789_-~"

// Returns n random characters for glitched file names
export function glitch(n: number): string {
    let o = ""
    for (let i = 0; i < n; i++) o += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
    return o
}

export function rowText(r: Row): string {
    const raw = r.items
        ? r.items.map(it => it.t.trim()).join(", ")
        : r.segs.map(g => (g.gl ? "" : g.t)).join("")
    return raw
        .replace(/[├└│─]/g, " ")
        .replace(/->|<-/g, "")
        .replace(/\s+/g, " ")
        .trim()
}
