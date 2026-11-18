import type { InternalPost, TerminalData } from "@/lib/types"
import { blank, CGA, S, type Ctx, type Page, type PageId } from "../rows"
import { about } from "./about"
import { blog } from "./blog"
import { contact } from "./contact"
import { home } from "./home"
import { mhelp } from "./mhelp"
import { project } from "./project"
import { projects } from "./projects"
import { resume } from "./resume"

// Stand-in for the pages that come later (errors and help)
function stub(id: PageId, path: string): Page {
    return {
        path,
        title: id,
        rows: [
            blank,
            { segs: [S(`  ${id}`, CGA.lcyan)] },
            { segs: [S("  <- Back", CGA.white)], act: { back: true }, label: "Back" },
        ],
    }
}

export function buildPage(id: PageId, data: TerminalData, ctx: Ctx): Page {
    if (id === "home") return home(data, ctx)
    if (id === "projects") return projects(data, ctx)
    if (id === "blog") return blog(data)
    if (id === "about") return about(data)
    if (id === "resume") return resume(data)
    if (id === "contact") return contact(data, ctx)
    if (id === "mhelp") return mhelp()
    if (id.startsWith("p:")) {
        const p = data.site.projects.find(x => x.id === id.slice(2))
        return p ? project(p, ctx) : buildPage("e404", data, ctx)
    }
    if (id.startsWith("post:")) {
        const slug = id.slice(5)
        const post = data.posts.find((p): p is InternalPost => p.internal && p.slug === slug)
        // useTerminal draws the rows with mega
        return post
            ? { path: `C:/skyclo/blog/${post.file}`, title: `Blog post: ${post.title}`, rows: [] }
            : buildPage("e404", data, ctx)
    }
    return stub(id, id === "e404" ? `C:/skyclo/${ctx.gv("path", 6)[0]}` : "C:/skyclo")
}
