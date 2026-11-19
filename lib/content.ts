import "server-only"

import { site } from "@/content/site"
import { inline, lineKinds, parseFrontMatter, parseMd } from "./markdown"
import type { Block, InternalPost, PostInfo, Project, Site, TerminalData } from "./types"

export const SITE_URL = "https://skyclo.dev"

// Every post's source by slug, bundled at build time
const SOURCES: Record<string, string> = Object.fromEntries(
    Object.entries(
        import.meta.glob<{ default: string }>("*.md", {
            base: "../content/posts",
            query: "?raw",
            eager: true,
        })
    ).map(([path, mod]) => [path.replace(/^\.\/|\.md$/g, ""), mod.default])
)

const WORDS_PER_MIN = 200
const segmenter = new Intl.Segmenter("en", { granularity: "word" })

/** Visible text of a block: link URLs and Markdown symbols are already gone */
function blockText(b: Block): string {
    const plain = (t: string) =>
        inline(t)
            .map(k => k.t)
            .join("")
    if ("h" in b) return b.h
    if ("p" in b) return plain(b.p)
    if ("quote" in b) return plain(b.quote)
    if ("list" in b) return b.list.map(plain).join(" ")
    return b.code.join(" ")
}

/** Words as a reader sees them; punctuation and code symbols don't count */
function countWords(blocks: Block[]): number {
    let n = 0
    for (const b of blocks) for (const s of segmenter.segment(blockText(b))) if (s.isWordLike) n++
    return n
}

function readPost(slug: string): InternalPost {
    const src = SOURCES[slug]
    const { meta, body, lines } = parseFrontMatter(src)
    const title = meta.title || slug
    const blocks = parseMd(body)
    return {
        slug,
        title,
        date: meta.date || "",
        tags: (meta.tags || "")
            .split(",")
            .map(t => t.trim())
            .filter(Boolean),
        mins: Math.max(1, Math.round(countWords(blocks) / WORDS_PER_MIN)),
        lines,
        kinds: lineKinds(lines),
        blocks,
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

// Dates compare as text since they're all YYYY-MM-DD. Anything else counts as undated
const sortDate = (p: PostInfo) => (/^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : "")

/** Newest first, undated last. Each slug must have a file in content/posts. */
export function getPosts(): PostInfo[] {
    if (cache) return cache
    const posts = site.posts.map((ref): PostInfo => {
        if (!("slug" in ref)) return { ...ref, internal: false }
        if (!(ref.slug in SOURCES)) throw new Error(`No post file for "${ref.slug}"`)
        return readPost(ref.slug)
    })
    // Posts from the same day stay in the order site.ts lists them
    cache = posts.sort((a, b) => {
        const x = sortDate(a)
        const y = sortDate(b)
        return x === y ? 0 : x < y ? 1 : -1
    })
    return cache
}

export function getPost(slug: string): InternalPost | undefined {
    return getPosts().find((p): p is InternalPost => p.internal && p.slug === slug)
}

/** First paragraph as plain text, cut to 160 characters */
export function postSummary(post: InternalPost): string {
    const first = post.blocks.find(b => "p" in b)
    const text =
        first && "p" in first
            ? inline(first.p)
                  .map(t => t.t)
                  .join("")
            : ""
    return text.length > 160 ? `${text.slice(0, 159).trimEnd()}…` : text
}

export function serializeForTerminal(): TerminalData {
    return { site, posts: getPosts() }
}
