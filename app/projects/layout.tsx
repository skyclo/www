import { Heading, PlainPage } from "@/components/plain/PlainPage"
import { ProjectCard } from "@/components/plain/ProjectCard"
import { getProjects } from "@/lib/content"

/** The grid stays mounted while a project's dialog opens and closes over it */
export default function ProjectsLayout({ children }: LayoutProps<"/projects">) {
    return (
        <PlainPage current="projects">
            <Heading level={1}>Projects</Heading>
            <p className="mb-4 text-md-dim">Select a project for details.</p>
            <ul className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-4 max-sm:grid-cols-1 max-sm:gap-3">
                {getProjects().map(p => (
                    <li key={p.id}>
                        <ProjectCard project={p} />
                    </li>
                ))}
            </ul>
            {children}
        </PlainPage>
    )
}
