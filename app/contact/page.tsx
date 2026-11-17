import type { Metadata } from "next"
import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { Facts, link } from "@/components/plain/ui"
import { getSite } from "@/lib/content"

export const metadata: Metadata = { title: "Contact" }

export default function ContactPage() {
    const { contact } = getSite()
    return (
        <PlainPage current="contact">
            <Heading level={1}>Contact</Heading>
            <Facts
                rows={contact.map(c => [
                    c.label,
                    <a key={c.url} className={link} href={c.url}>
                        {c.value}
                    </a>,
                ])}
            />
        </PlainPage>
    )
}
