import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { projects } from "@/data/projects";
import { breadcrumbs, pageMetadata, person, site } from "@/lib/site";

export const metadata = pageMetadata({
  path: "/about",
  title: "About Muhammad Ali Awan | Software Engineer from Pakistan",
  description:
    "Muhammad Ali Awan, or Ali Awan, is a full-stack software engineer in Islamabad, a COMSATS University Islamabad graduate and a former Kennedy-Lugar YES exchange student.",
});

export default function About() {
  return (
    <PageTransition>
      <JsonLd
        graph={[
          { "@type": "ProfilePage", "@id": `${site.url}/about`, url: `${site.url}/about`, name: `About ${site.name}`, dateModified: site.updated, mainEntity: { "@id": person["@id"] } },
          person,
          breadcrumbs("About", "/about"),
        ]}
      />
      <SiteHeader />
      <main>
        <section className="case-top about-top black wrap">
          <h1>Muhammad Ali Awan</h1>
          <p className="lead">
            Ali Awan for short. I&rsquo;m a full-stack software engineer from Pakistan, and I like work where the hard
            part is hidden and the screen stays simple.
          </p>
          <Image src="/images/ali-awan-portrait.jpg" alt="Muhammad Ali Awan in a dark three-piece suit and sunglasses" width={1200} height={1500} sizes="(max-width: 860px) 92vw, 440px" preload />
        </section>
        <div className="white">
          <div className="case-body wrap">
            <section>
              <h2>Most recently</h2>
              <div>
                <p>
                  From December 2025 to July 2026 I was an associate software engineer at Vereon Nexus, building enterprise web
                  applications for a UK client in TypeScript, Next.js and Kotlin. A lot of it was connecting systems that
                  weren&rsquo;t designed to meet: REST and SOAP APIs, Xero, and search built on Elasticsearch.
                </p>
              </div>
            </section>
            <section>
              <h2>How I got here</h2>
              <div>
                <p>
                  I started as a remote MERN stack developer at Global Success Point while I was still at university. At
                  NESL-IT I coordinated software projects, sitting between the people asking for things and the people
                  building them. At Horizon Tech Services I went back to code, building AI-powered web apps with
                  React and Node.js.
                </p>
              </div>
            </section>
            <section>
              <h2>What I studied</h2>
              <div>
                <p>
                  I have a BS in Computer Science from COMSATS University Islamabad. My{" "}
                  <Link href="/work/dyslexia-eye-tracking" transitionTypes={["pupil"]}>final year project</Link> tracked eyes
                  through a webcam to help detect dyslexia, and it grew into Gaze, which shows what people really read.
                </p>
              </div>
            </section>
            <section>
              <h2>Away from the keyboard</h2>
              <div>
                <p>
                  I spent a school year in the United States on the Kennedy-Lugar YES Program. I presented Pakistani
                  culture to more than 500 people there and volunteered for 89 hours. Later I led the corporate team for
                  TEDxCUI, finding the sponsors who paid for it.
                </p>
              </div>
            </section>
            <section>
              <h2>Things I&rsquo;ve built</h2>
              <ul className="work-list">
                {projects.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/work/${p.slug}`} transitionTypes={["pupil"]}>{p.name}</Link>
                    <p>{p.lead}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter next={projects[0]} />
    </PageTransition>
  );
}
