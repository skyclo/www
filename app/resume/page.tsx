import type { Metadata } from "next"
import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { Facts, link } from "@/components/plain/ui"
import { getSite } from "@/lib/content"

export const metadata: Metadata = { title: "Resume" }

export default function ResumePage() {
    const { resume } = getSite()
    return (
        <PlainPage current="resume">
            <Heading level={1}>Resume</Heading>
            <Facts rows={resume.rows} />
            <p className="mb-4">
                <a className={link} href={resume.pdf}>
                    Download resume (PDF)
                </a>
            </p>
        </PlainPage>
    )
}
