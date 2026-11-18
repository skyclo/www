import type { TerminalData } from "@/lib/types"
import { bar, blank, btns, CGA, pad, S, type Page, type Row } from "../rows"

export function blog(data: TerminalData): Page {
    const rows: Row[] = [blank, bar("  DATE        TITLE")]
    data.posts.forEach(p =>
        rows.push({
            segs: [S("  " + pad(p.date, 12)), S(p.title + ".md", CGA.lcyan)],
            act: p.internal ? { go: `post:${p.slug}` } : { href: p.url },
            label: `${p.title}, ${p.date}`,
        })
    )
    rows.push(blank)
    rows.push(btns([" RSS feed ", CGA.cyan, { href: data.site.rss }]))
    return { path: "C:/skyclo/blog", title: "Blog", rows }
}
