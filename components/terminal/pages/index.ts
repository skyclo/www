import type { InternalPost, TerminalData } from "@/lib/types"
import type { Ctx, Page, PageId } from "../rows"
import { about } from "./about"
import { blog } from "./blog"
import { contact } from "./contact"
import { e404 } from "./errors"
import { help } from "./help"
import { home } from "./home"
import { mhelp } from "./mhelp"
import { project } from "./project"
import { projects } from "./projects"
import { resume } from "./resume"

// post: and e500 come back without rows, useTerminal draws those since they need its state
export function buildPage(id: PageId, data: TerminalData, ctx: Ctx): Page {
    if (id === "home") return home(data, ctx)
    if (id === "projects") return projects(data, ctx)
    if (id === "blog") return blog(data)
    if (id === "about") return about(data)
    if (id === "resume") return resume(data)
    if (id === "contact") return contact(data, ctx)
    if (id === "help") return help(data)
    if (id === "mhelp") return mhelp()
    if (id === "e500") return { path: "", title: "Server error", rows: [], bsod: true }
    if (id.startsWith("p:")) {
        const p = data.site.projects.find(x => x.id === id.slice(2))
        if (p) return project(p, ctx)
    }
    if (id.startsWith("post:")) {
        const slug = id.slice(5)
        const post = data.posts.find((p): p is InternalPost => p.internal && p.slug === slug)
        if (post)
            return {
                path: `C:/skyclo/blog/${post.file}`,
                title: `Blog post: ${post.title}`,
                rows: [],
            }
    }
    return e404(ctx)
}
