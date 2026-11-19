import { getSite } from "@/lib/content"
import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Conor's home page"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    const { name, handle } = getSite()
    return terminalCard({
        bar: handle.toUpperCase(),
        title: name,
        path: `C:/${handle}`,
    })
}
