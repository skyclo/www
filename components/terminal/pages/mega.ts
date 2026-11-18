import type { InternalPost, LineKind } from "@/lib/types"
import { CGA, S, type Row, type Seg } from "../rows"

// mega, the read-only viewer blog posts open in

export type Mega = {
    lines: string[]
    // Cursor line and column
    cl: number
    cc: number
    // First line on screen
    top: number
    maxTop: number
    textRows: number
    // Line number gutter width
    gw: number
}

export function megaView(
    post: InternalPost,
    at: { cl: number; cc: number; top: number },
    textRows: number
): Mega {
    const lines = post.lines
    const n = lines.length
    const cl = Math.max(0, Math.min(n - 1, at.cl))
    const cc = Math.max(0, Math.min(lines[cl].length, at.cc))
    // One extra so the last line can scroll up off the bottom edge
    const maxTop = Math.max(0, n + 1 - textRows)
    const top = Math.max(0, Math.min(maxTop, at.top))
    return { lines, cl, cc, top, maxTop, textRows, gw: String(n).length }
}

const DIM = CGA.dgray

function lineSegs(ln: string, kind: LineKind): Seg[] {
    const W = CGA.gray
    const C = CGA.cyan
    const two = (m: RegExpMatchArray | null, a: string, b: string) =>
        m ? [S(m[1], a), S(m[2], b)] : [S(ln, b)]
    if (kind === "front") return ln === "---" ? [S(ln, DIM)] : two(ln.match(/^(\w+:)(.*)$/), C, W)
    if (kind === "fence") return [S(ln, DIM)]
    if (kind === "code") return [S(ln, CGA.lgreen)]
    if (kind === "h") return two(ln.match(/^(#+\s)(.*)$/), C, CGA.white)
    if (kind === "quote") return [S(ln, CGA.yellow)]
    if (kind === "list") return two(ln.match(/^([-*]\s)(.*)$/), C, W)
    return [S(ln, W)]
}

// Splits out the character under the cursor and makes it a blinking block
function withCursor(segs: Seg[], col: number, hov: boolean): Seg[] {
    const bg = hov ? CGA.lcyan : CGA.gray
    const out: Seg[] = []
    let pos = 0
    let done = false
    for (const g of segs) {
        if (done || col >= pos + g.t.length) {
            out.push(g)
            pos += g.t.length
            continue
        }
        const k = col - pos
        if (k > 0) out.push(S(g.t.slice(0, k), g.c))
        out.push({ ...S(g.t[k], CGA.black, bg), blink: g.c || CGA.gray })
        if (k + 1 < g.t.length) out.push(S(g.t.slice(k + 1), g.c))
        pos += g.t.length
        done = true
    }
    if (!done) out.push({ ...S(" ", CGA.black, bg), blink: CGA.gray })
    return out
}

// Header bar, then the visible lines with line numbers. hov is the mouse over the cursor
export function megaRows(post: InternalPost, m: Mega, cols: number, hov: boolean): Row[] {
    const head = " mega "
    const hdr = (head + " ".repeat(cols)).slice(0, Math.max(cols, 1)).split("")
    const place = (str: string, at: number) => {
        for (let q = 0; q < str.length && at + q < hdr.length; q++)
            if (at + q >= 0) hdr[at + q] = str[q]
    }
    // Long names get cut DOS style (~1) to fit between the side labels
    const side = cols >= 40 ? 10 : head.length
    const room = cols - 2 * side - 4
    let name = `/blog/${post.file}`
    if (name.length > room)
        name = room >= 14 ? name.slice(0, room - 5).replace(/\s+$/, "") + "~1.md" : ""
    if (name) place(name, Math.floor((cols - name.length) / 2))
    if (cols >= 40) place("Read-only ", cols - 10)

    const rows: Row[] = [{ segs: [S(hdr.join(""), CGA.black)], bg: CGA.gray }]
    for (let r = 0; r < m.textRows; r++) {
        const li = m.top + r
        if (li >= m.lines.length) {
            rows.push({ segs: [S("")] })
            continue
        }
        const text = lineSegs(m.lines[li], post.kinds[li])
        rows.push({
            segs: [
                S(String(li + 1).padStart(m.gw) + " ", DIM),
                ...(li === m.cl ? withCursor(text, m.cc, hov) : text),
            ],
        })
    }
    return rows
}
