import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Contact"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
    return terminalCard({
        bar: "CONTACT",
        title: "Contact",
        path: "C:/skyclo/contact",
    })
}
