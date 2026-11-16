import type { Metadata } from "next"
import { About } from "@/components/plain/About"

export const metadata: Metadata = {
    title: "About",
    alternates: { canonical: "/" },
}

export default function AboutPage() {
    return <About />
}
