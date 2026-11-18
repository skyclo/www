import type { TerminalData } from "@/lib/types"
import { bar, blank, CGA, S, type Page, type PageId, type Row } from "../rows"

// Stand-in pages until the real ones exist
export function buildPage(id: PageId, data: TerminalData): Page {
    const { site } = data
    const go = (to: PageId, label: string): Row => ({
        segs: [S("  "), S(label, CGA.white)],
        act: { go: to },
        label,
    })
    const rows: Row[] = [blank, { segs: [S("  " + site.name, CGA.white)] }, blank, bar("  NAME")]
    if (id === "home") {
        rows.push(go("projects", "/projects"))
        site.projects.forEach(p => rows.push(go(`p:${p.id}`, `  ${p.id}.proj`)))
        rows.push(go("blog", "/blog"), go("about", "/about.app"), go("resume", "/resume.app"))
        rows.push(go("contact", "/contact"))
        site.contact.forEach(c =>
            rows.push({
                segs: [S("    "), S(c.label, CGA.lcyan)],
                act: { href: c.url },
                label: c.label,
            })
        )
        for (let i = 1; i <= 30; i++) rows.push({ segs: [S(`  line ${i}`)] })
    } else {
        rows.push({ segs: [S(`  ${id}`, CGA.lcyan)] })
        rows.push({ segs: [S("  <- Back", CGA.white)], act: { back: true }, label: "Back" })
    }
    return { path: id === "home" ? "C:/skyclo" : `C:/skyclo/${id}`, title: id, rows }
}
