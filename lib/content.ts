import "server-only"

import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { site } from "@/content/site"
import { lineKinds, parseFrontMatter, parseMd } from "./markdown"
import type { InternalPost, PostInfo, Project, Site, TerminalData } from "./types"

const POSTS_DIR = join(process.cwd(), "content", "posts")

function readPost(slug: string): InternalPost {
    const src = readFileSync(join(POSTS_DIR, `${slug}.md`), "utf8")
    const { meta, body, lines } = parseFrontMatter(src)
    const title = meta.title || slug
    const words = body.join(" ").split(/\s+/).filter(Boolean).length
    return {
        slug,
        title,
        date: meta.date || "",
        tags: (meta.tags || "")
            .split(",")
            .map(t => t.trim())
            .filter(Boolean),
        mins: Math.max(1, Math.round(words / 200)),
        lines,
        kinds: lineKinds(lines),
        blocks: parseMd(body),
        file: `${title}.md`,
        internal: true,
    }
}

let cache: PostInfo[] | undefined

export function getSite(): Site {
    return site
}

export function getProjects(): Project[] {
    return site.projects
}

export function getProject(id: string): Project | undefined {
    return site.projects.find(p => p.id === id)
}

/** Each slug must have a file in content/posts. */
export function getPosts(): PostInfo[] {
    if (cache) return cache
    const files = new Set(readdirSync(POSTS_DIR).filter(f => f.endsWith(".md")))
    cache = site.posts.map(ref => {
        if (!("slug" in ref)) return { ...ref, internal: false }
        if (!files.has(`${ref.slug}.md`)) throw new Error(`No post file for "${ref.slug}"`)
        return readPost(ref.slug)
    })
    return cache
}

export function getPost(slug: string): InternalPost | undefined {
    return getPosts().find((p): p is InternalPost => p.internal && p.slug === slug)
}

export function serializeForTerminal(): TerminalData {
    return { site, posts: getPosts() }
}
