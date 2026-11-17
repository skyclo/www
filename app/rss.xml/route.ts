import { getPosts, getSite, postSummary, SITE_URL } from "@/lib/content"
import type { InternalPost } from "@/lib/types"

const esc = (s: string) =>
    s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;")

const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString()

/** RSS 2.0 feed of the posts written here */
export function GET() {
    const { handle, tagline } = getSite()
    const posts = getPosts().filter((p): p is InternalPost => p.internal)
    const items = posts.map(p => {
        const url = `${SITE_URL}/blog/${p.slug}`
        return [
            "    <item>",
            `      <title>${esc(p.title)}</title>`,
            `      <link>${url}</link>`,
            `      <guid isPermaLink="true">${url}</guid>`,
            p.date ? `      <pubDate>${rfc822(p.date)}</pubDate>` : "",
            `      <description>${esc(postSummary(p))}</description>`,
            ...p.tags.map(t => `      <category>${esc(t)}</category>`),
            "    </item>",
        ]
            .filter(Boolean)
            .join("\n")
    })
    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        "  <channel>",
        `    <title>${esc(handle)}</title>`,
        `    <link>${SITE_URL}/blog</link>`,
        `    <description>${esc(tagline)}</description>`,
        "    <language>en</language>",
        `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />`,
        ...items,
        "  </channel>",
        "</rss>",
        "",
    ].join("\n")
    return new Response(xml, {
        headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    })
}
