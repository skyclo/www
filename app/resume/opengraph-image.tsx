import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Resume"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    return terminalCard({
        bar: "RESUME",
        title: "Resume",
        path: "C:/skyclo/resume.app",
    })
}
