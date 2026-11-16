export type Link = { label: string; url: string }
export type Image = { src: string; alt: string }

export type Project = {
    id: string
    name: string
    status: string
    live?: boolean
    summary: string
    points: string[]
    facts: [string, string][]
    links: Link[]
    images: Image[]
}

/** A post written here (`slug` is a file in content/posts) or one published elsewhere. */
export type PostRef = { slug: string } | { date: string; title: string; url: string }

export type Site = {
    name: string
    handle: string
    tagline: string
    version: string
    year: number
    about: { bio: string[] }
    projects: Project[]
    posts: PostRef[]
    rss: string
    resume: { rows: [string, string][]; pdf: string }
    contact: { label: string; value: string; url: string }[]
}

export type Token = { t: string; b?: true; c?: true; href?: string }

export type Block =
    | { h: string; level: number }
    | { p: string }
    | { list: string[] }
    | { code: string[]; lang?: string }
    | { quote: string }

export type LineKind = "front" | "fence" | "code" | "h" | "quote" | "list" | "listc" | "text"

export type InternalPost = {
    slug: string
    title: string
    date: string
    tags: string[]
    mins: number
    lines: string[]
    kinds: LineKind[]
    blocks: Block[]
    file: string
    internal: true
}

export type ExternalPost = { title: string; date: string; url: string; internal: false }

export type PostInfo = InternalPost | ExternalPost

export type TerminalData = { site: Site; posts: PostInfo[] }
