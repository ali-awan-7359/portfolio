import JsonLd from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { projects } from "@/data/projects";
import { contact, cvFile, experience, skills } from "@/data/resume";
import { breadcrumbs, pageMetadata, person, site } from "@/lib/site";

export const metadata = pageMetadata({
  path: "/cv",
  title: "CV of Muhammad Ali Awan | Full-Stack Software Engineer",
  description:
    "CV of Muhammad Ali Awan, full-stack software engineer in Islamabad: TypeScript, Next.js, React, Node.js, Python and Kotlin. Read it here or download the PDF.",
  image: { url: "/opengraph-image.jpg", alt: "Muhammad Ali Awan" },
});

/** "I built apps." reads better as "Built apps." on a CV. */
const terse = (point: string) => point.replace(/^I (\w)/, (_, letter: string) => letter.toUpperCase());

const isWork = (place: string) => !/University|Program|TEDx/.test(place);

function Entries({ items }: { items: typeof experience }) {
  return items.map((job) => (
    <article key={job.place}>
      <h3>{job.role}, {job.place}</h3>
      <p>{job.dates}</p>
      <ul>{job.points.map((point) => <li key={point}>{terse(point)}</li>)}</ul>
    </article>
  ));
}

export default function Cv() {
  return (
    <PageTransition>
      <JsonLd graph={[person, breadcrumbs("CV", "/cv")]} />
      <SiteHeader />
      <main className="cv-page">
        <a className="button cv-download first" href={cvFile} download>Download as PDF</a>
        <div className="cv white">
          <h1>Muhammad Ali Awan</h1>
          <p className="cv-role">Full-stack software engineer, Islamabad, Pakistan</p>
          <p className="cv-contact">
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <a href={contact.whatsapp.href}>{contact.whatsapp.label}</a>
            <a href={site.url}>ali-awan.vercel.app</a>
            <a href={contact.github}>github.com/ali-awan-7359</a>
            <a href={contact.linkedin}>linkedin.com/in/muhammedaliawann</a>
          </p>
          <p>
            Full-stack engineer working in TypeScript, Next.js and Python, building web applications professionally since
            2023. My most recent engineering role was at Vereon Nexus, building enterprise applications for a UK client.
          </p>
          <h2>Experience</h2>
          <Entries items={experience.filter((e) => isWork(e.place))} />
          <h2>Projects</h2>
          {projects.map((p) => (
            <article key={p.slug}>
              <h3><a href={`${site.url}/work/${p.slug}`}>{p.name}</a></h3>
              <p>{p.tech.join(", ")}</p>
              <ul><li>{p.lead}</li></ul>
            </article>
          ))}
          <h2>Skills</h2>
          <dl>
            {skills.map(({ group, items }) => (
              <div key={group}><dt>{group}</dt><dd>{items.map((s) => s.name).join(", ")}</dd></div>
            ))}
          </dl>
          <h2>Education and leadership</h2>
          {/* Only here, because the rest of the site is about engineering. */}
          <article>
            <h3>B2B sales team lead, Nexaserve Client Solutions (Elite Cars)</h3>
            <p>Jul 2026 to now</p>
          </article>
          <Entries items={experience.filter((e) => !isWork(e.place)).sort((a, b) => (b.end ?? 0) - (a.end ?? 0))} />
        </div>
        <a className="button cv-download" href={cvFile} download>Download as PDF</a>
      </main>
      <SiteFooter next={projects[0]} />
    </PageTransition>
  );
}
