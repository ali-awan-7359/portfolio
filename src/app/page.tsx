import Image from "next/image";
import Link from "next/link";
import Clip from "@/components/Clip";
import JsonLd from "@/components/JsonLd";
import LensLinks from "@/components/LensLinks";
import PageTransition from "@/components/PageTransition";
import Portrait from "@/components/Portrait";
import { Car } from "@/components/RoadCar";
import SiteHeader from "@/components/SiteHeader";
import { projects } from "@/data/projects";
import { contact, cvFile, experience, skills } from "@/data/resume";
import { show } from "@/data/show";
import { pageMetadata, person, site, website } from "@/lib/site";

export const metadata = pageMetadata({ path: "/", title: site.title, description: site.description });

/** How many projects fit here before the rest are left to /work. */
const SHOWN = 6;

export default function Home() {
  return (
    <PageTransition>
      <JsonLd graph={[website, person]} />
      <a className="skip" href="#work">Skip to projects</a>
      <SiteHeader />
      <main id="top">
        <section className="hello black wrap">
          <div>
            <h1>Muhammad Ali Awan</h1>
            <p className="role">Full-stack software engineer in Islamabad, Pakistan</p>
            <p>
              I build web apps from the screens people use to the APIs and search behind them. Most
              recently I did that at Vereon Nexus for a UK client, in TypeScript, Next.js and Kotlin.
            </p>
            <p className="actions">
              <Link className="button" href="/cv" transitionTypes={["pupil"]}>View my CV</Link>
              <a className="button quiet" href={cvFile} download>Download PDF</a>
              <a className="button quiet" href={contact.whatsapp.href}>Message me on WhatsApp</a>
            </p>
            <Link className="peek" href="/drive" transitionTypes={["pupil"]}>
              <Image src="/clips/valley.webp" alt="" width={1600} height={900} sizes="160px" />
              <span>There&rsquo;s a 3D version too. <b>Take the drive</b></span>
            </Link>
          </div>
          <Portrait />
        </section>

        <section id="work" className="white">
          <div className="wrap part">
            <h2>Projects</h2>
            <ul className="works">
              {projects.slice(0, SHOWN).map(({ slug, name, lead, links, tech }) => (
                <li key={slug}>
                  <Link href={`/work/${slug}`} transitionTypes={["pupil"]}>
                    <span><Image src={`/images/projects/${slug}.webp`} alt="" width={1200} height={800} sizes="(max-width: 700px) 92vw, 580px" /></span>
                    <h3>{name}</h3>
                  </Link>
                  <p>{show[slug] ?? lead}</p>
                  <p className="tech">{tech.join(", ")}</p>
                  <p className="links">{links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</p>
                </li>
              ))}
            </ul>
            {projects.length > SHOWN && <p className="more"><Link className="button" href="/work">All {projects.length} projects</Link></p>}
          </div>
        </section>

        <section className="black wrap part scenic">
          <Link href="/drive" transitionTypes={["pupil"]} aria-hidden="true" tabIndex={-1}><Clip name="valley" /></Link>
          <div>
            <h2>Got a few minutes?</h2>
            <p>I also built this portfolio as a 3D road, from dawn to moonlight, with things to play with along the way.</p>
            <p className="actions"><Link className="button" href="/drive" transitionTypes={["pupil"]}>Take the drive</Link></p>
          </div>
        </section>

        <section id="experience" className="black wrap part">
          <h2>Experience</h2>
          <div className="history">
            <div className="lane" aria-hidden="true">
              <svg viewBox="4 12 64 130"><Car /></svg>
            </div>
            <ol>
              {experience.map(({ place, role, dates, points }, i) => (
                <li key={place}>
                  <p>{dates}</p>
                  <div>
                    <h3>{place}</h3>
                    <p className="role">{role}</p>
                    {/* The newest job in full, and the rest in short. The CV has everything. */}
                    {(i ? points.slice(0, 2) : points).map((point) => <p key={point}>{point}</p>)}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <h2>Skills</h2>
          <dl className="kit">
            {skills.map(({ group, items }) => (
              <div key={group}><dt>{group}</dt><dd>{items.map(({ name }) => name).join(", ")}</dd></div>
            ))}
          </dl>
        </section>

        <section id="contact" className="reach black">
          <Image src="/clips/night.webp" alt="" fill sizes="100vw" />
          <div className="wrap">
            <h2>Get in touch</h2>
            <p>WhatsApp is the quickest way to reach me, and email works too.</p>
            <p className="actions">
              <a className="button" href={contact.whatsapp.href}>WhatsApp {contact.whatsapp.label}</a>
              <a className="button quiet" href={`mailto:${contact.email}`}>{contact.email}</a>
            </p>
            <LensLinks only={["GitHub", "LinkedIn"]} />
          </div>
        </section>
      </main>
    </PageTransition>
  );
}
