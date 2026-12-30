import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { projects } from "@/data/projects";
import { show } from "@/data/show";
import { breadcrumbs, pageMetadata, person, site } from "@/lib/site";

export const metadata = pageMetadata({
  path: "/work",
  title: "Projects by Muhammad Ali Awan | Full-Stack Software Engineer",
  description: "Everything Muhammad Ali Awan has built and written about, from webcam eye tracking to a step counter app, with a demo and the code for each.",
});

/** Every project at once, the way a photographer prints a whole film on one sheet. */
export default function Work() {
  return (
    <PageTransition>
      <JsonLd
        graph={[
          {
            "@type": "CollectionPage",
            "@id": `${site.url}/work`,
            url: `${site.url}/work`,
            name: `Projects by ${site.name}`,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: projects.map(({ slug, name }, i) => ({ "@type": "ListItem", position: i + 1, name, url: `${site.url}/work/${slug}` })),
            },
          },
          person,
          breadcrumbs("Projects", "/work"),
        ]}
      />
      <SiteHeader />
      <main>
        <section className="case-top black wrap" data-gaze="Projects">
          <h1>Everything I&rsquo;ve made</h1>
          <ul className="sheet">
            {projects.map(({ slug, name, lead, tech }) => (
              <li key={slug}>
                <Link href={`/work/${slug}`} transitionTypes={["pupil"]}>
                  <Image src={`/images/work/${slug}.webp`} alt="" width={660} height={440} sizes="(max-width: 560px) 92vw, (max-width: 1100px) 46vw, 390px" />
                  <h2>{name}</h2>
                </Link>
                <p>{show[slug]?.line ?? lead}</p>
                <p className="tech">{tech.join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter next={projects[0]} />
    </PageTransition>
  );
}
