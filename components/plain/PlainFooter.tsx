import { getSite } from "@/lib/content"
import { Rule } from "./ui"

export function PlainFooter() {
    const { year, handle } = getSite()
    return (
        <footer>
            <Rule />
            <p className="mb-4 text-md-dim">
                © {year} {handle}
            </p>
        </footer>
    )
}
