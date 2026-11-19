import type { PageId } from "@/components/terminal/rows"

const TOP = ["about", "projects", "blog", "resume", "contact"] as const

export function pathToPage(pathname: string, search: string): PageId {
    let parts: string[]
    try {
        parts = pathname.split("/").filter(Boolean).map(decodeURIComponent)
    } catch {
        return "e404"
    }
    if (!parts.length) return "home"
    const [a, b] = parts
    if (parts.length === 1 && (TOP as readonly string[]).includes(a)) {
        // The old ?p= links still open the project
        const q = a === "projects" ? new URLSearchParams(search).get("p") : null
        return q ? `p:${q}` : (a as PageId)
    }
    if (parts.length === 2 && a === "projects") return `p:${b}`
    if (parts.length === 2 && a === "blog") return `post:${b}`
    return "e404"
}

// Null for pages with no URL of their own (errors and help), the address bar stays put
export function pageToPath(id: PageId): string | null {
    if (id === "home") return "/"
    if ((TOP as readonly string[]).includes(id)) return `/${id}`
    if (id.startsWith("p:")) return `/projects/${encodeURIComponent(id.slice(2))}`
    if (id.startsWith("post:")) return `/blog/${encodeURIComponent(id.slice(5))}`
    return null
}
