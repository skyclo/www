import type { Project, TerminalData } from "@/lib/types"
import { bar, blank, CGA, pad, S, type Ctx, type Page, type Row } from "../rows"

const fact = (p: Project, k: string) => p.facts.find(f => f[0] === k)?.[1] ?? ""

export function projects(data: TerminalData, ctx: Ctx): Page {
    const narrow = ctx.cols < 72
    const rows: Row[] = [blank]
    rows.push(
        bar(
            narrow
                ? "  NAME            STATUS"
                : "  ID  NAME            STATUS        ROLE           STACK"
        )
    )
    data.site.projects.forEach((p, i) => {
        const name = S(pad(p.id + ".proj", 16), CGA.lcyan)
        const status = S(narrow ? p.status : pad(p.status, 14), p.live ? CGA.lgreen : CGA.gray)
        // Placeholder projects say Technology where the design says Stack
        const stack = fact(p, "Stack") || fact(p, "Technology")
        rows.push({
            segs: narrow
                ? [S("  "), name, status]
                : [
                      S(
                          String(i + 1)
                              .padStart(2, "0")
                              .padStart(4)
                      ),
                      S("  "),
                      name,
                      status,
                      S(pad(fact(p, "Role"), 15)),
                      S(stack),
                  ],
            act: { go: `p:${p.id}` },
            label: `${p.name}, ${p.status}`,
        })
    })
    rows.push(blank)
    rows.push({ segs: [S("  Type "), S("project <name>", CGA.white), S(" to open one.")] })
    return { path: "C:/skyclo/projects", title: "Projects", rows }
}
