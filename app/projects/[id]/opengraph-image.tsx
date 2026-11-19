import { getProject, getProjects } from "@/lib/content"
import { OG_SIZE, terminalCard } from "@/lib/og"

export const alt = "Project"
export const size = OG_SIZE
export const contentType = "image/png"

export function generateStaticParams() {
    return getProjects().map(p => ({ id: p.id }))
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const p = getProject(id)
    if (!p) return terminalCard({ bar: "PROJECTS", title: "Not found", path: "C:/skyclo/projects" })
    return terminalCard({
        bar: "PROJECT",
        barRight: p.status,
        title: p.name,
        summary: p.summary,
        path: `C:/skyclo/projects/${p.id}.proj`,
    })
}
