import type { Token } from "@/lib/types"
import { link } from "./ui"

export function Inline({ tokens }: { tokens: Token[] }) {
    return tokens.map((k, i) =>
        k.href ? (
            <a key={i} className={link} href={k.href}>
                {k.t}
            </a>
        ) : k.b ? (
            <strong key={i}>{k.t}</strong>
        ) : k.c ? (
            <code key={i}>{k.t}</code>
        ) : (
            k.t
        )
    )
}
