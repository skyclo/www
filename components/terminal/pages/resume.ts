import type { TerminalData } from "@/lib/types"
import { bar, blank, btns, CGA, pad, S, type Page, type Row } from "../rows"

export function resume(data: TerminalData): Page {
    const { resume } = data.site
    const rows: Row[] = [blank, bar("  RESUME.APP"), blank]
    resume.rows.forEach(([k, v]) =>
        rows.push({ segs: [S("  " + pad(k.toUpperCase(), 12), CGA.cyan), S(v, CGA.white)] })
    )
    rows.push(blank)
    rows.push(btns([" Download resume.pdf ", CGA.cyan, { href: resume.pdf }]))
    return { path: "C:/skyclo/resume.app", title: "Resume", rows }
}
