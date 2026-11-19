import { getSite } from "@/lib/content"
import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "About Conor"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    const { name, about } = getSite()
    return terminalCard({
        bar: "ABOUT",
        title: name,
        summary: about.bio.join(" "),
        path: "C:/skyclo/about.app",
    })
}
