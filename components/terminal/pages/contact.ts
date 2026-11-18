import type { TerminalData } from "@/lib/types"
import { bar, blank, CGA, pad, S, urlName, type Ctx, type Page, type Row } from "../rows"

export function contact(data: TerminalData, ctx: Ctx): Page {
    const narrow = ctx.cols < 72
    const rows: Row[] = [blank, bar(narrow ? "  NAME" : "  TYPE  NAME            TARGET")]
    data.site.contact.forEach(c => {
        const name = urlName(c.label)
        rows.push({
            segs: narrow
                ? [S("  "), S(name, CGA.lcyan)]
                : [S("  file  "), S(pad(name, 16), CGA.lcyan), S(c.value, CGA.gray)],
            act: { href: c.url },
            label: `${c.label}: ${c.value}`,
        })
    })
    return { path: "C:/skyclo/contact", title: "Contact", rows }
}
