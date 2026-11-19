import type { TerminalData } from "@/lib/types"
import type { PageId } from "./rows"

export type Command =
    | { nav: PageId }
    | { mode: "plain" }
    | { back: true }
    | { clear: true }
    | { logoff: true }
    | { reboot: true }
    | { status: number }
    | { error: string }

const TOP: Record<string, PageId> = {
    about: "about",
    "cat about.txt": "about",
    "about.app": "about",
    "open about.app": "about",
    whoami: "about",
    "resume.app": "resume",
    "open resume.app": "resume",
    help: "help",
    "?": "help",
    home: "home",
    "~": "home",
    ls: "home",
    dir: "home",
    projects: "projects",
    work: "projects",
    blog: "blog",
    log: "blog",
    resume: "resume",
    contact: "contact",
}

// What a line typed at the prompt does. Null for an empty line
export function parseCommand(raw: string, data: TerminalData): Command | null {
    const c = raw.trim().toLowerCase().replace(/\s+/g, " ")
    if (!c) return null
    const parts = c.split(" ")

    if (
        parts[0] === "project" ||
        parts[0] === "projects" ||
        (parts[0] === "cd" && parts[1] === "projects")
    ) {
        const name = parts.slice(parts[0] === "cd" ? 2 : 1).join(" ")
        if (!name) return { nav: "projects" }
        const p = data.site.projects.find(
            x => x.id.toLowerCase() === name || x.name.toLowerCase() === name
        )
        if (p) return { nav: `p:${p.id}` }
        return { error: `No project named ${name}. Type project for the list.` }
    }
    if ((parts[0] === "blog" || parts[0] === "post") && parts[1]) {
        const q = parts
            .slice(1)
            .join(" ")
            .replace(/^\/?blog\//, "")
            .replace(/\.md$/, "")
        const p = data.posts.find(x => x.internal && (x.date === q || x.slug.toLowerCase() === q))
        if (p?.internal) return { nav: `post:${p.slug}` }
        return { error: `No post dated ${q}. Type blog for the list.` }
    }
    if (["plain", "plain view", "view plain", "accessible"].includes(c)) return { mode: "plain" }
    if (TOP[c]) return { nav: TOP[c] }
    if (["previous", "prev", "back", "cd .."].includes(c)) return { back: true }
    if (c === "clear" || c === "cls") return { clear: true }
    if (["quit", "exit", "logoff", "logout", "log off"].includes(c)) return { logoff: true }
    if (c === "reboot") return { reboot: true }
    if (c === "corrupt" || c === "open corrupt") return { nav: "e404" }
    if (c === "crash" || c === "status" || c === "status.cgi") return { status: 500 }
    return { error: `Unknown command: ${c}. Press 1 for help.` }
}
