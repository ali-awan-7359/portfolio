import Link from "next/link";
import { contact } from "@/data/resume";
import { projects } from "@/data/projects";

/** Closing section for every page except the home page, which ends on the eye. */
export default function SiteFooter({ next }: { next: { name: string; slug: string } }) {
  return (
    <footer className="site-footer black" data-gaze-ignore="">
      <div className="wrap">
        <Link className="next" href={`/work/${next.slug}`} transitionTypes={["pupil"]}>
          <small>Read next</small>
          {next.name}
        </Link>
        <div className="foot-links">
          <p>
            <b>Work</b>
            {projects.map((p) => (
              <Link key={p.slug} href={`/work/${p.slug}`} transitionTypes={["pupil"]}>{p.name}</Link>
            ))}
          </p>
          <p>
            <b>Get in touch</b>
            <a href={contact.whatsapp.href}>WhatsApp</a>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </p>
          <p>
            <b>Elsewhere</b>
            <a href={contact.github} rel="me">GitHub</a>
            {contact.profiles.map(([label, href]) => <a key={href} href={href} rel="me">{label}</a>)}
          </p>
        </div>
      </div>
    </footer>
  );
}
