import Link from "next/link"
import { getSite } from "@/lib/content"
import { NAV } from "./PlainHeader"
import { Heading, PlainPage } from "./PlainPage"
import { Item, link, List } from "./ui"

export function About() {
    const { name, tagline, about } = getSite()
    return (
        <PlainPage current="about">
            <Heading level={1}>{name}</Heading>
            <p className="mb-4">{tagline}</p>
            <Heading level={2}>About</Heading>
            {about.bio.map((b, i) => (
                <p key={i} className="mb-4">
                    {b}
                </p>
            ))}
            <Heading level={2}>Elsewhere</Heading>
            <List>
                {NAV.filter(n => n.id !== "about").map(n => (
                    <Item key={n.id}>
                        <Link className={link} href={n.href}>
                            {n.label}
                        </Link>
                    </Item>
                ))}
            </List>
        </PlainPage>
    )
}
