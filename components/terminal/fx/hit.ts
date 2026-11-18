import { warpOffset } from "./bulge"

export type Hit = {
    // Element under the pointer (a row button or link if there is one)
    el: Element | null
    col: number
    row: number
    // Top of the hit row relative to the text layer, if a rendered row was found
    rowTop: number | null
    cw: number
    ch: number
    // Pointer position inside the text layer
    px: number
    py: number
}

type Grid = { cols: number; textH: number }

// The screen is drawn bent but laid out flat, so un-warp the point before finding its cell
export function gridPoint(
    clientX: number,
    clientY: number,
    root: HTMLElement,
    txt: HTMLElement,
    grid: Grid
) {
    const rr = root.getBoundingClientRect()
    const sx = root.offsetWidth ? rr.width / root.offsetWidth : 1
    const mx = (clientX - rr.left) / sx
    const my = (clientY - rr.top) / sx
    const [ox, oy] = warpOffset(mx, my, root.offsetWidth, root.offsetHeight)
    let x = mx + ox
    let y = my + oy

    const tr = txt.getBoundingClientRect()
    const tx = (tr.left - rr.left) / sx
    const ty = (tr.top - rr.top) / sx
    const meas = txt.querySelector("[data-meas]")
    let cw = 10
    let ch = 24
    if (meas) {
        const m = meas.getBoundingClientRect()
        cw = m.width / sx / 10
        ch = m.height / sx
    }

    // Margins snap to the nearest cell
    const maxC = Math.max(1, grid.cols)
    const maxR = Math.max(1, Math.round(grid.textH / ch))
    const c0 = Math.floor((x - tx) / cw)
    const r0 = Math.floor((y - ty) / ch)
    const c1 = Math.max(0, Math.min(maxC - 1, c0))
    const r1 = Math.max(0, Math.min(maxR - 1, r0))
    if (c1 !== c0) x = tx + (c1 + 0.5) * cw
    if (r1 !== r0) y = Math.min(ty + (r1 + 0.5) * ch, ty + grid.textH - 1)
    return { rr, sx, tr, x, y, tx, ty, cw, ch, col: c1, row: r1 }
}

export function hitTest(
    clientX: number,
    clientY: number,
    root: HTMLElement,
    txt: HTMLElement,
    grid: Grid
): Hit | null {
    const { rr, sx, tr, x, y, tx, ty, cw, ch } = gridPoint(clientX, clientY, root, txt, grid)

    // The text layer ignores the pointer so turn it on just for the lookup
    const at = (px: number, py: number) =>
        document.elementFromPoint(rr.left + px * sx, rr.top + py * sx)
    const clickable = (e: Element | null) => !!e?.closest("button, a")
    let el: Element | null = null
    txt.style.pointerEvents = "auto"
    try {
        el = at(x, y)
        if (!clickable(el)) {
            for (const dx of [-0.5, 0.5]) {
                const e2 = at(x + dx * cw, y)
                if (clickable(e2)) {
                    el = e2
                    break
                }
            }
        }
    } finally {
        txt.style.pointerEvents = "none"
    }

    // Use the row boxes so hover and click always agree
    let row = Math.floor((y - ty) / ch)
    let rowTop: number | null = null
    const absY = rr.top + y * sx
    const rowEls = txt.querySelectorAll("[data-row]")
    for (let i = 0; i < rowEls.length; i++) {
        const b = rowEls[i].getBoundingClientRect()
        if (absY >= b.top && absY < b.bottom) {
            row = i
            rowTop = (b.top - tr.top) / sx
            break
        }
    }
    if (rowTop !== null && el) {
        const rEl = rowEls[row]
        if (!rEl.contains(el)) {
            txt.style.pointerEvents = "auto"
            try {
                const b = rEl.getBoundingClientRect()
                const e3 = document.elementFromPoint(
                    rr.left + x * sx,
                    Math.min(b.bottom - 1, Math.max(b.top + 1, absY))
                )
                el = e3 && rEl.contains(e3) ? e3 : rEl
            } finally {
                txt.style.pointerEvents = "none"
            }
        }
    }

    return { el, col: Math.floor((x - tx) / cw), row, rowTop, cw, ch, px: x - tx, py: y - ty }
}
