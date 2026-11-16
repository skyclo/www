import type { Project, Site } from "@/lib/types"

const project = (n: string): Project => ({
    id: `project-${n}`,
    name: `[Project ${n}]`,
    status: "[status]",
    summary: "[Summary]",
    points: ["[Talking point]", "[Talking point]"],
    facts: [
        ["Role", "[role]"],
        ["Technology", "[technology]"],
    ],
    links: [{ label: "Website", url: "#" }],
    images: [
        { src: "", alt: "[Screenshot]" },
        { src: "", alt: "[Screenshot]" },
    ],
})

export const site: Site = {
    name: "Conor",
    handle: "skyclo",
    tagline: "[{placeholder}]",
    version: "26.11",
    year: new Date().getFullYear(),
    about: {
        bio: ["[Hello, world!]"],
    },
    projects: [project("01"), project("02"), project("03")],
    posts: [
        { slug: "lorem-ipsum" },
        { date: "[date]", title: "[Post title]", url: "#" },
        { date: "[date]", title: "[Post title]", url: "#" },
        { date: "[date]", title: "[Post title]", url: "#" },
    ],
    rss: "/rss.xml",
    resume: {
        rows: [
            //["Now", "[role], [company]"],
            ["Prior", "[role] at [company], [years]"],
            ["Prior", "[role] at [company], [years]"],
            [
                "Education",
                "University of Central Florida, Bachelor of Science in Computer Science, 2021-2026",
            ],
            ["Education", "University of Central Florida, Minor in Business, 2024-2026"],
            ["Skills", "[skills]"],
        ],
        pdf: "#",
    },
    contact: [
        { label: "Email", value: "hello@skyclo.dev", url: "mailto:hello@skyclo.dev" },
        { label: "GitHub", value: "skyclo", url: "https://github.com/skyclo" },
        { label: "LinkedIn", value: "Conor Daly", url: "https://www.linkedin.com/in/conorbdaly/" },
        { label: "X", value: "skyclo_", url: "https://x.com/skyclo_" },
    ],
}
