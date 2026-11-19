import { getPosts } from "@/lib/content"
import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Blog"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    const posts = getPosts()
    return terminalCard({
        bar: "BLOG",
        title: "Blog",
        summary: posts.map(p => p.title).join(", "),
        path: "C:/skyclo/blog",
    })
}
