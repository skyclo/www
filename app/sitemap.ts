import type { MetadataRoute } from "next"
import { getPosts, getProjects, SITE_URL } from "@/lib/content"

// /about is left out since its canonical is /
export default function sitemap(): MetadataRoute.Sitemap {
    const paths = [
        "/",
        "/projects",
        ...getProjects().map(p => `/projects/${p.id}`),
        "/blog",
        "/resume",
        "/contact",
    ]
    const posts = getPosts().flatMap(p =>
        p.internal ? [{ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.date || undefined }] : []
    )
    return [...paths.map(p => ({ url: SITE_URL + (p === "/" ? "" : p) })), ...posts]
}
