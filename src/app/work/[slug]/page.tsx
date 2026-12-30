import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import EyeDemo from "@/components/EyeDemo";
import GazeDemo from "@/components/GazeDemo";
import GazeInvite from "@/components/GazeInvite";
import JsonLd from "@/components/JsonLd";
import OpeningDemo from "@/components/OpeningDemo";
import PageTransition from "@/components/PageTransition";
import PuzzleDemo from "@/components/PuzzleDemo";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import StepsScreens from "@/components/StepsScreens";
import Teaser from "@/components/Teaser";
import Trek from "@/components/Trek";
import { projects } from "@/data/projects";
import { breadcrumbs, pageMetadata, person, site } from "@/lib/site";

const demos: Record<string, ReactNode> = {
  gaze: <GazeDemo />,
  steps: (
    <>
      <Trek />
      <p className="map-credit">
        Pictures: <a href="https://cloudless.eox.at">Sentinel-2 cloudless</a> by EOX IT Services GmbH (contains modified
        Copernicus Sentinel data 2016 &amp; 2017), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, relit.
        Heights: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>. Path: &copy;{" "}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.
      </p>
    </>
  ),
  "chess-openings": (
    <>
      <OpeningDemo />
      <p className="map-credit">
        Pieces by Colin M.L. Burnett, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.
      </p>
    </>
  ),
  "dyslexia-eye-tracking": <EyeDemo />,
  "4-pawn-puzzle": <PuzzleDemo />,
};

// Every case study is prebuilt, so there is no loading state to stream.
export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return pageMetadata({
    path: `/work/${slug}`,
    title: project.title,
    description: project.description,
    image: { url: `/og/${slug}.jpg`, alt: `${project.name}, by ${site.name}` },
  });
}

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const path = `/work/${slug}`;

  return (
    <PageTransition>
      <JsonLd
        graph={[
          {
            "@type": "SoftwareSourceCode",
            "@id": `${site.url}${path}#project`,
            name: project.name,
            description: project.description,
            url: site.url + path,
            image: `${site.url}/og/${slug}.jpg`,
            codeRepository: project.repo,
            keywords: project.tech.join(", "),
            author: { "@id": person["@id"] },
            creator: { "@id": person["@id"] },
          },
          person,
          breadcrumbs(project.name, path),
        ]}
      />
      <SiteHeader />
      <main>
        <section className="case-top black wrap" data-gaze="Introduction">
          <h1>{project.name}</h1>
          <p className="lead">{project.lead}</p>
          <dl className="facts">
            {project.facts.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <p className="links">
            {project.links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </p>
        </section>
        <div className="white">
          {slug === "karakoram-trails" ? (
            <Teaser text={project.tryIt} href={project.links[0][1]} />
          ) : (
            <section className="case-demo wrap" aria-label="Try it" data-gaze="Demo">
              <p>{project.tryIt}</p>
              <div>{demos[slug]}</div>
            </section>
          )}
          {slug === "gaze" && <GazeInvite />}
          {slug === "steps" && <StepsScreens />}
          <div className="case-body wrap">
            {project.sections.map(({ heading, body }) => (
              <section key={heading} data-gaze={heading}>
                <h2>{heading}</h2>
                <div>{body}</div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter next={projects[(index + 1) % projects.length]} />
    </PageTransition>
  );
}
