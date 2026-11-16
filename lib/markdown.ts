import type { Block, LineKind, Token } from "./types"

const FENCE = /^```/
const HEADING = /^(#{1,6})\s+(.*)$/
const QUOTE = /^>/
const ITEM = /^[-*]\s/
const INDENTED = /^\s+\S/

/** Splits `---` front matter (`key: value` lines) from the body. */
export function parseFrontMatter(src: string) {
    const lines = src.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n")
    const meta: Record<string, string> = {}
    let i = 0
    if (lines[0] === "---") {
        i = 1
        while (i < lines.length && lines[i] !== "---") {
            const m = lines[i].match(/^(\w+):\s*(.*)$/)
            if (m) meta[m[1]] = m[2]
            i++
        }
        i++
    }
    return { meta, body: lines.slice(i), lines }
}

/** Classifies each source line, for syntax coloring in the raw-source view. */
export function lineKinds(lines: string[]): LineKind[] {
    const kinds: LineKind[] = []
    let inFront = lines[0] === "---"
    let fence = false
    lines.forEach((ln, k) => {
        if (inFront) {
            kinds.push("front")
            if (k > 0 && ln === "---") inFront = false
            return
        }
        if (FENCE.test(ln)) {
            kinds.push("fence")
            fence = !fence
            return
        }
        if (fence) return void kinds.push("code")
        const prev = kinds[kinds.length - 1]
        if (/^#{1,6}\s/.test(ln)) kinds.push("h")
        else if (QUOTE.test(ln)) kinds.push("quote")
        else if (ITEM.test(ln)) kinds.push("list")
        else if (INDENTED.test(ln) && (prev === "list" || prev === "listc")) kinds.push("listc")
        else kinds.push("text")
    })
    return kinds
}

const isSpecial = (ln: string) =>
    FENCE.test(ln) || /^#{1,6}\s/.test(ln) || QUOTE.test(ln) || ITEM.test(ln)

export function parseMd(L: string[]): Block[] {
    const out: Block[] = []
    let i = 0
    while (i < L.length) {
        const ln = L[i]
        if (!ln.trim()) {
            i++
            continue
        }
        if (FENCE.test(ln)) {
            const lang = ln.slice(3).trim()
            const code: string[] = []
            i++
            while (i < L.length && !FENCE.test(L[i])) code.push(L[i++])
            i++
            out.push(lang ? { code, lang } : { code })
            continue
        }
        const h = ln.match(HEADING)
        if (h) {
            out.push({ h: h[2], level: h[1].length })
            i++
            continue
        }
        if (QUOTE.test(ln)) {
            const q: string[] = []
            while (i < L.length && QUOTE.test(L[i])) q.push(L[i++].replace(/^>\s?/, ""))
            out.push({ quote: q.join(" ") })
            continue
        }
        if (ITEM.test(ln)) {
            const items: string[] = []
            while (i < L.length && (ITEM.test(L[i]) || (INDENTED.test(L[i]) && items.length))) {
                if (ITEM.test(L[i])) items.push(L[i].replace(/^[-*]\s+/, ""))
                else items[items.length - 1] += " " + L[i].trim()
                i++
            }
            out.push({ list: items })
            continue
        }
        const para: string[] = []
        while (i < L.length && L[i].trim() && !isSpecial(L[i])) para.push(L[i++].trim())
        out.push({ p: para.join(" ") })
    }
    return out
}

/** Splits a line into text, **bold**, `code` and [link](url) tokens. */
export function inline(text: string): Token[] {
    const toks: Token[] = []
    const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
        if (m.index > last) toks.push({ t: text.slice(last, m.index) })
        const x = m[0]
        if (x[0] === "*") toks.push({ t: x.slice(2, -2), b: true })
        else if (x[0] === "`") toks.push({ t: x.slice(1, -1), c: true })
        else {
            const [, label, href] = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/)!
            toks.push({ t: label, href })
        }
        last = m.index + x.length
    }
    if (last < text.length) toks.push({ t: text.slice(last) })
    return toks
}
