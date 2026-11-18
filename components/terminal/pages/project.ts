import type { Project } from "@/lib/types"
import {
    bar,
    blank,
    btns,
    CGA,
    pad,
    S,
    tree,
    type Action,
    type Ctx,
    type Page,
    type Row,
} from "../rows"

export function project(p: Project, ctx: Ctx): Page {
    const C = CGA.cyan
    const B = CGA.white
    const rows: Row[] = [blank]
    const gap = ctx.cols < 72 ? "  " : " ".repeat(Math.max(2, 46 - p.name.length))
    rows.push(bar("  " + p.name.toUpperCase() + gap + p.status))
    rows.push(blank)
    rows.push({ segs: [S("  " + p.summary, B)] })
    rows.push(blank)
    p.points.forEach((pt, i) => rows.push({ segs: [S("  " + tree(i, p.points.length), C), S(pt)] }))
    rows.push(blank)
    // 8 wide like the design, wider when a name doesn't fit
    const kw = Math.max(8, ...p.facts.map(([k]) => k.length + 2))
    p.facts.forEach(([k, v]) =>
        rows.push({ segs: [S("  " + pad(k.toUpperCase(), kw), C), S(v, B)] })
    )
    rows.push(blank)
    if (p.links.length)
        rows.push(
            btns(
                ...p.links.map((l): [string, string, Action] => [
                    ` ${l.label} -> `,
                    C,
                    { href: l.url },
                ])
            )
        )
    return { path: `C:/skyclo/projects/${p.id}.proj`, title: `${p.name} project`, rows }
}
