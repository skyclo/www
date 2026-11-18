import type { CSSProperties } from "react"
import { CGA, type Action, type Row, type Seg } from "./rows"
import type { Pointer, RowView } from "./useTerminal"

function luminance(hex: string): number {
    const n = parseInt((hex.length === 7 ? hex : CGA.gray).slice(1), 16)
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
}

// Phosphor glow tinted to the text colour, dark text doesn't get any
function glow(color: string): string {
    const lum = luminance(color)
    if (lum < 0.25) return "none"
    return `0 0 0.04em ${color}55, 0 0 ${(0.12 + lum * 0.18).toFixed(2)}em ${color}${lum > 0.6 ? "44" : "22"}, 0.03em 0 0 rgba(255,60,60,0.16), -0.03em 0 0 rgba(60,140,255,0.16)`
}

const SHADOW_TITLE =
    "0.16em 0.16em 0 #AA5500, 0.32em 0.32em 0 #552A00, 0 0 0.3em rgba(255,255,85,0.3)"

// Selected rows go cyan, button rows turn their backgrounds white instead
function segStyle(g: Seg, sel: boolean, fit: boolean, row: Row, reduced: boolean, phase: number) {
    const st: CSSProperties = {}
    let bg = g.b
    if (sel && fit && g.b) bg = CGA.white
    else if (sel && !fit && g.b === CGA.cyan) bg = undefined
    const dark = (sel && !fit) || (sel && fit && !!g.b)
    const color = dark ? CGA.black : (g.c ?? CGA.gray)
    if (dark) st.color = CGA.black
    else if (g.c) st.color = g.c
    if (bg) st.background = bg
    st.textShadow = row.shadow ? SHADOW_TITLE : glow(color)
    if (g.extra) Object.assign(st, { display: "inline-block" }, g.extra)
    if (g.blink && !reduced) {
        Object.assign(st, {
            "--cc": g.blink,
            "--cb": g.b,
            animation: `${phase % 2 ? "nblkA" : "nblkB"} 1.06s steps(1) infinite`,
        })
    }
    // Short or coloured runs sit in fixed cells so the warp can't jitter them
    const boxed =
        !g.free &&
        (g.gl || (g.t.length > 0 && (g.t.length <= 48 || g.b || /[^\x00-\x7F]/.test(g.t))))
    if (boxed && !row.shadow) {
        const w = g.gl ? (g.pre ?? "").length + g.gl[0].length + (g.post ?? "").length : g.t.length
        Object.assign(st, {
            display: "inline-block",
            verticalAlign: "top",
            height: "1.15em",
            overflow: "hidden",
            width: `${w}ch`,
            position: g.gl ? "relative" : undefined,
        })
    }
    return st
}

function Segs({
    row,
    sel,
    fit,
    reduced,
    phase,
}: {
    row: Row
    sel: boolean
    fit: boolean
    reduced: boolean
    phase: number
}) {
    return row.segs.map((g, i) => {
        const st = segStyle(g, sel, fit, row, reduced, phase)
        if (g.gl) {
            return (
                <span key={i} style={st}>
                    {g.gl.map((v, vi) => (
                        <span
                            key={vi}
                            className="gv"
                            style={{ animationDelay: `-${(vi * 0.06).toFixed(2)}s` }}>
                            {(g.pre ?? "") + v + (g.post ?? "")}
                        </span>
                    ))}
                </span>
            )
        }
        return (
            <span key={i} lang={g.lang ?? "en"} style={st}>
                {g.t}
            </span>
        )
    })
}

export function TermRow({
    view,
    sel,
    reduced,
    phase = 0,
    activate,
}: {
    view: RowView
    sel: number
    reduced: boolean
    // Blink phase so blinking text restarts in step
    phase?: number
    activate: (x: { act?: Action }) => void
}) {
    const { row, idx, itemIdx, selected, visible } = view
    const fit = !!row.act && row.segs.some(g => g.b)
    const style: CSSProperties = {
        whiteSpace: "pre",
        minHeight: "1.15em",
        overflow: row.shadow ? "visible" : "hidden",
        visibility: visible ? "visible" : "hidden",
        background: selected && !fit ? CGA.cyan : row.bg,
        textAlign: row.center ? "center" : undefined,
        width: fit ? "max-content" : undefined,
        maxWidth: fit ? "100%" : undefined,
    }
    const segs = <Segs row={row} sel={selected} fit={fit} reduced={reduced} phase={phase} />

    if (row.items) {
        return (
            <div data-row style={style}>
                <span>{"  "}</span>
                {row.items.map((it, j) => {
                    const st: CSSProperties = {
                        color: CGA.black,
                        textShadow: "none",
                        background: itemIdx[j] === sel ? CGA.white : it.bg,
                    }
                    const sep = j < row.items!.length - 1 ? "  " : ""
                    return (
                        <span key={j}>
                            {"href" in it.act ? (
                                <a
                                    tabIndex={-1}
                                    className="kb no-underline"
                                    data-ri={itemIdx[j]}
                                    href={it.act.href}
                                    style={st}
                                    onClick={() => activate(it)}>
                                    {it.t}
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    className="kb"
                                    data-ri={itemIdx[j]}
                                    style={st}
                                    onClick={() => activate(it)}>
                                    {it.t}
                                </button>
                            )}
                            <span>{sep}</span>
                        </span>
                    )
                })}
            </div>
        )
    }
    if (row.bmp) {
        const b = row.bmp
        return (
            <div
                data-row
                className="flex items-center justify-center"
                style={{ ...style, height: `${(b.rows * 1.15).toFixed(2)}em` }}>
                <svg
                    viewBox={`0 0 ${b.w} ${b.h}`}
                    shapeRendering="crispEdges"
                    role="img"
                    aria-label={row.label}
                    className="w-auto overflow-visible drop-shadow-[0_0_0.1em_rgba(255,255,255,0.35)]"
                    style={{ height: `${(b.rows * 1.15 - 0.3).toFixed(2)}em` }}>
                    {b.px.map((q, i) => (
                        <rect key={i} x={q.x} y={q.y} width={q.w} height="1.12" fill={q.c} />
                    ))}
                </svg>
            </div>
        )
    }
    if (row.act && "href" in row.act) {
        return (
            <a
                tabIndex={-1}
                className="rw"
                data-row
                data-ri={idx}
                href={row.act.href}
                style={style}
                onClick={() => activate(row)}>
                {segs}
            </a>
        )
    }
    if (row.act) {
        return (
            <button
                type="button"
                tabIndex={-1}
                className="rw"
                data-row
                data-ri={idx}
                style={style}
                onClick={() => activate(row)}>
                {segs}
            </button>
        )
    }
    return (
        <div data-row style={style}>
            {segs}
        </div>
    )
}

// 12x19 pixel arrow as rects: [y, x, width]
const ARROW: [number, number, number][] = [
    ...Array.from({ length: 11 }, (_, y) => [y, 0, y + 1] as [number, number, number]),
    [11, 0, 7],
    [12, 0, 3],
    [12, 4, 4],
    [13, 0, 2],
    [13, 4, 4],
    [14, 0, 1],
    [14, 5, 4],
    [15, 5, 4],
    [16, 6, 4],
    [17, 6, 4],
    [18, 7, 2],
]
const ARROW_MASK = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 19' shape-rendering='crispEdges'>${ARROW.map(
        ([y, x, w]) => `<rect x='${x}' y='${y}' width='${w}' height='1'/>`
    ).join("")}</svg>`
)}") 0 0 / 100% 100% no-repeat`

// Mouse pointer that snaps to the character grid and inverts whatever is under it
export function MousePointer({ p }: { p: Pointer }) {
    const u = (p.ch * 0.7) / 19
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 bg-cga-gray mix-blend-difference"
            style={{
                mask: ARROW_MASK,
                WebkitMask: ARROW_MASK,
                left: p.col * p.cw + p.cw / 2,
                top: (p.rowTop ?? p.row * p.ch) + p.ch / 2,
                width: 12 * u,
                height: 19 * u,
            }}
        />
    )
}
