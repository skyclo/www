import type { TerminalData } from "@/lib/types"
import { bar, blank, CGA, pad, S, type Page, type Row } from "../rows"

export function help(data: TerminalData): Page {
    const h = (k: string, v: string): Row => ({
        segs: [
            S("  "),
            S(` ${k} `, CGA.black, CGA.cyan),
            S(" ".repeat(Math.max(1, 12 - k.length)) + v),
        ],
    })
    const cm = (k: string, v: string): Row => ({ segs: [S("  " + pad(k, 18), CGA.lcyan), S(v)] })
    const firstProject = data.site.projects[0]?.id ?? "name"
    const firstDate = data.posts.find(p => p.internal)?.date || "yyyy-mm-dd"
    const rows: Row[] = [
        blank,
        bar("  HELP"),
        blank,
        h("Up/Down", "move the selection"),
        h("Enter", "open the selected line"),
        h("Esc", "previous page"),
        h("1-6", "jump to a section (empty prompt)"),
        h("0", "log off (empty prompt)"),
        blank,
        { segs: [S("  COMMANDS", CGA.white)] },
        cm("home", "start screen"),
        cm("project", "list projects"),
        cm("project <name>", `open one, e.g. project ${firstProject}`),
        cm("blog", "posts"),
        cm("blog <date>", `open a post, e.g. blog ${firstDate}`),
        cm("about", "about me"),
        cm("resume", "resume"),
        cm("contact", "links"),
        cm("plain", "switch to the plain view"),
        cm("previous", "go back"),
        cm("clear", "redraw the screen"),
        cm("reboot", "replay the boot sequence"),
        cm("crash", "trigger a fatal error"),
    ]
    return { path: "C:/skyclo/help", title: "Help", rows }
}
