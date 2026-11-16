import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { ProjectDialog } from "@/components/plain/ProjectDialog"
import { getProject, getProjects } from "@/lib/content"

export function generateStaticParams() {
    return getProjects().map(p => ({ id: p.id }))
}

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
    const project = getProject((await params).id)
    return { title: project?.name ?? "Projects" }
}

/** The grid (layout) shows at once; the dialog streams in once the id is known */
export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
    return (
        <Suspense>
            <Dialog params={params} />
        </Suspense>
    )
}

async function Dialog({ params }: Pick<PageProps<"/projects/[id]">, "params">) {
    const project = getProject((await params).id)
    if (!project) notFound()
    return <ProjectDialog key={project.id} project={project} />
}
