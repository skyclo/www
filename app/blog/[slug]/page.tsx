import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { PostBody } from "@/components/plain/PostBody"
import { link } from "@/components/plain/ui"
import { getPost, getPosts, postSummary } from "@/lib/content"

export function generateStaticParams() {
    return getPosts().flatMap(p => (p.internal ? [{ slug: p.slug }] : []))
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
    const post = getPost((await params).slug)
    if (!post) return { title: "Blog" }
    return { title: post.title, description: postSummary(post) }
}

export default function PostPage({ params }: PageProps<"/blog/[slug]">) {
    return (
        <PlainPage current="blog">
            <p className="mb-4">
                <Link className={link} href="/blog">
                    &lt;- Blog
                </Link>
            </p>
            <Suspense>
                <Post params={params} />
            </Suspense>
        </PlainPage>
    )
}

async function Post({ params }: Pick<PageProps<"/blog/[slug]">, "params">) {
    const post = getPost((await params).slug)
    if (!post) notFound()
    const meta = [post.date, `${post.mins} min read`, post.tags.join(", ")].filter(Boolean)
    return (
        <article aria-labelledby="md-post-title">
            <Heading level={1} id="md-post-title">
                {post.title}
            </Heading>
            <p className="mb-4 text-md-dim">{meta.join(" · ")}</p>
            <PostBody blocks={post.blocks} />
        </article>
    )
}
