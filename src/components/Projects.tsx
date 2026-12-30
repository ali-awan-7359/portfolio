import ProjectStage from "@/components/ProjectStage";
import { projects } from "@/data/projects";
import { show } from "@/data/show";

/** Every project, on one screen. Adding one to src/data/projects.tsx adds a frame to the film and nothing to the scroll. */
export default function Projects() {
  return (
    <ProjectStage
      projects={projects.map(({ slug, name, lead, links }) => ({ slug, name, links, line: show[slug]?.line ?? lead, scene: show[slug]?.scene }))}
    />
  );
}
