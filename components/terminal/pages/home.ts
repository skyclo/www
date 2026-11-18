import type { TerminalData } from "@/lib/types"
import {
    bar,
    blank,
    CGA,
    pad,
    S,
    tree,
    urlName,
    type Action,
    type Ctx,
    type Page,
    type Row,
    type Seg,
} from "../rows"

const W = CGA.gray
const B = CGA.white
const C = CGA.cyan
const CC = CGA.lcyan

export function home(data: TerminalData, ctx: Ctx): Page {
    const { site, posts } = data
    const narrow = ctx.cols < 72
    const rows: Row[] = [blank]

    const two = (n: number) => String(n).padStart(2, "0")
    const up = ctx.up
    const upt = `${two(Math.floor(up / 3600))}:${two(Math.floor(up / 60) % 60)}:${two(up % 60)}`
    // 24 cell meter, green up to 14 then red
    const pct = Math.round(ctx.load)
    const n = Math.round((pct / 100) * 24)
    const loadSegs = [
        S("Server Load ", C),
        S("[", B),
        S("|".repeat(Math.min(n, 14)), CGA.lgreen),
        S("|".repeat(Math.max(0, n - 14)), CGA.lred),
        S(" ".repeat(24 - n)),
        S(String(pct).padStart(3, " ") + "%]", B),
    ]
    const taskSegs = [
        S("Tasks: ", C),
        S(String(site.projects.length), B),
        S(site.projects.length === 1 ? " project, " : " projects, ", C),
        S(String(posts.length), B),
        S(posts.length === 1 ? " post" : " posts", C),
    ]
    const upSegs = [S("Uptime: ", C), S(upt, B)]
    if (ctx.cols >= 92) {
        rows.push({ segs: [S("  "), S(pad(site.name, 50), B), ...taskSegs] })
        rows.push({ segs: [S("  "), S(pad(site.tagline + ".", 50), W), ...upSegs] })
        rows.push({ segs: [S(" ".repeat(52)), ...loadSegs] })
    } else {
        rows.push({ segs: [S("  " + site.name, B)] })
        rows.push({ segs: [S("  " + site.tagline + ".", W)] })
        rows.push(blank)
        rows.push({ segs: [S("  "), ...taskSegs] })
        rows.push({ segs: [S("  "), ...upSegs] })
        rows.push({ segs: [S("  "), ...loadSegs] })
    }
    rows.push(blank)
    rows.push(bar(narrow ? "  NAME" : "  ID  TYPE  STATUS        NAME"))

    const item = (
        id: string,
        type: string,
        status: string,
        sc: string,
        tr: string,
        name: Seg[],
        act: Action,
        label: string
    ): Row => ({
        segs: narrow
            ? [S("  " + tr, C), ...name, ...(status !== "-" ? [S("  " + status, sc)] : [])]
            : [
                  S(id.padStart(4)),
                  S("  " + pad(type, 6)),
                  S(pad(status, 14), sc),
                  S(tr, C),
                  ...name,
              ],
        act,
        label,
    })

    rows.push(
        item("1", "dir", "-", W, "", [S("/projects", B)], { go: "projects" }, "Projects folder")
    )
    site.projects.forEach((p, i) =>
        rows.push(
            item(
                `1${i + 1}`,
                "file",
                p.status,
                p.live ? CGA.lgreen : W,
                tree(i, site.projects.length),
                [S(p.id + ".proj", CC)],
                { go: `p:${p.id}` },
                `${p.name}, ${p.status}`
            )
        )
    )
    rows.push(item("2", "dir", "-", W, "", [S("/blog", B)], { go: "blog" }, "Blog folder"))
    posts.forEach((p, i) =>
        rows.push(
            item(
                `2${i + 1}`,
                "file",
                p.date,
                W,
                tree(i, posts.length),
                [S(p.title + ".md", CC)],
                p.internal ? { go: `post:${p.slug}` } : { href: p.url },
                `Post: ${p.title}`
            )
        )
    )
    rows.push(item("3", "file", "-", W, "", [S("/about.app", B)], { go: "about" }, "About"))
    rows.push(item("4", "file", "-", W, "", [S("/resume.app", B)], { go: "resume" }, "Resume"))
    rows.push(item("5", "dir", "-", W, "", [S("/contact", B)], { go: "contact" }, "Contact folder"))
    site.contact.forEach((c, i) =>
        rows.push(
            item(
                `5${i + 1}`,
                "file",
                "-",
                W,
                tree(i, site.contact.length),
                [S(urlName(c.label), CC)],
                { href: c.url },
                `${c.label}: ${c.value}`
            )
        )
    )
    const M = CGA.lmagenta
    rows.push(
        item(
            "6",
            "file",
            "??",
            M,
            "",
            [{ t: "", gl: ctx.gv("home-dat", 11), c: M, pre: "/", post: ".dat" }],
            { go: "e404" },
            "A corrupted file"
        )
    )
    return { path: "C:/skyclo", title: "Home", rows }
}
