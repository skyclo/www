import { getPost, getPosts, postSummary } from "@/lib/content"
import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Blog post"
export const size = OG_SIZE
export const contentType = "image/png"

export function generateStaticParams() {
    return getPosts().flatMap(p => (p.internal ? [{ slug: p.slug }] : []))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const post = getPost(slug)
    if (!post) return terminalCard({ bar: "BLOG", title: "Not found", path: "C:/skyclo/blog" })
    return terminalCard({
        bar: "BLOG",
        title: post.title,
        summary: postSummary(post),
        path: `C:/skyclo/blog/${post.file}`,
    })
}
