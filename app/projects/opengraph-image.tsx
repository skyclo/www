import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Projects"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    return terminalCard({
        bar: "PROJECTS",
        title: "Projects",
        path: "C:/skyclo/projects",
    })
}
