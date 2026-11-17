import type { Metadata } from "next"
import Link from "next/link"
import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { link } from "@/components/plain/ui"

export const metadata: Metadata = { title: "Not found" }

export default function NotFound() {
    return (
        <PlainPage>
            <Heading level={1}>Not found</Heading>
            <p className="mb-4 text-md-dim">There&apos;s nothing at this address.</p>
            <p className="mb-4">
                <Link className={link} href="/">
                    Go home
                </Link>
            </p>
        </PlainPage>
    )
}
