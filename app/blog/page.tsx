import type { Metadata } from "next"
import Link from "next/link"
import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { Item, link, List } from "@/components/plain/ui"
import { getPosts, getSite } from "@/lib/content"

export const metadata: Metadata = { title: "Blog" }

export default function BlogPage() {
    return (
        <PlainPage current="blog">
            <Heading level={1}>Blog</Heading>
            <List>
                {getPosts().map((p, i) => (
                    <Item key={p.internal ? p.slug : `ext-${i}`}>
                        <span className="text-md-dim">{p.date}</span>{" "}
                        {p.internal ? (
                            <Link className={link} href={`/blog/${p.slug}`}>
                                {p.title}
                            </Link>
                        ) : (
                            <a className={link} href={p.url}>
                                {p.title}
                            </a>
                        )}
                    </Item>
                ))}
            </List>
            <p className="mb-4">
                <a className={link} href={getSite().rss}>
                    RSS feed
                </a>
            </p>
        </PlainPage>
    )
}
