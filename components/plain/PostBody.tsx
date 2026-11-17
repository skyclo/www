import { inline } from "@/lib/markdown"
import type { Block } from "@/lib/types"
import { Inline } from "./Inline"
import { Heading } from "./PlainPage"
import { Item, List, mute } from "./ui"

/** Renders a post's parsed markdown blocks */
export function PostBody({ blocks }: { blocks: Block[] }) {
    return blocks.map((b, i) => {
        if ("h" in b)
            return b.level <= 2 ? (
                <Heading key={i} level={2}>
                    {b.h}
                </Heading>
            ) : (
                <Heading key={i} level={3} className="mt-6 mb-2">
                    {b.h}
                </Heading>
            )
        if ("list" in b)
            return (
                <List key={i}>
                    {b.list.map((t, k) => (
                        <Item key={k}>
                            <Inline tokens={inline(t)} />
                        </Item>
                    ))}
                </List>
            )
        if ("code" in b)
            return (
                <pre
                    key={i}
                    className="mb-4 overflow-x-auto rounded-[3px] border border-md-line bg-md-pre p-4 leading-normal">
                    <code className="text-md-code">{b.code.join("\n")}</code>
                </pre>
            )
        if ("quote" in b)
            return (
                <blockquote key={i} className="mb-4 text-md-quote">
                    <p>
                        <span className={mute} aria-hidden="true">
                            &gt;{" "}
                        </span>
                        <Inline tokens={inline(b.quote)} />
                    </p>
                </blockquote>
            )
        return (
            <p key={i} className="mb-4">
                <Inline tokens={inline(b.p)} />
            </p>
        )
    })
}
