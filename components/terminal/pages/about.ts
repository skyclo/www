import type { TerminalData } from "@/lib/types"
import { bar, blank, CGA, S, type Page, type Row } from "../rows"

export function about(data: TerminalData): Page {
    const { site } = data
    const C = CGA.cyan
    const B = CGA.white
    const rows: Row[] = [blank, bar("  ABOUT.APP"), blank]
    rows.push({ segs: [S("  NAME        ", C), S(site.name, B)] })
    rows.push({ segs: [S("  HANDLE      ", C), S(site.handle, B)] })
    rows.push({ segs: [S("  DOES        ", C), S(site.tagline, B)] })
    rows.push(blank)
    site.about.bio.forEach(line => rows.push({ segs: [S("  " + line, CGA.gray)] }))
    return { path: "C:/skyclo/about.app", title: "About", rows }
}
