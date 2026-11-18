import { bar, blank, CGA, S, type Page, type Row } from "../rows"

export function mhelp(): Page {
    const mh = (k: string, v: string): Row => ({
        segs: [
            S("  "),
            S(` ${k} `, CGA.black, CGA.cyan),
            S(" ".repeat(Math.max(1, 16 - k.length)) + v),
        ],
    })
    const rows: Row[] = [
        blank,
        bar("  MEGA HELP"),
        blank,
        { segs: [S("  mega is the read-only viewer for blog posts.", CGA.gray)] },
        blank,
        mh("Arrows", "move the cursor"),
        mh("Home  ^A", "start of line"),
        mh("End   ^E", "end of line"),
        mh("PgUp  ^Y", "previous page"),
        mh("PgDn  ^V", "next page"),
        mh("Wheel", "scroll"),
        mh("^B", "all posts"),
        mh("^G", "help"),
        mh("Esc   ^X", "exit"),
        blank,
        { segs: [S("  Press "), S("Esc", CGA.white), S(" to return to the post.")] },
    ]
    return { path: "C:/skyclo/help/mega", title: "Mega help", rows }
}
